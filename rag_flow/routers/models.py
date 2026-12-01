from fastapi import APIRouter
from services.llm_service import get_available_models_catalog
from services.tools_service import get_available_tools

router = APIRouter()

@router.get("/available")
async def get_available_models():
    """
    Returns the real-time catalog of AI models and providers,
    indicating which providers are enabled based on .env keys or running local Ollama.
    """
    return get_available_models_catalog()

@router.get("/tools")
async def get_tools():
    """
    Returns the top 10 trending enterprise RAG tools.
    """
    return {"tools": get_available_tools()}

