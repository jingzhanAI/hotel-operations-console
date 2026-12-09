"""Password hashing and JWT creation/verification.

- Passwords are hashed with Argon2 (via pwdlib), the current OWASP recommendation.
- Access tokens are signed JWTs (HS256) carrying only the user id and expiry.
  Role and active status are re-read from the database on every request, so
  deactivating a user or changing a role takes effect immediately.
"""

from datetime import UTC, datetime, timedelta

import jwt
from pwdlib import PasswordHash

from app.config import require_jwt_secret, settings

ROLES = ("manager", "front_desk", "housekeeping")

_hasher = PasswordHash.recommended()
# Verified when the username does not exist, so a failed login takes the same
# time either way and does not reveal which usernames are valid.
_DUMMY_HASH = _hasher.hash("dummy-password-for-timing")


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password: str, password_hash: str | None) -> bool:
    if password_hash is None:
        _hasher.verify(password, _DUMMY_HASH)
        return False
    return _hasher.verify(password, password_hash)


def create_access_token(user_id: int, expires_in: timedelta | None = None) -> str:
    now = datetime.now(UTC)
    expires = now + (expires_in or timedelta(minutes=settings.access_token_minutes))
    claims = {"sub": str(user_id), "iat": now, "exp": expires}
    return jwt.encode(claims, require_jwt_secret(), algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> int | None:
    """Return the user id from a valid token, or None if invalid or expired."""
    try:
        claims = jwt.decode(
            token,
            require_jwt_secret(),
            algorithms=[settings.jwt_algorithm],  # never accept "none" or other algorithms
            options={"require": ["sub", "exp", "iat"]},
        )
        return int(claims["sub"])
    except (jwt.PyJWTError, ValueError):
        return None
