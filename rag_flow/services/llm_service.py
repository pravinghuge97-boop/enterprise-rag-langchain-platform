import os
import httpx
from typing import List, Dict, Any, Optional

# Provider metadata and model definitions
PROVIDER_MODELS = {
    "groq": {
        "name": "Groq (Reasoning)",
        "env_keys": ["GROQ_API_KEY", "GROQAPIKEY"],
        "models": [
            {"id": "groq/gpt-oss-120b", "name": "🧠 GPT OSS 120B (Reasoning)", "recommended": True},
            {"id": "groq/gpt-oss-20b", "name": "🧠 GPT OSS 20B (Reasoning)"},
            {"id": "groq/qwen-3.8-27b", "name": "🧠 Qwen 3.8 27B (Reasoning)"},
        ]
    },
    "openai": {
        "name": "OpenAI",
        "env_keys": ["OPENAI_API_KEY"],
        "models": [
            {"id": "openai/gpt-4o", "name": "GPT-4o (Omni)", "recommended": True},
            {"id": "openai/gpt-4o-mini", "name": "GPT-4o Mini"},
            {"id": "openai/gpt-4-turbo", "name": "GPT-4 Turbo"},
            {"id": "openai/gpt-3.5-turbo", "name": "GPT-3.5 Turbo"}
        ]
    },
    "anthropic": {
        "name": "Anthropic Claude",
        "env_keys": ["ANTHROPIC_API_KEY"],
        "models": [
            {"id": "anthropic/claude-3-5-sonnet-20241022", "name": "Claude 3.5 Sonnet", "recommended": True},
            {"id": "anthropic/claude-3-5-haiku-20241022", "name": "Claude 3.5 Haiku"},
            {"id": "anthropic/claude-3-opus-20240229", "name": "Claude 3 Opus"}
        ]
    },
    "gemini": {
        "name": "Google Gemini",
        "env_keys": ["GEMINI_API_KEY", "GOOGLE_API_KEY"],
        "models": [
            {"id": "gemini/gemini-1.5-flash", "name": "Gemini 1.5 Flash", "recommended": True},
            {"id": "gemini/gemini-1.5-pro", "name": "Gemini 1.5 Pro"},
            {"id": "gemini/gemini-2.0-flash-exp", "name": "Gemini 2.0 Flash"}
        ]
    },
    "ollama": {
        "name": "Local Ollama (100% Private / Free)",
        "env_keys": [], # No API key required, checks if Ollama service is reachable
        "endpoint_env": "OLLAMA_BASE_URL",
        "default_endpoint": "http://localhost:11434",
        "default_models": [
            {"id": "ollama/llama3.2", "name": "Llama 3.2 (Local)"},
            {"id": "ollama/mistral", "name": "Mistral 7B (Local)"},
            {"id": "ollama/deepseek-r1", "name": "DeepSeek R1 (Local)", "recommended": True},
            {"id": "ollama/qwen2.5", "name": "Qwen 2.5 (Local)"}
        ]
    }
}

def get_env_val(keys: List[str]) -> Optional[str]:
    for k in keys:
        val = os.getenv(k)
        if val and val.strip():
            return val.strip()
    return None

def check_ollama_status() -> Dict[str, Any]:
    ollama_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434").rstrip("/")
    try:
        with httpx.Client(timeout=1.5) as client:
            resp = client.get(f"{ollama_url}/api/tags")
            if resp.status_code == 200:
                data = resp.json()
                models = []
                for m in data.get("models", []):
                    m_name = m.get("name")
                    models.append({
                        "id": f"ollama/{m_name}",
                        "name": f"{m_name} (Installed)",
                        "size": m.get("size", 0)
                    })
                return {
                    "is_running": True,
                    "endpoint": ollama_url,
                    "installed_models": models
                }
    except Exception:
        pass
    return {"is_running": False, "endpoint": ollama_url, "installed_models": []}

