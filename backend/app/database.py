import asyncio
import sys
import warnings
from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.config import settings

# Psycopg's async driver cannot run on Windows' default Proactor loop.
if sys.platform == "win32":
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", DeprecationWarning)
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

# Hosted databases (Neon on Vercel) often sit behind a pooler in transaction
# mode, which breaks server-side prepared statements, so turn them off there.
_connect_args = {"prepare_threshold": None} if settings.database_url_env.strip() else {}

engine = create_async_engine(settings.database_url, pool_pre_ping=True, connect_args=_connect_args)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)


async def get_session() -> AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:
        yield session
