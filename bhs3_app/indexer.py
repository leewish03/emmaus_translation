from __future__ import annotations

import json
import logging
import re
from pathlib import Path

from .config import AppConfig
from .manifests import write_json
from .markdown_utils import build_chapter_filename, sanitize_filename
from .models import BookRecord, ChapterSource, LessonMetadata


logger = logging.getLogger(__name__)
FILENAME_RE = re.compile(r" - Chapter (?P<number>\d+) - (?P<title>.+)$")


class LibraryIndexer:
    def __init__(self, config: AppConfig):
        self.config = config
        self.library: list[BookRecord] = []
        self.book_lookup: dict[str, BookRecord] = {}

    def scan(self) -> list[BookRecord]:
        books: list[BookRecord] = []
        self.book_lookup = {}

        for book_dir in sorted(self.config.input_root.iterdir(), key=lambda item: item.name.lower()):
            if not book_dir.is_dir():
                continue
            lessons_dir = book_dir / "lessons"
            if not lessons_dir.exists():
                continue

            chapters: list[ChapterSource] = []
            for markdown_path in sorted(lessons_dir.glob("*.md"), key=lambda item: item.name.lower()):
                metadata_path = markdown_path.with_suffix(".json")
                if not metadata_path.exists():
                    logger.warning("metadata json missing for %s", markdown_path)
                    continue

                metadata = self._load_metadata(metadata_path)
                chapter_number, chapter_title = self._resolve_chapter_identity(markdown_path, metadata)
                output_book_dir = self.config.translations_dir / sanitize_filename(book_dir.name)
                output_booklet_dir = self.config.scripture_books_dir / sanitize_filename(book_dir.name)
                filename = build_chapter_filename(book_dir.name, chapter_number, chapter_title)

                chapters.append(
                    ChapterSource(
                        book_title=book_dir.name,
                        chapter_number=chapter_number,
                        chapter_title=chapter_title,
                        markdown_path=markdown_path,
                        metadata_path=metadata_path,
                        source_url=metadata.source_url,
                        course_id=metadata.course_id,
                        module_code=metadata.module_code,
                        translation_output_path=output_book_dir / filename,
                        booklet_output_path=output_booklet_dir / filename,
                    )
                )

            if not chapters:
                continue

            chapters.sort(key=lambda chapter: chapter.chapter_number)
            record = BookRecord(title=book_dir.name, folder_path=book_dir, chapters=chapters)
            books.append(record)
            self.book_lookup[record.title] = record

        self.library = books
        return books

    def write_library_manifest(self, library: list[BookRecord] | None = None) -> dict[str, object]:
        library = library or self.library
        payload = {
            "book_count": len(library),
            "chapter_count": sum(len(book.chapters) for book in library),
            "books": [book.to_dict() for book in library],
        }
        write_json(self.config.manifests_dir / "library_index.json", payload)
        return payload

    def get_book_titles(self) -> list[str]:
        return [record.title for record in self.library]

    def get_chapters_for_book(self, book_title: str) -> list[ChapterSource]:
        record = self.book_lookup.get(book_title)
        if not record:
            raise KeyError(f"책을 찾을 수 없습니다: {book_title}")
        return list(record.chapters)

    def resolve_specific_chapters(self, book_title: str, chapter_numbers: list[int]) -> list[ChapterSource]:
        wanted = {int(number) for number in chapter_numbers}
        chapters = [chapter for chapter in self.get_chapters_for_book(book_title) if chapter.chapter_number in wanted]
        if len(chapters) != len(wanted):
            found = {chapter.chapter_number for chapter in chapters}
            missing = sorted(wanted - found)
            raise KeyError(f"장 정보를 찾을 수 없습니다: {missing}")
        return chapters

    def _load_metadata(self, metadata_path: Path) -> LessonMetadata:
        with metadata_path.open("r", encoding="utf-8") as handle:
            return LessonMetadata.from_dict(json.load(handle))

    def _resolve_chapter_identity(self, markdown_path: Path, metadata: LessonMetadata) -> tuple[int, str]:
        file_match = FILENAME_RE.search(markdown_path.stem)
        chapter_number = metadata.lesson_nr if metadata.lesson_nr else None
        chapter_title = metadata.page_title.strip() if metadata.page_title else ""

        if chapter_number is None and file_match:
            chapter_number = int(file_match.group("number"))
        if not chapter_title and file_match:
            chapter_title = file_match.group("title").strip()

        if chapter_number is None or not chapter_title:
            raise ValueError(f"chapter identity could not be resolved for {markdown_path}")
        return int(chapter_number), chapter_title
