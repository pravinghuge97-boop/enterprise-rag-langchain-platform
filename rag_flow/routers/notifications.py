from fastapi import APIRouter, Depends, HTTPException
from routers.auth import get_current_user
from utils.db import (
    db_list_notifications,
    db_mark_all_notifications_read,
    db_mark_notification_read,
    db_delete_all_notifications,
    db_delete_notification,
)

router = APIRouter()


@router.get("")
async def get_notifications(current_user=Depends(get_current_user)):
    return db_list_notifications(current_user["id"])


@router.post("/mark-all-read")
async def mark_all_notifications_read(current_user=Depends(get_current_user)):
    db_mark_all_notifications_read(current_user["id"])
    return {"success": True}


@router.post("/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user=Depends(get_current_user)):
    found = db_mark_notification_read(notification_id, current_user["id"])
    if not found:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"success": True}


@router.delete("")
async def delete_all_notifications(current_user=Depends(get_current_user)):
    db_delete_all_notifications(current_user["id"])
    return {"success": True}


@router.delete("/{notification_id}")
async def delete_notification(notification_id: str, current_user=Depends(get_current_user)):
    deleted = db_delete_notification(notification_id, current_user["id"])
    if not deleted:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"success": True}
