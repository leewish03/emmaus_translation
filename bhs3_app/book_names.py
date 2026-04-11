from __future__ import annotations

import re
from urllib.parse import urlparse


BOOKS: list[tuple[int, str, str, str, tuple[str, ...]]] = [
    (1, "창세기", "창", "GEN", ("Genesis", "Gen")),
    (2, "출애굽기", "출", "EXO", ("Exodus", "Exod", "Ex")),
    (3, "레위기", "레", "LEV", ("Leviticus", "Lev")),
    (4, "민수기", "민", "NUM", ("Numbers", "Num")),
    (5, "신명기", "신", "DEU", ("Deuteronomy", "Deut", "Dt")),
    (6, "여호수아", "수", "JOS", ("Joshua", "Josh")),
    (7, "사사기", "삿", "JDG", ("Judges", "Judg", "Jdg")),
    (8, "룻기", "룻", "RUT", ("Ruth",)),
    (9, "사무엘상", "삼상", "1SA", ("1 Samuel", "1Sam", "1 Sam")),
    (10, "사무엘하", "삼하", "2SA", ("2 Samuel", "2Sam", "2 Sam")),
    (11, "열왕기상", "왕상", "1KI", ("1 Kings", "1Kgs", "1 Kgs", "1Ki", "1 Ki")),
    (12, "열왕기하", "왕하", "2KI", ("2 Kings", "2Kgs", "2 Kgs", "2Ki", "2 Ki")),
    (13, "역대상", "대상", "1CH", ("1 Chronicles", "1Chr", "1 Chr")),
    (14, "역대하", "대하", "2CH", ("2 Chronicles", "2Chr", "2 Chr")),
    (15, "에스라", "스", "EZR", ("Ezra",)),
    (16, "느헤미야", "느", "NEH", ("Nehemiah", "Neh")),
    (17, "에스더", "에", "EST", ("Esther", "Esth", "Est")),
    (18, "욥기", "욥", "JOB", ("Job",)),
    (19, "시편", "시", "PSA", ("Psalms", "Psalm", "Ps")),
    (20, "잠언", "잠", "PRO", ("Proverbs", "Prov", "Pr")),
    (21, "전도서", "전", "ECC", ("Ecclesiastes", "Eccl", "Ecc")),
    (22, "아가", "아", "SNG", ("Song of Songs", "Song of Solomon", "Song", "Songs")),
    (23, "이사야", "사", "ISA", ("Isaiah", "Isa")),
    (24, "예레미야", "렘", "JER", ("Jeremiah", "Jer")),
    (25, "예레미야애가", "애", "LAM", ("Lamentations", "Lam")),
    (26, "에스겔", "겔", "EZK", ("Ezekiel", "Ezek", "Ezk")),
    (27, "다니엘", "단", "DAN", ("Daniel", "Dan")),
    (28, "호세아", "호", "HOS", ("Hosea", "Hos")),
    (29, "요엘", "욜", "JOL", ("Joel",)),
    (30, "아모스", "암", "AMO", ("Amos",)),
    (31, "오바댜", "옵", "OBA", ("Obadiah", "Obad")),
    (32, "요나", "욘", "JON", ("Jonah",)),
    (33, "미가", "미", "MIC", ("Micah", "Mic")),
    (34, "나훔", "나", "NAM", ("Nahum", "Nah")),
    (35, "하박국", "합", "HAB", ("Habakkuk", "Hab")),
    (36, "스바냐", "습", "ZEP", ("Zephaniah", "Zeph")),
    (37, "학개", "학", "HAG", ("Haggai", "Hag")),
    (38, "스가랴", "슥", "ZEC", ("Zechariah", "Zech")),
    (39, "말라기", "말", "MAL", ("Malachi", "Mal")),
    (40, "마태복음", "마", "MAT", ("Matthew", "Matt", "Mt")),
    (41, "마가복음", "막", "MRK", ("Mark", "Mk", "Mrk")),
    (42, "누가복음", "눅", "LUK", ("Luke", "Lk")),
    (43, "요한복음", "요", "JHN", ("John", "Jn", "Jhn")),
    (44, "사도행전", "행", "ACT", ("Acts", "Act")),
    (45, "로마서", "롬", "ROM", ("Romans", "Rom")),
    (46, "고린도전서", "고전", "1CO", ("1 Corinthians", "1Cor", "1 Cor")),
    (47, "고린도후서", "고후", "2CO", ("2 Corinthians", "2Cor", "2 Cor")),
    (48, "갈라디아서", "갈", "GAL", ("Galatians", "Gal")),
    (49, "에베소서", "엡", "EPH", ("Ephesians", "Eph")),
    (50, "빌립보서", "빌", "PHP", ("Philippians", "Phil", "Php")),
    (51, "골로새서", "골", "COL", ("Colossians", "Col")),
    (52, "데살로니가전서", "살전", "1TH", ("1 Thessalonians", "1Thess", "1 Thess", "1 Th")),
    (53, "데살로니가후서", "살후", "2TH", ("2 Thessalonians", "2Thess", "2 Thess", "2 Th")),
    (54, "디모데전서", "딤전", "1TI", ("1 Timothy", "1Tim", "1 Tim")),
    (55, "디모데후서", "딤후", "2TI", ("2 Timothy", "2Tim", "2 Tim")),
    (56, "디도서", "딛", "TIT", ("Titus", "Tit")),
    (57, "빌레몬서", "몬", "PHM", ("Philemon", "Phlm", "Phm")),
    (58, "히브리서", "히", "HEB", ("Hebrews", "Heb")),
    (59, "야고보서", "약", "JAS", ("James", "Jas")),
    (60, "베드로전서", "벧전", "1PE", ("1 Peter", "1Pet", "1 Pet")),
    (61, "베드로후서", "벧후", "2PE", ("2 Peter", "2Pet", "2 Pet")),
    (62, "요한일서", "요일", "1JN", ("1 John", "1Jn", "1 Jn")),
    (63, "요한이서", "요이", "2JN", ("2 John", "2Jn", "2 Jn")),
    (64, "요한삼서", "요삼", "3JN", ("3 John", "3Jn", "3 Jn")),
    (65, "유다서", "유", "JUD", ("Jude",)),
    (66, "요한계시록", "계", "REV", ("Revelation", "Rev")),
]

