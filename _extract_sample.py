from pypdf import PdfReader
import os

paths = [
    r"C:\Users\user\Downloads\Telegram Desktop\1 a K-TA'LIM LUG'ATI.pdf",
    r"C:\Users\user\Downloads\Telegram Desktop\K-TA'LIM 1B LUG'AT 2-VARIANT.pdf",
    r"C:\Users\user\Downloads\Telegram Desktop\2A lug'at 2 variant.pdf",
]
out = r"C:\Users\user\Desktop\korean\_sample.txt"
parts = []
for p in paths:
    r = PdfReader(p)
    parts.append(f"=== {os.path.basename(p)} pages {len(r.pages)}\n")
    for i, page in enumerate(r.pages[:3]):
        t = page.extract_text() or ""
        parts.append(f"--- page {i+1} chars {len(t)}\n")
        parts.append(t[:2500] + "\n\n")
open(out, "w", encoding="utf-8").write("".join(parts))
print("wrote", out)
