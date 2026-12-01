from pydantic import BaseModel
from typing import Optional, List, Dict, Any

class CollectionCreate(BaseModel):
    name: str
    description: Optional[str] = ""

class CollectionUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None

class UrlUpload(BaseModel):
    url: str

class LoginRequest(BaseModel):
    identifier: str
    password: str

class SignupRequest(BaseModel):
    email: str
    password: str

class CreateUserRequest(BaseModel):
    email: str
    password: str
    role: str = 'user'

class UserOut(BaseModel):
    id: str
    username: str
    email: str
    role: str
    createdAt: str

class AuthResponse(BaseModel):
    user: UserOut
    token: str

class PipelineRun(BaseModel):
    name: str
    collectionId: str
    collectionName: str
    sourceType: str
    chunkSize: int = 1000
    chunkOverlap: int = 200
    embeddingModel: str = "all-MiniLM-L6-v2"
    vectorDb: str = "ChromaDB"
    llmModel: str = "openai/gpt-oss-120b"
    incremental: bool = True

class ChatQuery(BaseModel):
    collectionId: str
    query: str
    topK: int = 20
    threshold: float = 0.0
    llmModel: str = "openai/gpt-oss-120b"
    sessionId: Optional[str] = None
    toolId: Optional[str] = None

class ChatResponse(BaseModel):
    answer: str
    sources: List[Dict[str, Any]]

class ChatMessage(BaseModel):
    id: str
    role: str
    text: str
    sources: Optional[List[Dict[str, Any]]] = []
    time: str

class ChatSessionCreate(BaseModel):
    id: str
    pipelineId: str
    name: str
    messages: List[ChatMessage]

class ChatShareRequest(BaseModel):
    user_ids: List[str]
    permission: str  # "view" or "edit"

class CollectionShareRequest(BaseModel):
    user_ids: List[str]
    permission: str  # "view" or "edit"
