import logging
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from supabase import Client
from app.database.supabase_client import get_supabase_admin

logger = logging.getLogger("quizpulse.auth")
security = HTTPBearer(auto_error=False)


async def get_current_teacher(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Client = Depends(get_supabase_admin),
) -> dict:
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing authentication token.",
        )

    token = credentials.credentials
    try:
        user_response = db.auth.get_user(token)
        user = user_response.user
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired session token.",
            )

        profile_res = (
            db.table("profiles")
            .select("*")
            .eq("id", str(user.id))
            .maybe_single()
            .execute()
        )
        if profile_res.data:
            return profile_res.data

        new_profile = {
            "id": str(user.id),
            "email": user.email,
            "full_name": (user.user_metadata or {}).get(
                "full_name", user.email.split("@")[0] if user.email else "Teacher"
            ),
            "role": "teacher",
        }
        inserted = db.table("profiles").insert(new_profile).execute()
        return inserted.data[0]
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(f"Authentication error: {exc}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials.",
        )


async def get_optional_teacher(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Client = Depends(get_supabase_admin),
) -> dict | None:
    if not credentials or not credentials.credentials:
        return None
    try:
        return await get_current_teacher(credentials, db)
    except HTTPException:
        return None
