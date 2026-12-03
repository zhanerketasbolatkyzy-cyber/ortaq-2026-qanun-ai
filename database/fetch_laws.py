
import json
import re
import time
import requests

from pathlib import Path
from datetime import date
from bs4 import BeautifulSoup

# Файлдардың орналасқан жері
BASE_DIR = Path(__file__).resolve().parent
SOURCE_FILE = BASE_DIR / "law_sources.json"
OUTPUT_FILE = BASE_DIR / "laws_data.json"

# Заңдардың тізімін оқу
with open(SOURCE_FILE, "r", encoding="utf-8") as file:
    sources = json.load(file)

# Заңдарды сақтайтын тізім
results = []

# Браузер сұранысының параметрлері
session = requests.Session()
session.headers.update({
    "User-Agent": "QANUN-AI/1.0"
})

# Баптардың әртүрлі жазылу форматтарын анықтау
pattern = re.compile(
    r"^\s*(\d+(?:\s*[-–—‑]\s*\d+)?)"
    r"\s*[-–—‑]?\s*бап\s*[.:]?\s*(.*)$",
    re.IGNORECASE
)

for source in sources:

    print(f"\nҚұжат: {source['document_title']}")

    try:
        # Ресми сайттан құжатты алу
        response = session.get(
            source["source_url"],
            timeout=60
        )
        response.raise_for_status()

        soup = BeautifulSoup(
            response.content,
            "html.parser"
        )

        # Сайттан келген ақпаратты тексеру
        print("HTTP статус:", response.status_code)
        print("Сілтеме:", response.url)
        print("Мәтін көлемі:", len(soup.get_text()))
        print("Алғашқы 300 таңба:", soup.get_text(strip=True)[:300])

        # Қажетсіз HTML элементтерін алып тастау
        for tag in soup.select(
            "script, style, nav, header, footer"
        ):
            tag.decompose()

        # Құжатты мәтін жолдарына бөлу
        lines = [
            line.strip()
            for line in soup.get_text(
                separator="\n"
            ).splitlines()
            if line.strip()
        ]

        articles = {}
        current_number = None

        # Баптарды жеке-жеке бөліп алу
        for line in lines:

            match = pattern.match(line)

            if match:
                current_number = (
                    match.group(1).replace("–", "-")
                )

                articles[current_number] = {
                    "title": match.group(2).strip(),
                    "lines": []
                }

            elif current_number is not None:
                articles[current_number]["lines"].append(
                    line
                )

        # Қажетті баптарды ғана таңдау
        for number in source["articles"]:

            number = str(number)
            article = articles.get(number)

            if article:
                text = "\n".join(article["lines"])

                results.append({
                    "category_name":
                        source["category_name"],
                    "document_title":
                        source["document_title"],
                    "article_number": number,
                    "article_title": article["title"],
                    "article_text": text,
                    "explanation": None,
                    "source_url": source["source_url"],
                    "fetched_at": date.today().isoformat(),
                    "verification_status": "pending"
                })

                print(f"  {number}-бап: табылды")

            else:
                print(f"  {number}-бап: табылмады")

    except requests.RequestException as error:
        print(f"Сұраныс қатесі: {error}")

    # Сайтқа шамадан тыс сұраныс жібермеу
    time.sleep(3)

# Нәтижені бөлек файлда сақтау
# Бұрынғы деректерді жоғалтпау
draft_file = BASE_DIR / "laws_fetched.json"

with open(draft_file, "w", encoding="utf-8") as file:
    json.dump(
        results,
        file,
        ensure_ascii=False,
        indent=4
    )

print("\nЖинау аяқталды!")
print(f"Табылған баптар: {len(results)}")
print(f"Сақталған файл: {draft_file.name}")
