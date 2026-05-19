from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from .book_names import parse_reference_path, parse_reference_text


def _to_int(value: Any) -> int | None:
    if value in (None, ""):
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


@dataclass(slots=True)
class ScriptureReference:
    label: str
    title: str
    href: str
    bible_book: int | str | None
    chapter_start: int | None
    chapter_end: int | None = None
    verse_start: int | None = None
    verse_end: int | None = None

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "ScriptureReference":
        raw_bible_book = data.get("bible_book")
        
        # Merge inferred values sequentially, prioritizing non-None values
        inferred: dict[str, Any] = {}
        
        # 1. Parse path from href
        path_res = parse_reference_path(str(data.get("href", "")))
        if path_res:
            for k, v in path_res.items():
                if v is not None:
                    inferred[k] = v
                    
        # 2. Parse title
        title_res = parse_reference_text(str(data.get("title", "")))
        if title_res:
            for k, v in title_res.items():
                if v is not None:
                    inferred[k] = v
                    
        # 3. Parse label
        label_res = parse_reference_text(str(data.get("label", "")))
        if label_res:
            for k, v in label_res.items():
                if v is not None:
                    inferred[k] = v
        
        bible_book = _to_int(raw_bible_book)
        if bible_book is None:
            bible_book = str(raw_bible_book) if raw_bible_book not in (None, "") else None
        if bible_book is None:
            bible_book = inferred.get("book") or inferred.get("url_code")

        return cls(
            label=str(data.get("label", "")),
            title=str(data.get("title", "")),
            href=str(data.get("href", "")),
            bible_book=bible_book,
            chapter_start=_to_int(data.get("chapter_start")) if _to_int(data.get("chapter_start")) is not None else _to_int(inferred.get("chapter")),
            chapter_end=_to_int(data.get("chapter_end")) if _to_int(data.get("chapter_end")) is not None else _to_int(inferred.get("chapter_end")),
            verse_start=_to_int(data.get("verse_start")) if _to_int(data.get("verse_start")) is not None else _to_int(inferred.get("verse_start")),
            verse_end=_to_int(data.get("verse_end")) if _to_int(data.get("verse_end")) is not None else _to_int(inferred.get("verse_end")),
        )

    def raw_reference(self) -> str:
        if self.chapter_start is None:
            return ""
        if self.verse_start is None:
            if self.chapter_end and self.chapter_end != self.chapter_start:
                return f"{self.chapter_start}-{self.chapter_end}"
            return str(self.chapter_start)
        if self.verse_end:
            return f"{self.chapter_start}:{self.verse_start}-{self.verse_end}"
        return f"{self.chapter_start}:{self.verse_start}"


@dataclass(slots=True)
class LessonSection:
    order: int
    heading_level: int
    heading: str
    scripture_refs: list[ScriptureReference] = field(default_factory=list)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "LessonSection":
        refs = [ScriptureReference.from_dict(item) for item in data.get("scripture_refs", [])]
        return cls(
            order=_to_int(data.get("order")) or 0,
            heading_level=_to_int(data.get("heading_level")) or 0,
            heading=str(data.get("heading", "")).strip(),
            scripture_refs=refs,
        )


@dataclass(slots=True)
class LessonMetadata:
    source_url: str
    module_code: str
    course_id: str
    course_title: str
    lesson_nr: int
    page_title: str
    scraped_at: str
    sections: list[LessonSection] = field(default_factory=list)
    scripture_refs: list[ScriptureReference] = field(default_factory=list)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "LessonMetadata":
        return cls(
            source_url=str(data.get("source_url", "")),
            module_code=str(data.get("module_code", "")),
            course_id=str(data.get("course_id", "")),
            course_title=str(data.get("course_title", "")),
            lesson_nr=_to_int(data.get("lesson_nr")) or 0,
            page_title=str(data.get("page_title", "")).strip(),
            scraped_at=str(data.get("scraped_at", "")),
            sections=[LessonSection.from_dict(item) for item in data.get("sections", [])],
            scripture_refs=[ScriptureReference.from_dict(item) for item in data.get("scripture_refs", [])],
        )


@dataclass(slots=True)
class ChapterSource:
    book_title: str
    chapter_number: int
    chapter_title: str
    markdown_path: Path
    metadata_path: Path
    source_url: str
    course_id: str
    module_code: str
    translation_output_path: Path
    booklet_output_path: Path

    @property
    def key(self) -> str:
        return f"{self.book_title}::{self.chapter_number}"

    @property
    def translation_log_output_path(self) -> Path:
        parts = list(self.translation_output_path.parts)
        try:
            # find index of 'translations'. it's placed inside output/translations by indexer
            idx = parts.index("translations")
            parts.insert(idx, "logs")
            return Path(*parts).with_name(self.translation_output_path.stem + ".translation.json")
        except ValueError:
            return self.translation_output_path.with_name(self.translation_output_path.stem + ".translation.json")

    def to_dict(self) -> dict[str, Any]:
        return {
            "book_title": self.book_title,
            "chapter_number": self.chapter_number,
            "chapter_title": self.chapter_title,
            "markdown_path": str(self.markdown_path),
            "metadata_path": str(self.metadata_path),
            "source_url": self.source_url,
            "course_id": self.course_id,
            "module_code": self.module_code,
            "translation_output_path": str(self.translation_output_path),
            "booklet_output_path": str(self.booklet_output_path),
        }


@dataclass(slots=True)
class BookRecord:
    title: str
    folder_path: Path
    chapters: list[ChapterSource] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            "title": self.title,
            "folder_path": str(self.folder_path),
            "chapter_count": len(self.chapters),
            "chapters": [chapter.to_dict() for chapter in self.chapters],
        }


@dataclass(slots=True)
class JobResult:
    job_type: str
    chapter_key: str
    source_path: Path
    output_path: Path
    status: str
    message: str

    def to_dict(self) -> dict[str, str]:
        return {
            "job_type": self.job_type,
            "chapter_key": self.chapter_key,
            "source_path": str(self.source_path),
            "output_path": str(self.output_path),
            "status": self.status,
            "message": self.message,
        }
