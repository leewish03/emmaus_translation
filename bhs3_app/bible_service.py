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

    def passage_lines(self, reference: ScriptureReference) -> list[tuple[str, str]]:
        book = self._resolve_book(reference)

        if reference.chapter_start is None:
            if bool(book.get("single_chapter")):
                return self._chapter_lines(book, 1, include_chapter_label=False)
            logger.warning("book-only reference for multi-chapter book: %s", reference.href or reference.label)
            return []

        if reference.verse_start is None:
            chapter_end = reference.chapter_end or reference.chapter_start
            include_chapter_label = chapter_end != reference.chapter_start
            lines: list[tuple[str, str]] = []
            for chapter in range(reference.chapter_start, chapter_end + 1):
                lines.extend(self._chapter_lines(book, chapter, include_chapter_label=include_chapter_label))
            return lines

        end_verse = reference.verse_end or reference.verse_start
        lines: list[tuple[str, str]] = []
        for verse in range(reference.verse_start, end_verse + 1):
            text = self._lookup(str(book["full"]), str(book["abbr"]), reference.chapter_start, verse)
            if text is None:
                continue
            lines.append((str(verse), text.strip()))
        return lines

    def passage_heading(self, reference: ScriptureReference) -> str:
        book = self._resolve_book(reference)
        if reference.chapter_start is None:
            return str(book["full"])
        return korean_reference_from_parts(
            book_number=book["number"],
            chapter=reference.chapter_start,
            chapter_end=reference.chapter_end,
            verse_start=reference.verse_start,
            verse_end=reference.verse_end,
            use_abbreviation=True,
            compact=True,
        )

    def _resolve_book(self, reference: ScriptureReference) -> dict[str, str | int | bool]:
        book = get_book_by_number(reference.bible_book)
        if not book and reference.bible_book is not None:
            book = get_book_by_name(str(reference.bible_book))
        if not book and reference.href:
            book = get_book_by_url_code(extract_url_code(reference.href))
        if not book:
            raise KeyError(f"Could not resolve Bible book for {reference.href or reference.label}")
        return book

    def _chapter_lines(self, book: dict[str, str | int | bool], chapter: int, *, include_chapter_label: bool) -> list[tuple[str, str]]:
        lines: list[tuple[str, str]] = []
        verse = 1
        consecutive_misses = 0

        while verse <= 300:
            text = self._lookup(str(book["full"]), str(book["abbr"]), chapter, verse)
            if text is None:
                consecutive_misses += 1
                if consecutive_misses >= 3:
                    break
            else:
                consecutive_misses = 0
                label = f"{chapter}:{verse}" if include_chapter_label else str(verse)
                lines.append((label, text.strip()))
            verse += 1

        return lines

    @lru_cache(maxsize=65536)
    def _lookup(self, full_name: str, abbreviation: str, chapter: int, verse: int) -> str | None:
        for key in (f"{abbreviation}{chapter}:{verse}", f"{full_name}{chapter}:{verse}"):
            if key in self._bible:
                return self._bible[key]
        return None
