from __future__ import annotations

import re
from urllib.parse import urlparse


BOOKS: list[tuple[int, str, str, str, bool, tuple[str, ...]]] = [
    (1, "창세기", "창", "Gen", False, ("Genesis", "Gen", "창세")),
    (2, "출애굽기", "출", "Exod", False, ("Exodus", "Exod", "Ex", "출애")),
    (3, "레위기", "레", "Lev", False, ("Leviticus", "Lev", "레위")),
    (4, "민수기", "민", "Num", False, ("Numbers", "Num", "민수")),
    (5, "신명기", "신", "Deut", False, ("Deuteronomy", "Deut", "Dt", "신명")),
    (6, "여호수아", "수", "Josh", False, ("Joshua", "Josh", "여호")),
    (7, "사사기", "삿", "Judg", False, ("Judges", "Judg", "Jdg", "사사")),
    (8, "룻기", "룻", "Ruth", False, ("Ruth", "Rut")),
    (9, "사무엘상", "삼상", "1Sam", False, ("1 Samuel", "1Sam", "1 Sam", "1사무엘", "사무엘 1", "사무엘1", "사무엘상", "사무엘 1서", "사무엘1서")),
    (10, "사무엘하", "삼하", "2Sam", False, ("2 Samuel", "2Sam", "2 Sam", "2사무엘", "사무엘 2", "사무엘2", "사무엘하", "사무엘 2서", "사무엘2서")),
    (11, "열왕기상", "왕상", "1Kgs", False, ("1 Kings", "1Kgs", "1 Kgs", "1Ki", "1 Ki", "1열왕기", "열왕기 1", "열왕기1", "열왕기상", "열상")),
    (12, "열왕기하", "왕하", "2Kgs", False, ("2 Kings", "2Kgs", "2 Kgs", "2Ki", "2 Ki", "2열왕기", "열왕기 2", "열왕기2", "열왕기하", "열하")),
    (13, "역대상", "대상", "1Chr", False, ("1 Chronicles", "1Chr", "1 Chr", "1역대", "역대 1", "역대1", "역대상", "역상")),
    (14, "역대하", "대하", "2Chr", False, ("2 Chronicles", "2Chr", "2 Chr", "2역대", "역대 2", "역대2", "역대하", "역하")),
    (15, "에스라", "스", "Ezra", False, ("Ezra", "Ezr")),
    (16, "느헤미야", "느", "Neh", False, ("Nehemiah", "Neh", "느헤")),
    (17, "에스더", "에", "Esth", False, ("Esther", "Esth", "Est", "에스")),
    (18, "욥기", "욥", "Job", False, ("Job",)),
    (19, "시편", "시", "Ps", False, ("Psalms", "Psalm", "Ps", "Psa")),
    (20, "잠언", "잠", "Prov", False, ("Proverbs", "Prov", "Pr")),
    (21, "전도서", "전", "Eccl", False, ("Ecclesiastes", "Eccl", "Ecc", "전도")),
    (22, "아가", "아", "Song", False, ("Song of Songs", "Song of Solomon", "Song", "Songs")),
    (23, "이사야", "사", "Isa", False, ("Isaiah", "Isa", "이사")),
    (24, "예레미야", "렘", "Jer", False, ("Jeremiah", "Jer", "예레")),
    (25, "예레미야애가", "애", "Lam", False, ("Lamentations", "Lam", "애가", "렘애")),
    (26, "에스겔", "겔", "Ezek", False, ("Ezekiel", "Ezek", "Ezk")),
    (27, "다니엘", "단", "Dan", False, ("Daniel", "Dan", "다니")),
    (28, "호세아", "호", "Hos", False, ("Hosea", "Hos", "호세")),
    (29, "요엘", "욜", "Joel", False, ("Joel",)),
    (30, "아모스", "암", "Amos", False, ("Amos", "Amo", "아모")),
    (31, "오바댜", "옵", "Obad", True, ("Obadiah", "Obad", "오바")),
    (32, "요나", "욘", "Jonah", False, ("Jonah", "Jon")),
    (33, "미가", "미", "Mic", False, ("Micah", "Mic", "미가")),
    (34, "나훔", "나", "Nah", False, ("Nahum", "Nah")),
    (35, "하박국", "합", "Hab", False, ("Habakkuk", "Hab", "하박")),
    (36, "스바냐", "습", "Zeph", False, ("Zephaniah", "Zeph", "스바")),
    (37, "학개", "학", "Hag", False, ("Haggai", "Hag")),
    (38, "스가랴", "슥", "Zech", False, ("Zechariah", "Zech", "스가")),
    (39, "말라기", "말", "Mal", False, ("Malachi", "Mal", "말라")),
    (40, "마태복음", "마", "Matt", False, ("Matthew", "Matt", "Mt", "마태")),
    (41, "마가복음", "막", "Mark", False, ("Mark", "Mrk", "Mk", "마가")),
    (42, "누가복음", "눅", "Luke", False, ("Luke", "Luk", "Lk", "누가")),
    (43, "요한복음", "요", "John", False, ("John", "Jhn", "Jn", "요한")),
    (44, "사도행전", "행", "Acts", False, ("Acts", "Act", "사도", "행전")),
    (45, "로마서", "롬", "Rom", False, ("Romans", "Rom", "Ro", "로마")),
    (46, "고린도전서", "고전", "1Cor", False, ("1 Corinthians", "1Cor", "1 Cor", "1고린도", "고린도1", "고린도1서", "고린도전", "고전서")),
    (47, "고린도후서", "고후", "2Cor", False, ("2 Corinthians", "2Cor", "2 Cor", "2고린도", "고린도2", "고린도2서", "고린도후", "고후서")),
    (48, "갈라디아서", "갈", "Gal", False, ("Galatians", "Gal", "갈라")),
    (49, "에베소서", "엡", "Eph", False, ("Ephesians", "Eph", "에베")),
    (50, "빌립보서", "빌", "Phil", False, ("Philippians", "Phil", "Php", "빌립")),
    (51, "골로새서", "골", "Col", False, ("Colossians", "Col", "골로")),
    (52, "데살로니가전서", "살전", "1Thess", False, ("1 Thessalonians", "1Thess", "1 Thess", "1 Th", "1데살로니가", "데살로니가1", "데살로니가1서", "데살로니가전", "1데살", "데살전", "살전서")),
    (53, "데살로니가후서", "살후", "2Thess", False, ("2 Thessalonians", "2Thess", "2 Thess", "2 Th", "2데살로니가", "데살로니가2", "데살로니가2서", "데살로니가후", "2데살", "데살후", "살후서")),
    (54, "디모데전서", "딤전", "1Tim", False, ("1 Timothy", "1Tim", "1 Tim", "1 Ti", "1디모데", "디모데1", "디모데1서", "디모데전", "1딤전", "딤전서")),
    (55, "디모데후서", "딤후", "2Tim", False, ("2 Timothy", "2Tim", "2 Tim", "2 Ti", "2디모데", "디모데2", "디모데2서", "디모데후", "2딤후", "딤후서")),
    (56, "디도서", "딛", "Titus", False, ("Titus", "Tit", "디도")),
    (57, "빌레몬서", "몬", "Phlm", True, ("Philemon", "Philem", "Phlm", "Phm", "빌레")),
    (58, "히브리서", "히", "Heb", False, ("Hebrews", "Heb", "히브")),
    (59, "야고보서", "약", "Jas", False, ("James", "Jas", "Jam", "야고")),
    (60, "베드로전서", "벧전", "1Pet", False, ("1 Peter", "1Pet", "1 Pet", "1 Pe", "1베드로", "베드로1", "베드로1서", "베드로전", "1벧전", "벧전서")),
    (61, "베드로후서", "벧후", "2Pet", False, ("2 Peter", "2Pet", "2 Pet", "2 Pe", "2베드로", "베드로2", "베드로2서", "베드로후", "2벧후", "벧후서")),
    (62, "요한일서", "요일", "1Jn", False, ("1 John", "1Jn", "1 Jn", "1John", "1요한", "요한1", "요한1서", "요한일", "1요일", "요일서")),
    (63, "요한이서", "요이", "2Jn", True, ("2 John", "2Jn", "2 Jn", "2John", "2요한", "요한2", "요한2서", "요한이", "2요이", "요이서")),
    (64, "요한삼서", "요삼", "3Jn", True, ("3 John", "3Jn", "3 Jn", "3John", "3요한", "요한3", "요한3서", "요한삼", "3요삼", "요삼서")),
    (65, "유다서", "유", "Jude", True, ("Jude", "유다")),
    (66, "요한계시록", "계", "Rev", False, ("Revelation", "Rev", "계시록", "요한계시")),
]


