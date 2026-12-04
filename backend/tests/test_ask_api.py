from fastapi.testclient import TestClient

from app.config import settings
from app.main import app
from app.services.assistant import _cited_numbers, _number_key

client = TestClient(app)


def _digits(value: str | None) -> str:
    return _number_key(value or "")


def test_health_reads_the_seeded_database() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    categories = client.get("/api/categories").json()
    documents = client.get("/api/documents").json()
    articles = client.get("/api/articles").json()
    cases = client.get("/api/cases").json()
    assert body["database"] == "connected"
    assert body["categories"] == len(categories)
    assert body["documents"] == len(documents)
    assert body["articles"] == len(articles)
    assert body["cases"] == len(cases)
    assert body["categories"] >= 6
    assert body["documents"] >= 1
    names = [row["category_name"] for row in categories]
    assert names[0] == "Еңбек құқығы"
    assert "Студенттердің құқықтары" in names
    assert body["ai_provider"] == "gemini"
    assert body["ai_configured"] is settings.ai_configured
    assert body["gemini_configured"] is settings.gemini_configured
    assert body["openai_configured"] is settings.openai_configured


def test_ask_stays_inside_the_loaded_database() -> None:
    articles = client.get("/api/articles").json()
    response = client.post(
        "/api/ask",
        json={"question": "сынақ мерзімі қанша уақыт", "language": "kk"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["grounded"] is True
    assert body["disclaimer"]
    assert body["articles_in_database"] == len(articles)
    loaded = {_digits(row["article_number"]) for row in articles}
    loaded.discard("")

    if not articles:
        assert body["ai_used"] is False
        assert body["citations"] == []
        assert "Аманжол" in body["answer"]
        assert "36" not in body["answer"]
        assert any(
            item["source_url"] and item["source_url"].startswith("https://adilet.zan.kz/")
            for item in body["catalog"]
        )
        return

    if not body["citations"]:
        assert body["ai_used"] is False
        assert body["catalog"]
        assert _cited_numbers(body["answer"]) <= loaded
        return

    retrieved = {
        _digits(item["article_number"])
        for item in body["citations"]
        if item["article_number"]
    }
    retrieved.discard("")
    assert retrieved <= loaded
    if body["ai_used"]:
        assert body["model"] in {"gemini", "openai"}
        mentioned = _cited_numbers(body["answer"])
        assert mentioned and mentioned <= retrieved
    else:
        assert body["model"] == "database"
        for item in body["citations"]:
            number = item["article_number"]
            if number:
                assert number in body["answer"]
    probation = [
        row
        for row in articles
        if _digits(row["article_number"]) == "36"
        and "сынақ" in f"{row.get('article_title') or ''} {row.get('article_text') or ''}".lower()
    ]
    if probation:
        assert "36" in retrieved


def test_ask_rejects_a_blank_question() -> None:
    response = client.post("/api/ask", json={"question": " "})
    assert response.status_code == 422


def test_categories_come_from_postgres() -> None:
    response = client.get("/api/categories")
    assert response.status_code == 200
    names = [row["category_name"] for row in response.json()]
    assert names[0] == "Еңбек құқығы"
    assert "Студенттердің құқықтары" in names