BOOK_BY_NUMBER = {number: {"full": full, "abbr": abbr, "code": code} for number, full, abbr, code, _ in BOOKS}
BOOK_BY_URL_CODE = {code: {"number": number, "full": full, "abbr": abbr} for number, full, abbr, code, _ in BOOKS}
BOOK_NAME_LOOKUP: dict[str, dict[str, str | int]] = {}

for number, full, abbr, code, english_names in BOOKS:
    BOOK_NAME_LOOKUP[full.lower()] = {"number": number, "full": full, "abbr": abbr, "code": code}
    BOOK_NAME_LOOKUP[abbr.lower()] = {"number": number, "full": full, "abbr": abbr, "code": code}
    for name in english_names:
        BOOK_NAME_LOOKUP[name.lower()] = {"number": number, "full": full, "abbr": abbr, "code": code}


REFERENCE_RE = re.compile(
    r"^(?P<book>.+?)\s+(?P<chapter>\d+):(?P<start>\d+)(?:-(?P<end>\d+))?$"
)


def get_book_by_number(book_number: int | str | None) -> dict[str, str | int] | None:
    if book_number in (None, ""):
        return None
    try:
        return BOOK_BY_NUMBER.get(int(book_number))
    except (TypeError, ValueError):
        return None


def get_book_by_url_code(url_code: str | None) -> dict[str, str | int] | None:
    if not url_code:
        return None
    return BOOK_BY_URL_CODE.get(url_code.upper())


def get_book_by_name(name: str | None) -> dict[str, str | int] | None:
    if not name:
        return None
    return BOOK_NAME_LOOKUP.get(name.strip().lower())


def extract_url_code(href: str) -> str | None:
    if not href:
        return None
    path = urlparse(href).path.strip("/")
    parts = path.split("/")
    if len(parts) >= 2:
        return parts[0].upper()
    return None


def normalize_reference_label(label: str, use_abbreviation: bool = False) -> str:
    match = REFERENCE_RE.match(label.strip())
    if not match:
        return label.strip()

    book_raw = match.group("book").strip().lower()
    book = BOOK_NAME_LOOKUP.get(book_raw)
    if not book:
        return label.strip()

    prefix = book["abbr"] if use_abbreviation else book["full"]
    if match.group("end"):
        return f"{prefix} {match.group('chapter')}:{match.group('start')}-{match.group('end')}"
    return f"{prefix} {match.group('chapter')}:{match.group('start')}"


def korean_reference_from_parts(
    *,
    book_number: int | str | None = None,
    url_code: str | None = None,
    chapter: int | str,
    verse_start: int | str,
    verse_end: int | str | None = None,
    use_abbreviation: bool = False,
    compact: bool = False,
) -> str:
    book = get_book_by_number(book_number) or get_book_by_url_code(url_code)
    if not book:
        prefix = str(url_code or book_number or "").strip()
    else:
        prefix = str(book["abbr"] if use_abbreviation else book["full"])

    joiner = "" if compact else " "
    if verse_end not in (None, ""):
        return f"{prefix}{joiner}{int(chapter)}:{int(verse_start)}-{int(verse_end)}"
    return f"{prefix}{joiner}{int(chapter)}:{int(verse_start)}"
