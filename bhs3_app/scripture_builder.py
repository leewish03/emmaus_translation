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

        lines: list[str] = [f"# {metadata.page_title}", ""]
        used_references: list[str] = []

        for section in metadata.sections:
            refs = section.scripture_refs
            if not refs:
                continue
            if section.heading:
                lines.extend([f"## {section.heading}", ""])

            for reference in refs:
                heading = self.bible_service.passage_heading(reference)
                used_references.append(heading)
                lines.extend([f"### ({heading})", ""])
                verse_lines = self.bible_service.passage_lines(reference)
                if verse_lines:
                    lines.extend(f"{verse}    {text}" for verse, text in verse_lines)
                else:
                    lines.append("_본문을 찾지 못했습니다._")
                lines.append("")

        while lines and not lines[-1].strip():
            lines.pop()

        return ScriptureBookletPayload(
            content="\n".join(lines) + "\n",
            used_references=used_references,
            built_at=datetime.now(timezone.utc).isoformat(),
        )
