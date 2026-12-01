import logging
from typing import Any, Dict, List, Optional, Tuple

from langchain_core.documents import Document
from sentence_transformers import CrossEncoder

try:
    from langchain.retrievers import EnsembleRetriever
except ImportError:  # pragma: no cover - compatibility fallback for older LangChain installs
    EnsembleRetriever = None

try:
    from langchain_community.retrievers import BM25Retriever
except Exception:  # pragma: no cover - fallback when BM25 dependency is unavailable
    BM25Retriever = None

logger = logging.getLogger(__name__)

# Configurable weights for the hybrid ensemble retriever.
VECTOR_RETRIEVER_WEIGHT = 0.6
KEYWORD_RETRIEVER_WEIGHT = 0.4
VECTOR_RETRIEVER_TOP_K = 50
KEYWORD_RETRIEVER_TOP_K = 50
ENSEMBLE_TOP_K = 50
RERANK_TOP_K = 50
CROSS_ENCODER_MODEL_NAME = "cross-encoder/ms-marco-MiniLM-L-6-v2"

# Cache BM25 retrievers by collection so we do not rebuild them on every query.
_BM25_CACHE: Dict[str, Dict[str, Any]] = {}


class RagRetriever:
    """Hybrid retrieval wrapper that preserves the existing retrieval API."""

    def __init__(self, vector_store, embedding_service):
        self.vector_store = vector_store
        self.embedding_service = embedding_service
        self.cross_encoder: Optional[CrossEncoder] = None

    @property
    def collection_name(self) -> str:
        return getattr(self.vector_store, "collection_name", "default")

    def retrieve(self, query: str, top_k: int = 5, score_threshold: float = 0.0) -> List[Dict[str, Any]]:
        """Backward-compatible wrapper that returns the same dict shape as before."""
        docs = self.get_relevant_docs(query=query, top_k=top_k, score_threshold=score_threshold)
        return self._serialize_documents(docs)

    def get_relevant_docs(self, query: str, top_k: int = 5, score_threshold: float = 0.0) -> List[Document]:
        """
        Hybrid retrieval entry point.

        The flow is:
        1. Use the existing Chroma vector search.
        2. Build or reuse a BM25 retriever from the same stored chunks.
        3. Combine both with an EnsembleRetriever.
        4. Re-rank the combined candidates with a local cross-encoder.
        5. Return top results for the caller.
        """
        final_limit = min(max(top_k, 1), RERANK_TOP_K)
        search_k = max(final_limit * 2, VECTOR_RETRIEVER_TOP_K)

        vector_docs = self._vector_search(query=query, top_k=search_k)
        logger.info(
            "Hybrid retrieval for collection '%s': vector candidates=%d",
            self.collection_name,
            len(vector_docs),
        )

        keyword_docs: List[Document] = []
        keyword_retriever = self._get_cached_bm25_retriever()
        if keyword_retriever is not None:
            try:
                keyword_docs = keyword_retriever.get_relevant_documents(query)[:search_k]
                logger.info(
                    "Hybrid retrieval for collection '%s': keyword candidates=%d",
                    self.collection_name,
                    len(keyword_docs),
                )
            except Exception as exc:  # pragma: no cover - defensive safeguard
                logger.warning(
                    "Keyword retrieval failed for collection '%s': %s",
                    self.collection_name,
                    exc,
                )

        if not vector_docs and not keyword_docs:
            logger.info("Hybrid retrieval returned no documents for collection '%s'.", self.collection_name)
            return []

        ensemble_docs = self._run_ensemble_retrieval(vector_docs, keyword_docs)
        reranked_docs = self._rerank_documents(query=query, docs=ensemble_docs, top_k=final_limit)

        logger.info(
            "Hybrid retrieval for collection '%s': final reranked count=%d",
            self.collection_name,
            len(reranked_docs),
        )

        if score_threshold > 0.0:
            reranked_docs = [
                doc for doc in reranked_docs if self._doc_score(doc) >= score_threshold
            ]

        return reranked_docs

    def _vector_search(self, query: str, top_k: int) -> List[Document]:
        """Preserve the existing Chroma vector-search logic."""
        try:
            query_embedding = self.embedding_service.generate_embedding(query)
            results = self.vector_store.collection.query(
                query_embeddings=[query_embedding.tolist()],
                n_results=top_k,
            )
        except Exception as exc:
            logger.warning("Vector search failed for collection '%s': %s", self.collection_name, exc)
            return []

        documents: List[Document] = []
        if not results.get("documents") or not results["documents"][0]:
            return documents

        for doc_id, document, metadata, distance in zip(
            results["ids"][0],
            results["documents"][0],
            results["metadatas"][0],
            results["distances"][0],
        ):
            similarity_score = max(0.0, 1 - distance)
            doc_metadata = dict(metadata or {})
            doc_metadata["id"] = doc_id
            doc_metadata["vector_similarity"] = similarity_score
            documents.append(Document(page_content=document, metadata=doc_metadata))

        return documents

    def _get_collection_documents(self) -> Tuple[List[Document], List[str]]:
        """Read the stored chunks from Chroma so BM25 can index the same data."""
        collection = getattr(self.vector_store, "collection", None)
        if collection is None:
            return [], []

        try:
            raw_items = collection.get(include=["documents", "metadatas"])
        except Exception as exc:
            logger.warning("Unable to read collection '%s' for BM25 indexing: %s", self.collection_name, exc)
            return [], []

        ids = raw_items.get("ids") or []
        documents = raw_items.get("documents") or []
        metadatas = raw_items.get("metadatas") or []

        langchain_docs: List[Document] = []
        for idx, (doc_text, metadata) in enumerate(zip(documents, metadatas)):
            if not doc_text:
                continue
            doc_metadata = dict(metadata or {})
            doc_metadata["id"] = ids[idx] if idx < len(ids) else str(idx)
            langchain_docs.append(Document(page_content=str(doc_text), metadata=doc_metadata))

        return langchain_docs, ids

    def _build_bm25_retriever(self, docs: List[Document]) -> Optional[Any]:
        """Build a BM25 index from the collection's stored text chunks."""
        if not docs:
            logger.info("BM25 index skipped because collection '%s' has no documents.", self.collection_name)
            return None

        if BM25Retriever is None:
            logger.warning(
                "BM25 retriever is unavailable because the required dependency is not installed for collection '%s'.",
                self.collection_name,
            )
            return None

        try:
            retriever = BM25Retriever.from_documents(docs)
            retriever.k = KEYWORD_RETRIEVER_TOP_K
            return retriever
        except Exception as exc:
            logger.warning("BM25 index creation failed for collection '%s': %s", self.collection_name, exc)
            return None

    def _get_cached_bm25_retriever(self) -> Optional[Any]:
        """Use an in-memory cache keyed by collection name and invalidate on content changes."""
        docs, ids = self._get_collection_documents()
        if not docs:
            return None

        signature = (
            len(docs),
            tuple(ids[:10]),
            tuple(doc.page_content[:80] for doc in docs[:10]),
        )
        cached_entry = _BM25_CACHE.get(self.collection_name)
        if cached_entry and cached_entry.get("signature") == signature:
            return cached_entry.get("retriever")

        retriever = self._build_bm25_retriever(docs)
        if retriever is None:
            return None

        _BM25_CACHE[self.collection_name] = {"retriever": retriever, "signature": signature}
        return retriever

    def _run_ensemble_retrieval(self, vector_docs: List[Document], keyword_docs: List[Document]) -> List[Document]:
        """Merge vector and keyword candidate lists using configurable weights."""
        if not vector_docs and not keyword_docs:
            return []

        if not vector_docs:
            return keyword_docs[:ENSEMBLE_TOP_K]
        if not keyword_docs:
            return vector_docs[:ENSEMBLE_TOP_K]

        try:
            if EnsembleRetriever is None:
                raise ImportError("EnsembleRetriever is not available in this LangChain installation")

            vector_retriever = _DummyRetriever(vector_docs)
            keyword_retriever = _DummyRetriever(keyword_docs)
            ensemble_retriever = EnsembleRetriever(
                retrievers=[vector_retriever, keyword_retriever],
                weights=[VECTOR_RETRIEVER_WEIGHT, KEYWORD_RETRIEVER_WEIGHT],
            )
            return ensemble_retriever.get_relevant_documents("")[:max(len(vector_docs), len(keyword_docs), ENSEMBLE_TOP_K)]
        except Exception as exc:
            logger.warning("Ensemble retrieval failed for collection '%s': %s", self.collection_name, exc)
            return (vector_docs + keyword_docs)[:max(len(vector_docs), len(keyword_docs), ENSEMBLE_TOP_K)]

    def _rerank_documents(self, query: str, docs: List[Document], top_k: int) -> List[Document]:
        """Re-rank the merged results with a local cross-encoder when available."""
        if not docs:
            return []

        cross_encoder = self._get_cross_encoder()
        if cross_encoder is None:
            return docs[:top_k]

        try:
            pairs = [(query, doc.page_content) for doc in docs]
            scores = cross_encoder.predict(pairs, convert_to_numpy=True)
            ranked_pairs = sorted(zip(docs, scores), key=lambda item: item[1], reverse=True)
            return [doc for doc, _score in ranked_pairs[:top_k]]
        except Exception as exc:
            logger.warning("Re-ranking failed for collection '%s': %s", self.collection_name, exc)
            return docs[:top_k]

    def _get_cross_encoder(self) -> Optional[CrossEncoder]:
        if self.cross_encoder is None:
            try:
                self.cross_encoder = CrossEncoder(CROSS_ENCODER_MODEL_NAME)
            except Exception as exc:
                logger.warning("Could not load reranker '%s': %s", CROSS_ENCODER_MODEL_NAME, exc)
                self.cross_encoder = None
        return self.cross_encoder

    def _serialize_documents(self, docs: List[Document]) -> List[Dict[str, Any]]:
        """Convert LangChain Document objects back to the original dict format."""
        serialized_docs: List[Dict[str, Any]] = []
        for doc in docs:
            metadata = dict(doc.metadata or {})
            similarity_score = metadata.get("vector_similarity")
            if similarity_score is None:
                similarity_score = metadata.get("rerank_score", 0.0)
            serialized_docs.append(
                {
                    "id": metadata.get("id", ""),
                    "document": doc.page_content,
                    "metadata": metadata,
                    "similarity_score": similarity_score,
                }
            )
        return serialized_docs

    def _doc_score(self, doc: Document) -> float:
        metadata = doc.metadata or {}
        return float(metadata.get("vector_similarity") or metadata.get("rerank_score") or 0.0)


class _DummyRetriever:
    """Small helper that exposes the minimal interface needed by EnsembleRetriever."""

    def __init__(self, docs: List[Document]):
        self.docs = docs

    def get_relevant_documents(self, query: str) -> List[Document]:
        return self.docs


def get_relevant_docs(
    query: str,
    collection_name: str,
    vector_store=None,
    embedding_service=None,
    top_k: int = 5,
    score_threshold: float = 0.0,
) -> List[Document]:
    """Module-level helper that mirrors the requested retrieval signature."""
    if vector_store is None or embedding_service is None:
        logger.warning("Hybrid retrieval skipped because no vector store or embedding service was provided.")
        return []

    retriever = RagRetriever(vector_store=vector_store, embedding_service=embedding_service)
    return retriever.get_relevant_docs(query=query, top_k=top_k, score_threshold=score_threshold)