def get_available_models_catalog() -> Dict[str, Any]:
    """Returns all providers and models, with enabled/disabled status based on environment."""
    providers_response = []
    
    # Check Ollama
    ollama_info = check_ollama_status()

    for provider_key, meta in PROVIDER_MODELS.items():
        if provider_key == "ollama":
            is_enabled = ollama_info["is_running"]
            models_list = ollama_info["installed_models"] if ollama_info["installed_models"] else meta["default_models"]
            status_hint = "Connected & Running" if is_enabled else f"Ollama not reachable at {ollama_info['endpoint']}"
            providers_response.append({
                "id": provider_key,
                "name": meta["name"],
                "enabled": is_enabled,
                "status_hint": status_hint,
                "is_local": True,
                "models": [
                    {
                        "id": m["id"],
                        "name": m["name"],
                        "enabled": is_enabled,
                        "recommended": m.get("recommended", False)
                    } for m in models_list
                ]
            })
        else:
            api_key = get_env_val(meta["env_keys"])
            is_enabled = bool(api_key)
            status_hint = "Configured & Ready" if is_enabled else f"Missing {meta['env_keys'][0]} in .env"
            providers_response.append({
                "id": provider_key,
                "name": meta["name"],
                "enabled": is_enabled,
                "status_hint": status_hint,
                "is_local": False,
                "models": [
                    {
                        "id": m["id"],
                        "name": m["name"],
                        "enabled": is_enabled,
                        "recommended": m.get("recommended", False)
                    } for m in meta["models"]
                ]
            })

    return {
        "providers": providers_response,
        "default_model": get_default_model(providers_response)
    }

def get_default_model(providers: List[Dict[str, Any]]) -> str:
    # Priority: Enabled Groq -> Enabled OpenAI -> Enabled Anthropic -> Enabled Gemini -> Enabled Ollama
    for p in providers:
        if p["enabled"]:
            for m in p["models"]:
                if m.get("recommended"):
                    return m["id"]
            if p["models"]:
                return p["models"][0]["id"]
    return "groq/gpt-oss-120b"


def get_llm_instance(model_string: str):
    """Factory that instantiates the appropriate LangChain model instance based on string identifier."""
    # Format can be "provider/model_name" or just legacy "openai/gpt-oss-120b"
    parts = model_string.split("/", 1)
    if len(parts) == 2:
        provider = parts[0].lower()
        model_name = parts[1]
    else:
        provider = "groq"
        model_name = model_string

    if provider == "groq":
        api_key = get_env_val(["GROQ_API_KEY", "GROQAPIKEY"])
        if not api_key:
            raise ValueError("Groq API Key is not set in environment (GROQ_API_KEY). Please set it in .env.")
        from langchain_groq import ChatGroq
        # Map reasoning model ids to groq model names
        if model_name == "gpt-oss-120b":
            groq_actual_model = "openai/gpt-oss-120b"
        elif model_name == "gpt-oss-20b":
            groq_actual_model = "openai/gpt-oss-20b"
        elif "qwen" in model_name:
            groq_actual_model = "qwen-2.5-32b" if "32b" in model_name else "qwen/qwen-2.5-coder-32b"
        else:
            groq_actual_model = model_name
        return ChatGroq(api_key=api_key, model=groq_actual_model, temperature=0.1)

    elif provider == "openai":
        api_key = get_env_val(["OPENAI_API_KEY"])
        if not api_key:
            raise ValueError("OpenAI API Key is not set in environment (OPENAI_API_KEY). Please configure it in .env.")
        try:
            from langchain_openai import ChatOpenAI
            return ChatOpenAI(api_key=api_key, model=model_name, temperature=0.1)
        except ImportError:
            # Fallback using direct httpx/openai client or basic ChatOpenAI
            raise ImportError("Please install langchain-openai: pip install langchain-openai")

    elif provider == "anthropic":
        api_key = get_env_val(["ANTHROPIC_API_KEY"])
        if not api_key:
            raise ValueError("Anthropic API Key is not set in environment (ANTHROPIC_API_KEY). Please configure it in .env.")
        try:
            from langchain_anthropic import ChatAnthropic
            return ChatAnthropic(api_key=api_key, model=model_name, temperature=0.1)
        except ImportError:
            raise ImportError("Please install langchain-anthropic: pip install langchain-anthropic")

    elif provider == "gemini":
        api_key = get_env_val(["GEMINI_API_KEY", "GOOGLE_API_KEY"])
        if not api_key:
            raise ValueError("Google Gemini API Key is not set in environment (GEMINI_API_KEY). Please configure it in .env.")
        try:
            from langchain_google_genai import ChatGoogleGenerativeAI
            return ChatGoogleGenerativeAI(google_api_key=api_key, model=model_name, temperature=0.1)
        except ImportError:
            raise ImportError("Please install langchain-google-genai: pip install langchain-google-genai")

    elif provider == "ollama":
        ollama_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
        try:
            try:
                from langchain_ollama import ChatOllama
            except ImportError:
                from langchain_community.chat_models import ChatOllama
            return ChatOllama(base_url=ollama_url, model=model_name, temperature=0.1)
        except Exception as e:
            raise RuntimeError(f"Failed to connect to local Ollama at {ollama_url}. Please ensure Ollama is running (`ollama serve`). Error: {str(e)}")

    else:
        # Fallback to Groq
        api_key = get_env_val(["GROQ_API_KEY", "GROQAPIKEY"])
        if api_key:
            from langchain_groq import ChatGroq
            return ChatGroq(api_key=api_key, model="llama-3.3-70b-versatile", temperature=0.1)
        raise ValueError(f"Unknown or unconfigured model provider '{provider}' and no default fallback available.")


