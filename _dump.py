from pypdf import PdfReader
import os

jobs = [
    (r"C:\Users\user\Downloads\Telegram Desktop\1 a K-TA'LIM LUG'ATI.pdf", "1a"),
    (r"C:\Users\user\Downloads\Telegram Desktop\K-TA'LIM 1B LUG'AT 2-VARIANT.pdf", "1b"),
    (r"C:\Users\user\Downloads\Telegram Desktop\2A lug'at 2 variant.pdf", "2a"),
]
base = r"C:\Users\user\Desktop\korean"
for p, name in jobs:
    r = PdfReader(p)
    parts = []
    for i, page in enumerate(r.pages):
        t = page.extract_text() or ""
        parts.append(f"\n\n===== PAGE {i+1} =====\n")
        parts.append(t)
    path = os.path.join(base, f"_{name}.txt")
    open(path, "w", encoding="utf-8").write("".join(parts))
    print(name, "pages", len(r.pages), "chars", sum(len(x) for x in parts))
