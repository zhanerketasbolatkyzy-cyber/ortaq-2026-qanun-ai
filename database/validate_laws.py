
import json
from pathlib import Path
from collections import Counter

# JSON файлының орналасқан жері
BASE_DIR = Path(__file__).resolve().parent

# Жиналған заңдарды оқу
with open(BASE_DIR / "laws_fetched.json",
          "r", encoding="utf-8") as file:
    laws = json.load(file)

# Тексеру нәтижелерін сақтау
errors = []
seen = set()

for law in laws:

    number = law["article_number"]
    title = law["article_title"]
    text = law.get("article_text") or ""

    # Қайталанатын баптарды анықтау
    key = (law["source_url"], number)

    if key in seen:
        errors.append(f"{number}-бап: қайталанады")

    seen.add(key)

    # Бос тақырыптарды анықтау
    if not title.strip():
        errors.append(f"{number}-бап: тақырыбы бос")

    # Мәтіні бос немесе тым қысқа баптарды анықтау
    if len(text.strip()) < 50:
        errors.append(f"{number}-бап: мәтіні қысқа")

    # Күші жойылған баптарды анықтау
    if "алып тасталды" in text.lower():
        errors.append(
            f"{number}-бап: күшін тексеру қажет"
        )

# Құқықтық бағыттар бойынша санау
categories = Counter(
    law["category_name"] for law in laws
)

print("\n=== ТЕКСЕРУ НӘТИЖЕСІ ===")
print(f"Барлық баптар: {len(laws)}")
print(f"Бірегей баптар: {len(seen)}")
print(f"Ескертулер саны: {len(errors)}")

print("\n=== ҚҰҚЫҚТЫҚ БАҒЫТТАР ===")

for category, count in categories.items():
    print(f"{category}: {count}")

print("\n=== ЕСКЕРТУЛЕР ===")

if errors:
    for error in errors:
        print(error)
else:
    print("Құрылымдық қателер табылмады")

# Бір баптың толық мәтінін мысал ретінде шығару
if laws:
    print("\n=== МӘТІН ҮЛГІСІ ===")
    print(laws[0]["document_title"])
    print(laws[0]["article_number"])
    print(laws[0]["article_title"])
    print(laws[0]["article_text"])
