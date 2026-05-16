from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from jose import jwt, JWTError
from uuid import UUID

from .database import get_db
from .models.user import User
from .config import get_settings

settings = get_settings()
bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.secret_key,
            algorithms=[settings.algorithm],
        )
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")

    result = await db.execute(select(User).where(User.id == UUID(user_id)))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled")
    return user


async def require_caregiver(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "caregiver":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Caregiver access required")
    return current_user


async def require_elderly(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "elderly":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Elderly user access required")
    return current_user


async def get_patient_ids_for_caregiver(
    caregiver: User,
    db: AsyncSession,
) -> list[UUID]:
    """Return UUIDs of all patients linked to this caregiver."""
    from .models.user import CaregiverPatient
    result = await db.execute(
        select(CaregiverPatient.patient_id).where(
            CaregiverPatient.caregiver_id == caregiver.id
        )
    )
    return list(result.scalars().all())
