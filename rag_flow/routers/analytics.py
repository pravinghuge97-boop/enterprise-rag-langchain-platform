from fastapi import APIRouter, HTTPException, Depends
from routers.auth import get_current_user
from utils.db import db_analytics_summary, db_analytics_by_user

router = APIRouter()


@router.get("")
async def get_analytics(current_user=Depends(get_current_user)):
    is_admin = current_user.get("role") == "admin"
    if is_admin:
        return db_analytics_summary()
    return db_analytics_summary(user_id=current_user["id"])


@router.get("/by-user")
async def get_analytics_by_user(current_user=Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Forbidden: Admin access required")
    return db_analytics_by_user()
