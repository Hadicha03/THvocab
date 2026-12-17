import json
import re
from pathlib import Path

ROOT = Path(r"C:\Users\user\Desktop\korean")


def parse_toc_units(text):
    lines = text.splitlines()
    units = {}
    current = None
    in_toc = False

    for raw in lines:
        line = raw.strip()
        if "Target Words" in line:
            in_toc = True
            continue
        if in_toc and "About the Vocabulary" in line:
            break
        if in_toc and re.search(r"\bIF\b.*\bv\b", line):
            break

        if not in_toc:
            continue

        match = re.match(r"^(\d(?:\s*\d)?)\s+(.+)$", line)
        if match:
            unit = int(re.sub(r"\s+", "", match.group(1)))
            if 1 <= unit <= 30:
                current = unit
                units.setdefault(unit, [])
                content = re.sub(r"\s+\d+\s*$", "", match.group(2))
                units[unit].append(content)
            continue

        if current and line:
            content = re.sub(r"\s+\d+\s*$", "", line)
            units[current].append(content)

    parsed = {}
    for unit, parts in units.items():
        words = re.findall(r"[A-Za-z][A-Za-z'-]*", " ".join(parts))
        parsed[unit] = list(dict.fromkeys(words))
    return parsed


def parse_definitions(text):
    translations = {}
    pos_labels = {
        "adj", "adj.", "n", "n.", "v", "v.", "adv", "adv.",
        "prep", "prep.", "pron", "pron.", "conj", "conj.",
        "interj", "interj.", "phr", "phr.", "art", "art.", "noun", "noun.",
    }
    unit_words = {
        word.lower()
        for words in parse_toc_units(text).values()
        for word in words
    }

    for raw in text.splitlines():
        bracket = re.search(r"\[([^\]]*)\]\s*(.*)$", raw)
        if not bracket:
            continue

        prefix_letters = "".join(re.findall(r"[A-Za-z]", raw[:bracket.start()])).lower()
        candidates = [
            target for target in unit_words
            if prefix_letters == target or prefix_letters.endswith(target)
        ]
        if not candidates:
            continue

        word = max(candidates, key=len)
        remainder = bracket.group(2).strip()
        parts = remainder.split(maxsplit=1)
        if parts and parts[0].lower() in pos_labels and len(parts) > 1:
            remainder = parts[1]
        remainder = re.sub(r"^[*]+\s*", "", remainder)
        remainder = re.sub(r"\s+", " ", remainder).strip()
        if remainder and remainder.lower() != word:
            translations[word] = remainder
    return translations


def main():
    all_books = []
    all_words = []

    for book_number in range(1, 5):
        text_path = ROOT / f"4000 Essential English Words {book_number}.txt"
        text = text_path.read_text(encoding="utf-8", errors="replace")
        units = parse_toc_units(text)
        translations = parse_definitions(text)
        book_id = f"E{book_number}"
        all_books.append({
            "id": book_id,
            "title": f"Essential {book_number}",
            "subtitle": f"4000 Essential English Words · 1-30 dars",
            "lessonsFrom": 1,
            "lang": "en",
        })

        for unit in sorted(units):
            for index, word in enumerate(units[unit]):
                clean_word = word.lower()
                all_words.append({
                    "id": f"{book_id}-{unit}-{index}",
                    "book": book_id,
                    "lesson": unit,
                    "num": index,
                    "ko": clean_word,
                    "uz": translations.get(clean_word, "Tarjima topilmadi"),
                })

        print(f"E{book_number}: {len(units)} units, {sum(map(len, units.values()))} target words, {sum(1 for w in all_words if w['book'] == book_id and w['uz'] != w['ko'])} translated")

    output = "window.ENGLISH_VOCAB = " + json.dumps(
        {"books": all_books, "words": all_words},
        ensure_ascii=False,
        indent=2,
    ) + ";\n"
    (ROOT / "english-data.js").write_text(output, encoding="utf-8")


if __name__ == "__main__":
    main()