def generate_answer(query: str, retrieved_docs: list, llm_model: str = "groq/llama-3.3-70b-versatile", tool_id: Optional[str] = None) -> dict:
    """Universal RAG Answer generator with detailed sources, citations, and multi-provider execution."""
    from services.tools_service import apply_tool_to_prompt
    sources = []
    context = ""
    for d in retrieved_docs:
        source_file = d.get('metadata', {}).get('source_filename', 'Unknown')
        chunk_content = d.get('document', '')
        score = d.get('similarity_score', 0.0)
        sources.append({
            "file": source_file,
            "score": score,
            "chunk": chunk_content[:250] + ("..." if len(chunk_content) > 250 else "")
        })
        context += f"Source Document [{source_file}]:\n{chunk_content}\n\n"

    try:
        llm = get_llm_instance(llm_model)
    except Exception as e:
        return {
            "answer": f"⚠️ **Model Provider Configuration Error:**\n\n{str(e)}\n\n*Please select another available model from the header dropdown or configure the necessary API key in your `.env` file.*",
            "sources": sources
        }

    system_instruction = (
        "You are an enterprise-grade AI knowledge base assistant. Answer the user's question accurately, "
        "concisely, and professionally using ONLY the provided document context whenever applicable. "
        "Cite the relevant source document name in your answer when referencing specific information.\n\n"
        "If the provided context does not contain sufficient information to answer the question, state: "
        "'I cannot find the answer in the uploaded documents.' and offer brief guidance if appropriate."
    )

    if tool_id:
        system_instruction = apply_tool_to_prompt(tool_id, system_instruction)

    if not retrieved_docs:
        prompt = f"{system_instruction}\n\nQuestion: {query}\nAnswer:"
    else:
        prompt = f"{system_instruction}\n\nContext:\n{context}\n\nQuestion: {query}\nAnswer:"

    try:
        response = llm.invoke([prompt])
        content = response.content if hasattr(response, 'content') else str(response)
        return {
            "answer": content,
            "sources": sources,
            "model_used": llm_model
        }
    except Exception as e:
        err_msg = str(e)
        user_friendly_err = err_msg
        if "403" in err_msg or "PERMISSION_DENIED" in err_msg or "quota" in err_msg.lower():
            user_friendly_err = "The selected cloud provider API key has exceeded its quota or has insufficient permissions. Please check your API billing/quota or switch to another model (such as local Ollama) from the dropdown."
        elif "connection refused" in err_msg.lower() or "connecterror" in err_msg.lower():
            user_friendly_err = "Unable to connect to the model endpoint. If using Local Ollama, please ensure Ollama is running (`ollama serve`)."
        else:
            # Strip file paths from technical tracebacks to protect internal host info
            import re
            user_friendly_err = re.sub(r'[A-Za-z]:\\[^\s]+\.py', '[internal]', err_msg)

        return {
            "answer": f"⚠️ **Model Provider Notice:**\n\n{user_friendly_err}\n\n*Tip: You can easily switch to another active provider or local model from the header dropdown.*",
            "sources": sources,
            "model_used": llm_model
        }
