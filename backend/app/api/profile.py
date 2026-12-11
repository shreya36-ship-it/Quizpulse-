from fastapi import APIRouter, Depends, HTTPException
from supabase import Client
from app.database.supabase_client import get_supabase_admin
from app.utils.auth import get_current_teacher
from app.schemas.quiz import ProfileUpdate

router = APIRouter(prefix="/api/profile", tags=["Profile"])


@router.get("")
async def get_profile(teacher: dict = Depends(get_current_teacher)):
    return teacher


@router.put("")
async def update_profile(
    payload: ProfileUpdate,
    teacher: dict = Depends(get_current_teacher),
    db: Client = Depends(get_supabase_admin),
):
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        return teacher

    res = (
        db.table("profiles")
        .update(updates)
        .eq("id", teacher["id"])
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=400, detail="Failed to update profile.")
    return res.data[0]
