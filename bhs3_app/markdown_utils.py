from __future__ import annotations

import hashlib
import re
from pathlib import Path

from .book_names import extract_url_code, korean_reference_from_parts, normalize_reference_label


INVALID_FILENAME_CHARS = re.compile(r'[<>:"/\\|?*]')
HEADING_SPLIT_RE = re.compile(r"(?m)(?=^#{1,6}\s)")
LINK_RE = re.compile(r"\[([^\]]+)\]\((https?://bible\.emmaus\.study/[A-Za-z0-9]+/[^\)]+)\)")
REFERENCE_PATH_RE = re.compile(r"^[A-Z0-9]+/(?P<chapter>\d+):(?P<start>\d+)(?:-(?P<end>\d+))?$")


def normalize_newlines(text: str) -> str:
    return text.replace("\r\n", "\n").replace("\r", "\n")


def sanitize_filename(name: str) -> str:
    cleaned = INVALID_FILENAME_CHARS.sub("", name).strip().rstrip(".")
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned or "untitled"


def build_chapter_filename(book_title: str, chapter_number: int, chapter_title: str) -> str:
    safe_book = sanitize_filename(book_title)
    safe_title = sanitize_filename(chapter_title)
    return f"{safe_book} - Chapter {chapter_number:02d} - {safe_title}.md"


def split_markdown_sections(markdown_text: str, max_chars: int) -> list[str]:
    text = normalize_newlines(markdown_text).strip()
    if not text:
        return []

    blocks = [block.strip() for block in HEADING_SPLIT_RE.split(text) if block.strip()]
    chunks: list[str] = []
    current: list[str] = []
    current_size = 0

    for block in blocks:
        block_size = len(block)
        if block_size > max_chars:
            for paragraph in [part.strip() for part in block.split("\n\n") if part.strip()]:
                if current and current_size + len(paragraph) + 2 > max_chars:
                    chunks.append("\n\n".join(current).strip())
                    current = []
                    current_size = 0
                current.append(paragraph)
                current_size += len(paragraph) + 2
            continue

        if current and current_size + block_size + 2 > max_chars:
            chunks.append("\n\n".join(current).strip())
            current = []
            current_size = 0

        current.append(block)
        current_size += block_size + 2

    if current:
        chunks.append("\n\n".join(current).strip())
    return chunks


def strip_wrapping_code_fence(text: str) -> str:
    stripped = text.strip()
    if stripped.startswith("```") and stripped.endswith("```"):
        lines = stripped.splitlines()
        if len(lines) >= 3:
            return "\n".join(lines[1:-1]).strip()
    return stripped


def prompt_hash(system_prompt: str, user_prompt_template: str) -> str:
    digest = hashlib.sha256()
    digest.update(system_prompt.encode("utf-8"))
    digest.update(b"\n---\n")
    digest.update(user_prompt_template.encode("utf-8"))
    return digest.hexdigest()[:16]


def render_translation_prompt(template: str, *, book_title: str, chapter_title: str, content: str) -> str:
    return (
        template.replace("{{BOOK_TITLE}}", book_title)
        .replace("{{CHAPTER_TITLE}}", chapter_title)
        .replace("{{CONTENT}}", content)
    )


def normalize_bible_links_to_korean(markdown_text: str, *, use_abbreviation: bool = False) -> str:
    def replace(match: re.Match[str]) -> str:
        label = match.group(1)
        href = match.group(2)
        parsed = href.removeprefix("https://bible.emmaus.study/").strip("/")
        path_match = REFERENCE_PATH_RE.match(parsed)
        if path_match:
            code = extract_url_code(href)
            korean_label = korean_reference_from_parts(
                url_code=code,
                chapter=path_match.group("chapter"),
                verse_start=path_match.group("start"),
                verse_end=path_match.group("end"),
                use_abbreviation=use_abbreviation,
            )
        else:
            korean_label = normalize_reference_label(label, use_abbreviation=use_abbreviation)
        return f"[{korean_label}]({href})"

    return LINK_RE.sub(replace, markdown_text)


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8")
