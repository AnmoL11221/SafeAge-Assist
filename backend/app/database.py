import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from .config import get_settings

settings = get_settings()

engine = create_async_engine(
    settings.database_url,
    echo=settings.debug,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
)

AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    pass


async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


async def run_migrations():
    """Run Alembic migrations programmatically on startup."""
    from alembic.config import Config
    from alembic import command
    import asyncio

    alembic_cfg = Config("alembic.ini")
    # Use sync URL for Alembic (it handles async internally via env.py)
    sync_url = settings.database_url.replace("+asyncpg", "")
    alembic_cfg.set_main_option("sqlalchemy.url", sync_url)

    loop = asyncio.get_event_loop()
    await loop.run_in_executor(None, command.upgrade, alembic_cfg, "head")


async def init_db():
    """
    In development: create all tables directly (fast).
    In production: use Alembic migrations.
    """
    if settings.debug or os.getenv("USE_ALEMBIC") != "1":
        async with engine.begin() as conn:
            # Import all models so metadata is populated
            from .models import user, health, medication, emergency  # noqa
            await conn.run_sync(Base.metadata.create_all)
    else:
        await run_migrations()
