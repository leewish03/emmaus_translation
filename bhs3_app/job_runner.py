from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Callable, Iterable

from .bible_service import BibleService
from .config import AppConfig
from .indexer import LibraryIndexer
from .manifests import append_jsonl
from .models import ChapterSource, JobResult
from .scripture_builder import ScriptureBookletBuilder
from .translation_service import TranslationService


logger = logging.getLogger(__name__)
ProgressCallback = Callable[[int, int, str], None]
LogCallback = Callable[[str], None]
CancelCallback = Callable[[], bool]


class JobRunner:
    def __init__(self, config: AppConfig, *, indexer: LibraryIndexer | None = None):
        self.config = config
        self.indexer = indexer or LibraryIndexer(config)
        self.translation_service = TranslationService(config)
        self.bible_service = BibleService(config.bible_json_path)
        self.scripture_builder = ScriptureBookletBuilder(self.bible_service)

    def run(
        self,
        *,
        chapters: Iterable[ChapterSource],
        mode: str,
        overwrite: bool,
        progress_callback: ProgressCallback | None = None,
        log_callback: LogCallback | None = None,
        cancel_callback: CancelCallback | None = None,
        glossary_text: str = "(None provided yet)",
    ) -> list[JobResult]:
        chapter_list = list(chapters)
        total_steps = len(chapter_list) * (2 if mode == "both" else 1)
        results: list[JobResult] = []
        completed = 0

        for chapter in chapter_list:
            if cancel_callback and cancel_callback():
                break

            if mode in {"translate", "both"}:
                completed += 1
                results.append(
                    self._run_one(
                        chapter=chapter,
                        job_type="translate",
                        overwrite=overwrite,
                        progress=(completed, total_steps),
                        progress_callback=progress_callback,
                        log_callback=log_callback,
                        glossary_text=glossary_text,
                    )
                )

            if cancel_callback and cancel_callback():
                break

            if mode in {"booklet", "both"}:
                completed += 1
                results.append(
                    self._run_one(
                        chapter=chapter,
                        job_type="booklet",
                        overwrite=overwrite,
                        progress=(completed, total_steps),
                        progress_callback=progress_callback,
                        log_callback=log_callback,
                    )
                )
        return results

    def _run_one(
        self,
        *,
        chapter: ChapterSource,
        job_type: str,
        overwrite: bool,
        progress: tuple[int, int],
        progress_callback: ProgressCallback | None,
        log_callback: LogCallback | None,
        glossary_text: str = "(None provided yet)",
    ) -> JobResult:
        output_path = chapter.translation_output_path if job_type == "translate" else chapter.booklet_output_path
        source_path = chapter.markdown_path if job_type == "translate" else chapter.metadata_path

        if progress_callback:
            progress_callback(progress[0], progress[1], f"{job_type}: {chapter.book_title} {chapter.chapter_number}")

        if output_path.exists() and not overwrite:
            result = JobResult(job_type, chapter.key, source_path, output_path, "skipped", "Skipped because output already exists.")
            self._write_manifest(chapter, result, extra={})
            return result

        try:
            output_path.parent.mkdir(parents=True, exist_ok=True)
            if job_type == "translate":
                payload = self.translation_service.translate_chapter(chapter, glossary_text=glossary_text)
                
                # output: translated/book/chapter-03.ko.md
                out_path_md = output_path.with_name(output_path.stem + ".ko.md")
                out_path_md.parent.mkdir(parents=True, exist_ok=True)
                out_path_md.write_text(payload.content, encoding="utf-8")
                
                # log: logs/translations/book/chapter-03.translation.json
                log_path = chapter.translation_log_output_path
                log_path.parent.mkdir(parents=True, exist_ok=True)
                
                # write JSON api_response
                import json
                log_path.write_text(json.dumps(payload.api_response, ensure_ascii=False, indent=2), encoding="utf-8")
                
                extra = {
                    "model": payload.model,
                    "prompt_hash": payload.prompt_hash,
                    "completed_at": payload.translated_at,
                    "log_path": str(log_path)
                }
                
                # Override the path string for tracking in manifests
                output_path = out_path_md
                
            else:
                payload = self.scripture_builder.build_for_chapter(chapter)
                output_path.write_text(payload.content, encoding="utf-8")
                extra = {
                    "used_references": payload.used_references,
                    "completed_at": payload.built_at,
                }

            message = f"{job_type} completed: {output_path.name}"
            if log_callback:
                log_callback(message)
            result = JobResult(job_type, chapter.key, source_path, output_path, "success", message)
            self._write_manifest(chapter, result, extra=extra)
            return result
        except Exception as exc:
            logger.error("%s failed for %s: %s", job_type, chapter.key, exc)
            message = f"{job_type} failed: {exc}"
            if log_callback:
                log_callback(message)
            result = JobResult(job_type, chapter.key, source_path, output_path, "failed", message)
            self._write_manifest(chapter, result, extra={"error": str(exc)})
            return result

    def _write_manifest(self, chapter: ChapterSource, result: JobResult, *, extra: dict[str, object]) -> None:
        record = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "job_type": result.job_type,
            "status": result.status,
            "message": result.message,
            "chapter": chapter.to_dict(),
            "source_path": str(result.source_path),
            "output_path": str(result.output_path),
            **extra,
        }
        filename = "translations.jsonl" if result.job_type == "translate" else "scripture_books.jsonl"
        append_jsonl(self.config.manifests_dir / filename, record)
