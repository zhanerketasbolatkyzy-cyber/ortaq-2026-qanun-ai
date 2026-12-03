
import json
import pandas as pd
from pathlib import Path

# Файлдардың орналасқан жері
BASE_DIR = Path(__file__).resolve().parent

# Жиналған заңдарды оқу
with open(BASE_DIR / "laws_fetched.json",
          "r", encoding="utf-8") as file:
    laws = json.load(file)

# JSON мәліметтерін кестеге айналдыру
df = pd.DataFrame(laws)

# Тексеруге арналған қосымша бағандар
df["verification_status"] = "pending"
df["review_comment"] = ""

# Excel файлына сақтау
df.to_excel(
    BASE_DIR / "laws_review.xlsx",
    index=False
)

print("Excel файлы дайын!")
print(f"Барлық баптар: {len(df)}")
