from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.config import settings
from app.database import get_session
from app.models.legal import LegalArticle, LegalCase, LegalCategory, LegalDocument
from app.schemas.legal import ArticleOut, CaseOut, CategoryOut, DocumentOut, HealthOut

router = APIRouter(prefix="/api", tags=["legal"])


@router.get("/health", response_model=HealthOut)
async def health(session: AsyncSession = Depends(get_session)) -> HealthOut:
    try:
        categories = await session.scalar(select(func.count()).select_from(LegalCategory))
        documents = await session.scalar(select(func.count()).select_from(LegalDocument))
        articles = await session.scalar(select(func.count()).select_from(LegalArticle))
        cases = await session.scalar(select(func.count()).select_from(LegalCase))
    except SQLAlchemyError as exc:
        raise HTTPException(status_code=503, detail="PostgreSQL is not reachable") from exc
    return HealthOut(
        status="ok",
        database="connected",
        categories=int(categories or 0),
        documents=int(documents or 0),
        articles=int(articles or 0),
        cases=int(cases or 0),
        ai_provider="gemini",
        ai_configured=settings.ai_configured,
        gemini_configured=settings.gemini_configured,
        openai_configured=settings.openai_configured,
    )


@router.get("/categories", response_model=list[CategoryOut])
async def list_categories(session: AsyncSession = Depends(get_session)) -> list[LegalCategory]:
    try:
        rows = await session.scalars(select(LegalCategory).order_by(LegalCategory.category_id))
        return list(rows.all())
    except SQLAlchemyError as exc:
        raise _database_down() from exc


@router.get("/documents", response_model=list[DocumentOut])
async def list_documents(session: AsyncSession = Depends(get_session)) -> list[DocumentOut]:
    try:
        rows = await session.scalars(
            select(LegalDocument)
            .options(selectinload(LegalDocument.category))
            .order_by(LegalDocument.document_id)
        )
        return [
            DocumentOut(
                document_id=row.document_id,
                category_id=row.category_id,
                category_name=row.category.category_name if row.category else None,
                title=row.title,
                source_url=row.source_url,
                updated_at=row.updated_at,
            )
            for row in rows.all()
        ]
    except SQLAlchemyError as exc:
        raise _database_down() from exc


@router.get("/articles", response_model=list[ArticleOut])
async def list_articles(session: AsyncSession = Depends(get_session)) -> list[ArticleOut]:
    try:
        rows = await session.scalars(
            select(LegalArticle)
            .options(selectinload(LegalArticle.document))
            .order_by(LegalArticle.article_id)
        )
        return [_article_out(row) for row in rows.all()]
    except SQLAlchemyError as exc:
        raise _database_down() from exc


@router.get("/articles/{article_id}", response_model=ArticleOut)
async def get_article(article_id: int, session: AsyncSession = Depends(get_session)) -> ArticleOut:
    try:
        row = await session.scalar(
            select(LegalArticle)
            .options(selectinload(LegalArticle.document))
            .where(LegalArticle.article_id == article_id)
        )
    except SQLAlchemyError as exc:
        raise _database_down() from exc
    if row is None:
        raise HTTPException(status_code=404, detail="Article not found")
    return _article_out(row)


@router.get("/cases", response_model=list[CaseOut])
async def list_cases(session: AsyncSession = Depends(get_session)) -> list[LegalCase]:
    try:
        rows = await session.scalars(select(LegalCase).order_by(LegalCase.case_id))
        return list(rows.all())
    except SQLAlchemyError as exc:
        raise _database_down() from exc


def _database_down() -> HTTPException:
    return HTTPException(status_code=503, detail="PostgreSQL is not reachable")


def _article_out(row: LegalArticle) -> ArticleOut:
    document = row.document
    return ArticleOut(
        article_id=row.article_id,
        document_id=row.document_id,
        document_title=document.title if document else None,
        source_url=document.source_url if document else None,
        article_number=row.article_number,
        article_title=row.article_title,
        article_text=row.article_text,
        explanation=row.explanation,
    )
