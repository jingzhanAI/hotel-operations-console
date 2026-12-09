"""FastAPI application entry point. Run with: uvicorn app.main:app --reload"""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.auth import get_current_user, require_roles
from app.config import require_jwt_secret, settings
from app.routers import auth, guests, housekeeping, reservations, rooms


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    require_jwt_secret()  # refuse to start without a signing key
    yield


app = FastAPI(title="Hotel Operations Console API", version="0.2.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# Public: login/logout. /auth/me checks the user itself.
app.include_router(auth.router, prefix="/api")

# Any signed-in user.
signed_in = [Depends(get_current_user)]
for module in (rooms, reservations, housekeeping):
    app.include_router(module.router, prefix="/api", dependencies=signed_in)

# Guest personal data: front-of-house roles only (housekeeping gets 403).
app.include_router(
    guests.router,
    prefix="/api",
    dependencies=[Depends(require_roles("manager", "front_desk"))],
)


@app.get("/api/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}
