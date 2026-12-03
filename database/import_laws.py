
import json
import os
import psycopg

from pathlib import Path
from dotenv import load_dotenv

# Жобаның негізгі папкасын анықтау
BASE_DIR = Path(__file__).resolve().parent.parent

# Құпия конфигурацияны жүктеу
load_dotenv(BASE_DIR / ".env")

# JSON файлының орналасқан жері
JSON_FILE = BASE_DIR / "database" / "laws_data.json"

# Заңдар жазылған JSON файлды оқу
with open(JSON_FILE, "r", encoding="utf-8") as file:
    laws = json.load(file)

# Деректер базасына қосылу
conn = psycopg.connect(
    host="127.0.0.1",
    port=5433,
    dbname=os.getenv("POSTGRES_DB"),
    user=os.getenv("POSTGRES_USER"),
    password=os.getenv("POSTGRES_PASSWORD")
)

imported = 0
skipped = 0

try:
    with conn.cursor() as cursor:

        for law in laws:

            # Тексерілмеген заңдарды өткізіп жіберу
            if law.get("verification_status") != "verified":
                skipped += 1
                continue

            # Толық мәтіні жоқ заңдарды өткізіп жіберу
            if not law.get("article_text"):
                skipped += 1
                continue

            # Құқықтық бағытты қосу
            cursor.execute("""
                INSERT INTO legal_categories (category_name)
                VALUES (%s)
                ON CONFLICT (category_name) DO NOTHING
            """, (law["category_name"],))

            # Құқықтық бағыттың ID нөмірін алу
            cursor.execute("""
                SELECT category_id
                FROM legal_categories
                WHERE category_name = %s
            """, (law["category_name"],))

            category_id = cursor.fetchone()[0]

            # Құжаттың бұрын енгізілгенін тексеру
            cursor.execute("""
                SELECT document_id
                FROM legal_documents
                WHERE source_url = %s
                ORDER BY document_id
                LIMIT 1
            """, (law["source_url"],))

            document = cursor.fetchone()

            if document:
                document_id = document[0]

            else:
                # Жаңа құқықтық құжатты қосу
                cursor.execute("""
                    INSERT INTO legal_documents (
                        category_id,
                        title,
                        source_url
                    )
                    VALUES (%s, %s, %s)
                    RETURNING document_id
                """, (
                    category_id,
                    law["document_title"],
                    law["source_url"]
                ))

                document_id = cursor.fetchone()[0]

            # Заң бабын енгізу немесе жаңарту
            cursor.execute("""
                INSERT INTO legal_articles (
                    document_id,
                    article_number,
                    article_title,
                    article_text,
                    explanation
                )
                VALUES (%s, %s, %s, %s, %s)

                ON CONFLICT (document_id, article_number)
                DO UPDATE SET
                    article_title = EXCLUDED.article_title,
                    article_text = EXCLUDED.article_text,
                    explanation = EXCLUDED.explanation
            """, (
                document_id,
                law["article_number"],
                law["article_title"],
                law["article_text"],
                law.get("explanation")
            ))

            imported += 1

    # Өзгерістерді сақтау
    conn.commit()

    print("Импорт аяқталды!")
    print(f"Барлық баптар: {len(laws)}")
    print(f"Енгізілген немесе жаңартылған: {imported}")
    print(f"Өткізілген: {skipped}")

except Exception:
    # Қате болса, өзгерістерді кері қайтару
    conn.rollback()
    print("Импорт кезінде қате пайда болды.")
    raise

finally:
    # Деректер базасымен байланысты жабу
    conn.close()
