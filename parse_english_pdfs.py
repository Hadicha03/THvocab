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
    pos_pattern = re.compile(r"(?:adj\.|noun|n\.|v\.|adv\.|prep\.|pron\.|conj\.|interj\.|phr\.|art\.)")

    for raw in text.splitlines():
        line = raw.strip()
        match = re.match(r"^r\s+([A-Za-z][A-Za-z'-]*)\s+\[[^\]]*\]\s+(.+)$", line)
        if not match:
            match = re.match(r".*\br\s+([A-Za-z][A-Za-z'-]*)\s+\[[^\]]*\]\s+(.+)$", line)
        if not match:
            continue

        word = match.group(1).lower()
        remainder = match.group(2).strip()
        pos_match = pos_pattern.match(remainder)
        if pos_match:
            remainder = remainder[pos_match.end():].strip()
        remainder = re.sub(r"[\r\n]+", " ", remainder)
        remainder = re.sub(r"\s{2,}", " ", remainder)
        if remainder:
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
                    "uz": translations.get(clean_word, clean_word),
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
