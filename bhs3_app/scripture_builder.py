from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import datetime, timezone

from .bible_service import BibleService
from .models import ChapterSource, LessonMetadata


@dataclass(slots=True)
class ScriptureBookletPayload:
    content: str
    used_references: list[str]
    built_at: str


class ScriptureBookletBuilder:
    def __init__(self, bible_service: BibleService):
        self.bible_service = bible_service

    def build_for_chapter(self, chapter: ChapterSource) -> ScriptureBookletPayload:
        with chapter.metadata_path.open("r", encoding="utf-8") as handle:
            metadata = LessonMetadata.from_dict(json.load(handle))

        # 번역본 로그 파일 탐색 및 제목 매핑 추출
        translated_headings: dict[str, str] = {}
        if chapter.translation_log_output_path.exists():
            try:
                with chapter.translation_log_output_path.open("r", encoding="utf-8") as handle:
                    log_data = json.load(handle)
                    for item in log_data.get("translated_headings", []):
                        orig_clean = item["original_heading"].strip("# \t\n\r")
                        trans_clean = item["translated_heading"].strip("# \t\n\r")
                        translated_headings[orig_clean] = trans_clean
            except Exception:
                pass

        # Page Title도 번역이 있다면 적용할 수 있도록 매핑 확인 (보통 제목은 첫번째나 유사한 key)
        display_page_title = translated_headings.get(metadata.page_title.strip("# \t\n\r"), metadata.page_title)
        lines: list[str] = [f"# {display_page_title}", ""]
        used_references: list[str] = []

        for section in metadata.sections:
            refs = section.scripture_refs
            if not refs:
                continue
            if section.heading:
                clean_heading = section.heading.strip("# \t\n\r")
                display_heading = translated_headings.get(clean_heading, section.heading)
                lines.extend([f"## {display_heading}", ""])

            for reference in refs:
                try:
                    heading = self.bible_service.passage_heading(reference)
                    used_references.append(heading)
                    lines.extend([f"### ({heading})", ""])
                    verse_lines = self.bible_service.passage_lines(reference)
                    if verse_lines:
                        lines.extend(f"{label}    {text}" for label, text in verse_lines)
                    else:
                        lines.append("_Passage not found._")
                except Exception:
                    fallback = reference.title or reference.label or reference.href or "Unknown reference"
                    used_references.append(fallback)
                    lines.extend([f"### ({fallback})", "", "_Passage could not be resolved._"])
                lines.append("")

        while lines and not lines[-1].strip():
            lines.pop()

        return ScriptureBookletPayload(
            content="\n".join(lines) + "\n",
            used_references=used_references,
            built_at=datetime.now(timezone.utc).isoformat(),
        )
