from __future__ import annotations

import json
import logging
from functools import lru_cache
from pathlib import Path

from .book_names import extract_url_code, get_book_by_name, get_book_by_number, get_book_by_url_code, korean_reference_from_parts
from .models import ScriptureReference


logger = logging.getLogger(__name__)


class BibleService:
    def __init__(self, bible_json_path: Path):
        self.bible_json_path = bible_json_path
        with bible_json_path.open("r", encoding="utf-8") as handle:
            self._bible = json.load(handle)

    def passage_lines(self, reference: ScriptureReference) -> list[tuple[int, str]]:
        book = get_book_by_number(reference.bible_book) or get_book_by_name(str(reference.bible_book) if reference.bible_book is not None else None)
        if not book and reference.href:
            book = get_book_by_url_code(extract_url_code(reference.href))
        if not book:
            raise KeyError(f"성경 책을 식별할 수 없습니다: {reference.href or reference.label}")

        full_name = str(book["full"])
        end_verse = reference.verse_end or reference.verse_start
        lines: list[tuple[int, str]] = []

        for verse in range(reference.verse_start, end_verse + 1):
            text = self._lookup(full_name, reference.chapter_start, verse)
            if text is None:
                logger.warning("missing verse: %s %s:%s", full_name, reference.chapter_start, verse)
                continue
            lines.append((verse, text))
        return lines

    def passage_heading(self, reference: ScriptureReference) -> str:
        code = extract_url_code(reference.href) if reference.href else None
        return korean_reference_from_parts(
            book_number=get_book_by_number(reference.bible_book)["number"] if get_book_by_number(reference.bible_book) else None,
            url_code=code or (get_book_by_name(str(reference.bible_book) if reference.bible_book is not None else None) or {}).get("code"),
            chapter=reference.chapter_start,
            verse_start=reference.verse_start,
            verse_end=reference.verse_end,
            use_abbreviation=True,
            compact=True,
        )

    @lru_cache(maxsize=32768)
    def _lookup(self, full_name: str, chapter: int, verse: int) -> str | None:
        return self._bible.get(f"{full_name}{chapter}:{verse}")
