from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import SESSION_COOKIE, CurrentUser
from app.config import settings
from app.db import get_db
from app.models import User
from app.schemas import LoginIn, TokenOut, UserOut
from app.security import create_access_token, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])
Db = Annotated[Session, Depends(get_db)]

_INVALID_LOGIN = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect username or password"
)


def _authenticate(db: Session, username: str, password: str) -> User:
    user = db.scalar(select(User).where(User.username == username))
    # Always run the hash check, even for unknown users (constant-time-ish).
    valid = verify_password(password, user.password_hash if user else None)
    if not valid or user is None or not user.is_active:
        # Same message for every failure: do not reveal which part was wrong.
        raise _INVALID_LOGIN
    return user


@router.post("/login", response_model=UserOut)
def login(body: LoginIn, response: Response, db: Db):
    """Browser login: sets an httpOnly session cookie containing the JWT."""
    user = _authenticate(db, body.username, body.password)
    response.set_cookie(
        SESSION_COOKIE,
        create_access_token(user.user_id),
        max_age=settings.access_token_minutes * 60,
        httponly=True,  # JavaScript cannot read it, so XSS cannot steal it
        secure=settings.cookie_secure,
        samesite="lax",  # not sent on cross-site POSTs (CSRF protection)
        path="/api",
    )
    return user


@router.post("/token", response_model=TokenOut)
def token(form: Annotated[OAuth2PasswordRequestForm, Depends()], db: Db):
    """OAuth2 password flow: returns a bearer token (for /docs and scripts)."""
    user = _authenticate(db, form.username, form.password)
    return TokenOut(access_token=create_access_token(user.user_id))


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response):
    response.delete_cookie(
        SESSION_COOKIE,
        path="/api",
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
    )


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser):
    return user