def _normalize_lookup_token(value: str | None) -> str:
    if not value:
        return ""
    cleaned = value.strip().replace(".", "")
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned.lower()


BOOK_BY_NUMBER: dict[int, dict[str, str | int | bool]] = {}
BOOK_BY_URL_CODE: dict[str, dict[str, str | int | bool]] = {}
BOOK_NAME_LOOKUP: dict[str, dict[str, str | int | bool]] = {}

for number, full, abbr, code, single_chapter, aliases in BOOKS:
    payload = {
        "number": number,
        "full": full,
        "abbr": abbr,
        "code": code,
        "single_chapter": single_chapter,
    }
    BOOK_BY_NUMBER[number] = payload
    BOOK_BY_URL_CODE[_normalize_lookup_token(code)] = payload
    BOOK_NAME_LOOKUP[_normalize_lookup_token(full)] = payload
    BOOK_NAME_LOOKUP[_normalize_lookup_token(abbr)] = payload
    BOOK_NAME_LOOKUP[_normalize_lookup_token(code)] = payload
    for alias in aliases:
        BOOK_NAME_LOOKUP[_normalize_lookup_token(alias)] = payload


VERSE_RE = re.compile(r"^(?P<book>.+?)\s*(?P<chapter>\d+):(?P<start>\d+)(?:-(?P<end>\d+))?$")
CHAPTER_RANGE_RE = re.compile(r"^(?P<book>.+?)\s*(?P<chapter>\d+)-(?P<chapter_end>\d+)$")
CHAPTER_RE = re.compile(r"^(?P<book>.+?)\s*(?P<chapter>\d+)$")


