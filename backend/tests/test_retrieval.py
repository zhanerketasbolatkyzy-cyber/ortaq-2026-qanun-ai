import asyncio

from app.config import settings
from app.models.legal import LegalArticle, LegalDocument
from app.services import assistant as assistant_service
from app.services.assistant import _stays_inside_context
from app.services.retrieval import search_articles


def _article() -> LegalArticle:
    document = LegalDocument(
        document_id=1,
        title="Қазақстан Республикасының Еңбек кодексі",
        source_url="https://adilet.zan.kz/kaz/docs/K1500000414",
    )
    article = LegalArticle(
        article_id=1,
        document_id=1,
        article_number="36",
        article_title="Еңбек шартындағы сынақ мерзімі туралы талап",
        article_text="Сынақ мерзімі еңбек шартында көрсетіледі.",
        explanation="Сынақ мерзімі шартта жазылуы керек.",
    )
    article.document = document
    return article


def test_search_finds_article_by_everyday_word() -> None:
    hits = search_articles([_article()], "сынақ мерзімі қанша")
    assert len(hits) == 1
    assert hits[0].article.article_number == "36"


def test_search_ignores_unrelated_question() -> None:
    assert search_articles([_article()], "ғарыш кемесі қайда ұшады") == []


def test_model_reply_with_unknown_article_is_rejected() -> None:
    context = [{"article_number": "36", "text": "сынақ"}]
    assert _stays_inside_context("36-бап бойынша сынақ мерзімі шартта жазылады.", context)
    assert not _stays_inside_context("99-бап бойынша айыппұл бар.", context)
    assert not _stays_inside_context("136-бап бойынша сынақ мерзімі бар.", context)
    assert not _stays_inside_context("Дерекқорда мұндай ереже жоқ.", context)
    assert _stays_inside_context("Under Article 36 the probation period is set in the contract.", context)
    assert not _stays_inside_context("Under Article 99 there is a fine.", context)
    assert _stays_inside_context("По ст. 36 срок указан в договоре.", context)
    assert _stays_inside_context("Согласно статье 36 испытательный срок указывается в договоре.", context)
    assert not _stays_inside_context("Сынақ мерзімі 3 ай.", context)
    assert not _stays_inside_context("Согласно статье136 сынақ мерзімі бар.", context)
    assert not _stays_inside_context("Согласно статьи 36 и 99 сынақ мерзімі бар.", context)
    assert not _stays_inside_context("Согласно статье 36-1 сынақ мерзімі бар.", context)
    assert not _stays_inside_context("Согласно статье № 99 сынақ мерзімі бар.", context)
    assert not _stays_inside_context("в 99-й статье сынақ мерзімі бар.", context)
    assert _stays_inside_context("36-баптың 2-тармағында сынақ мерзімі шартта жазылады.", context)
    assert not _stays_inside_context("Мәтін ішінде текст 36 деп жазылған.", context)
    assert not _stays_inside_context("Согласно статье 99 предусмотрен штраф.", context)
    assert not _stays_inside_context(
        "36-бап бойынша шартта жазылады. Согласно статье 99 предусмотрен штраф.",
        context,
    )


def test_gemini_runs_first_and_openai_is_only_the_fallback(monkeypatch) -> None:
    calls: list[str] = []

    async def gemini(system: str, payload: str) -> None:
        calls.append("gemini")
        return None

    async def openai(system: str, payload: str) -> str:
        calls.append("openai")
        return "36-бап"

    monkeypatch.setattr(settings, "gemini_api_key", "local-test")
    monkeypatch.setattr(settings, "openai_api_key", "local-test")
    monkeypatch.setattr(assistant_service, "_gemini", gemini)
    monkeypatch.setattr(assistant_service, "_openai", openai)

    text, model = asyncio.run(assistant_service._ask_model("сұрақ", "kk", []))

    assert calls == ["gemini", "openai"]
    assert text == "36-бап"
    assert model == "openai"


def test_a_gemini_answer_does_not_call_openai(monkeypatch) -> None:
    async def gemini(system: str, payload: str) -> str:
        return "36-бап бойынша шартта жазылады."

    async def openai(system: str, payload: str) -> str:
        raise AssertionError("OpenAI should stay unused when Gemini answers")

    monkeypatch.setattr(settings, "gemini_api_key", "local-test")
    monkeypatch.setattr(settings, "openai_api_key", "local-test")
    monkeypatch.setattr(assistant_service, "_gemini", gemini)
    monkeypatch.setattr(assistant_service, "_openai", openai)

    text, model = asyncio.run(assistant_service._ask_model("сұрақ", "kk", []))

    assert model == "gemini"
    assert text is not None


def test_article_number_in_the_question_selects_that_article_only() -> None:
    other = _article()
    other.article_id = 2
    other.article_number = "136"
    other.article_title = "Басқа бап"
    other.article_text = "Бұл 136-баптың мәтіні."
    hits = search_articles([_article(), other], "36-бап не дейді")
    assert [hit.article.article_number for hit in hits] == ["36"]
