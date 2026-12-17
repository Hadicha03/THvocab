# -*- coding: utf-8 -*-
import json, re, os

LESSON_RE = re.compile(r"^(?:\d+\s+)?(\d+)\s*과\s*$")
ENTRY_RE = re.compile(r"^(\d+)\.\s+(.+)$")
BULLET_RE = re.compile(r"^[•·]\s*(.+)$")

def split_ko_uz(body: str):
    body = body.strip()
    # dash with content on the right
    m = re.search(r"\s[-–—]\s*\S", body)
    if m:
        # split at the dash itself
        dm = re.search(r"[-–—]", body[m.start():])
        idx = m.start() + dm.start()
        ko = body[:idx].strip()
        uz = body[idx + 1 :].strip()
        return ko, uz
    # trailing dash, translation jammed into the left side
    if re.search(r"[-–—]\s*$", body):
        left = re.sub(r"\s*[-–—]\s*$", "", body).strip()
        hm = re.match(r"^([\uac00-\ud7af\u3130-\u318f\s]+)", left)
        if hm and hm.end() < len(left):
            return hm.group(1).strip(), left[hm.end() :].strip()
        return left, ""
    hm = re.match(r"^([\uac00-\ud7af\u3130-\u318f\s\?\!]+)", body)
    if hm and hm.end() < len(body):
        return hm.group(1).strip(), body[hm.end() :].strip(" -–—")
    return body, ""

def parse(text, book):
    lesson = 0
    items = []
    current = None

    def flush():
        nonlocal current
        if not current:
            return
        current["ko"] = re.sub(r"\s+", " ", current["ko"]).strip(" -–—")
        current["uz"] = re.sub(r"\s+", " ", current["uz"]).strip(" -–—")
        current["uz"] = current["uz"].replace(" ,", ",").replace(" /", " /")
        if current["ko"] and current["uz"]:
            items.append(current)
        elif current["ko"]:
            current["flag"] = "no-uz"
            items.append(current)
        current = None

    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("====="):
            continue
        if LESSON_RE.match(line):
            flush()
            lesson = int(LESSON_RE.match(line).group(1))
            continue
        em = ENTRY_RE.match(line)
        bm = BULLET_RE.match(line)
        if em or bm:
            flush()
            body = em.group(2) if em else bm.group(1)
            num = int(em.group(1)) if em else 0
            ko, uz = split_ko_uz(body)
            current = {
                "book": book,
                "lesson": 0 if bm else lesson,
                "num": num,
                "ko": ko,
                "uz": uz,
            }
            continue
        if current:
            if re.search(r"[\uac00-\ud7af]", line) and not re.search(r"[A-Za-zʻ’']", line):
                current["ko"] += " " + line.strip(" -–—")
            else:
                current["uz"] += " " + line.strip(" -–—")
    flush()
    for i, it in enumerate(items, 1):
        it["id"] = f"{book}-{it['lesson']}-{it['num']}-{i}"
    return items

base = r"C:\Users\user\Desktop\korean"
books = {}
for key, fn in [("1A", "_1a.txt"), ("1B", "_1b.txt"), ("2A", "_2a.txt"), ("2B", "_2b.txt")]:
    text = open(os.path.join(base, fn), encoding="utf-8").read()
    books[key] = parse(text, key)

all_items = []
for k, items in books.items():
    lessons = {}
    for it in items:
        lessons.setdefault(it["lesson"], 0)
        lessons[it["lesson"]] += 1
    print(k, "words", len(items), "lessons", dict(sorted(lessons.items())))
    bad = [it for it in items if len(it["ko"]) < 1 or len(it["uz"]) < 2 or re.search(r"[A-Za-z]{4,}", it["ko"]) or "flag" in it]
    print("  suspicious", len(bad))
    for it in bad[:40]:
        print(f"   L{it['lesson']} #{it['num']} KO={it['ko']!r} UZ={it['uz']!r}")
    all_items.extend(items)

out = {
    "books": [
        {"id": "1A", "title": "1A", "subtitle": "K-TA'LIM lug'ati", "lessonsFrom": 1},
        {"id": "1B", "title": "1B", "subtitle": "K-TA'LIM lug'at 2-variant", "lessonsFrom": 15},
        {"id": "2A", "title": "2A", "subtitle": "Lug'at 2-variant", "lessonsFrom": 1},
        {"id": "2B", "title": "2B", "subtitle": "14–27-darslar lug'ati", "lessonsFrom": 14},
    ],
    "words": [{k: it[k] for k in ("id", "book", "lesson", "num", "ko", "uz")} for it in all_items],
}
path = os.path.join(base, "data.js")
open(path, "w", encoding="utf-8").write("window.VOCAB = " + json.dumps(out, ensure_ascii=False, indent=2) + ";\n")
print("wrote", path, "words", len(all_items))