def get_book_by_number(book_number: int | str | None) -> dict[str, str | int | bool] | None:
    if book_number in (None, ""):
        return None
    try:
        return BOOK_BY_NUMBER.get(int(book_number))
    except (TypeError, ValueError):
        return None


def get_book_by_url_code(url_code: str | None) -> dict[str, str | int | bool] | None:
    return BOOK_BY_URL_CODE.get(_normalize_lookup_token(url_code))


def get_book_by_name(name: str | None) -> dict[str, str | int | bool] | None:
    return BOOK_NAME_LOOKUP.get(_normalize_lookup_token(name))


def extract_url_code(href: str) -> str | None:
    if not href:
        return None
    path = urlparse(href).path.strip("/")
    if not path:
        return None
    return path.split("/")[0]


def parse_reference_path(href_or_path: str | None) -> dict[str, int | str | None] | None:
    if not href_or_path:
        return None

    path = urlparse(href_or_path).path.strip("/") if "://" in href_or_path else str(href_or_path).strip("/")
    if not path:
        return None

    parts = path.split("/", 1)
    url_code = parts[0]
    token = parts[1] if len(parts) > 1 else ""

    payload: dict[str, int | str | None] = {
        "url_code": url_code,
        "chapter": None,
        "chapter_end": None,
        "verse_start": None,
        "verse_end": None,
    }
    if not token:
        return payload

    verse_match = re.match(r"^(?P<chapter>\d+):(?P<start>\d+)(?:-(?P<end>\d+))?$", token)
    if verse_match:
        payload.update(
            {
                "chapter": int(verse_match.group("chapter")),
                "verse_start": int(verse_match.group("start")),
                "verse_end": int(verse_match.group("end")) if verse_match.group("end") else None,
            }
        )
        return payload

    chapter_range_match = re.match(r"^(?P<chapter>\d+)-(?P<chapter_end>\d+)$", token)
    if chapter_range_match:
        payload.update(
            {
                "chapter": int(chapter_range_match.group("chapter")),
                "chapter_end": int(chapter_range_match.group("chapter_end")),
            }
        )
        return payload

    chapter_match = re.match(r"^(?P<chapter>\d+)$", token)
    if chapter_match:
        payload["chapter"] = int(chapter_match.group("chapter"))
        return payload

    return payload


def parse_reference_text(text: str | None) -> dict[str, int | str | None] | None:
    if not text:
        return None
    stripped = text.strip()
    if not stripped:
        return None

    verse_match = VERSE_RE.match(stripped)
    if verse_match:
        return {
            "book": verse_match.group("book").strip(),
            "chapter": int(verse_match.group("chapter")),
            "chapter_end": None,
            "verse_start": int(verse_match.group("start")),
            "verse_end": int(verse_match.group("end")) if verse_match.group("end") else None,
        }

    chapter_range_match = CHAPTER_RANGE_RE.match(stripped)
    if chapter_range_match:
        return {
            "book": chapter_range_match.group("book").strip(),
            "chapter": int(chapter_range_match.group("chapter")),
            "chapter_end": int(chapter_range_match.group("chapter_end")),
            "verse_start": None,
            "verse_end": None,
        }

    chapter_match = CHAPTER_RE.match(stripped)
    if chapter_match:
        return {
            "book": chapter_match.group("book").strip(),
            "chapter": int(chapter_match.group("chapter")),
            "chapter_end": None,
            "verse_start": None,
            "verse_end": None,
        }

    book = get_book_by_name(stripped)
    if book:
        return {
            "book": stripped,
            "chapter": None,
            "chapter_end": None,
            "verse_start": None,
            "verse_end": None,
        }
    return None


def normalize_reference_label(label: str, use_abbreviation: bool = False) -> str:
    parsed = parse_reference_text(label)
    if not parsed:
        return label.strip()

    book = get_book_by_name(str(parsed.get("book")))
    if not book:
        return label.strip()

    return korean_reference_from_parts(
        book_number=book["number"],
        chapter=parsed.get("chapter"),
        chapter_end=parsed.get("chapter_end"),
        verse_start=parsed.get("verse_start"),
        verse_end=parsed.get("verse_end"),
        use_abbreviation=use_abbreviation,
    )


def korean_reference_from_parts(
    *,
    book_number: int | str | None = None,
    url_code: str | None = None,
    chapter: int | str | None = None,
    chapter_end: int | str | None = None,
    verse_start: int | str | None = None,
    verse_end: int | str | None = None,
    use_abbreviation: bool = False,
    compact: bool = False,
) -> str:
    book = get_book_by_number(book_number) or get_book_by_url_code(url_code)
    if not book:
        prefix = str(url_code or book_number or "").strip()
    else:
        prefix = str(book["abbr"] if use_abbreviation else book["full"])

    if chapter in (None, ""):
        return prefix

    joiner = "" if compact else " "
    chapter_value = int(chapter)
    if verse_start in (None, ""):
        if chapter_end not in (None, "") and int(chapter_end) != chapter_value:
            return f"{prefix}{joiner}{chapter_value}-{int(chapter_end)}장"
        return f"{prefix}{joiner}{chapter_value}장"

    if verse_end not in (None, ""):
        return f"{prefix}{joiner}{chapter_value}:{int(verse_start)}-{int(verse_end)}"
    return f"{prefix}{joiner}{chapter_value}:{int(verse_start)}"
