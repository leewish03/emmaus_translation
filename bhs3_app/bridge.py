from __future__ import annotations

import logging
from pathlib import Path

from PySide6.QtCore import QObject, Property, QThread, QUrl, Signal, Slot
from PySide6.QtGui import QDesktopServices

from .config import AppConfig
from .indexer import LibraryIndexer
from .job_runner import JobRunner
from .markdown_utils import sanitize_filename
from .models import ChapterSource, JobResult
from .qml_models import DictListModel


logger = logging.getLogger(__name__)


class RunnerWorker(QObject):
    progress = Signal(int, int, str)
    logMessage = Signal(str)
    finished = Signal(list)

    def __init__(self, config: AppConfig, chapters: list[ChapterSource], mode: str, overwrite: bool):
        super().__init__()
        self.config = config
        self.chapters = chapters
        self.mode = mode
        self.overwrite = overwrite
        self.cancel_requested = False

    @Slot()
    def run(self) -> None:
        runner = JobRunner(self.config)
        results = runner.run(
            chapters=self.chapters,
            mode=self.mode,
            overwrite=self.overwrite,
            progress_callback=lambda current, total, message: self.progress.emit(current, total, message),
            log_callback=lambda message: self.logMessage.emit(message),
            cancel_callback=lambda: self.cancel_requested,
        )
        self.finished.emit(results)

    @Slot()
    def cancel(self) -> None:
        self.cancel_requested = True


class AppBridge(QObject):
    busyChanged = Signal()
    progressValueChanged = Signal()
    statusTextChanged = Signal()
    logTextChanged = Signal()
    previewTextChanged = Signal()
    selectedBookTitleChanged = Signal()
    selectedCountChanged = Signal()

    def __init__(self, config: AppConfig, books_model: DictListModel, chapters_model: DictListModel):
        super().__init__()
        self.config = config
        self.books_model = books_model
        self.chapters_model = chapters_model
        self.indexer = LibraryIndexer(config)
        self.library = []
        self.filtered_books = []
        self.current_book_title = ""
        self.current_chapters: list[ChapterSource] = []
        self.selection: set[str] = set()
        self.last_failed_keys: list[str] = []
        self._busy = False
        self._progress_value = 0
        self._status_text = "Ready"
        self._preview_text = ""
        self._log_lines: list[str] = []
        self._thread: QThread | None = None
        self._worker: RunnerWorker | None = None

    @Property(bool, notify=busyChanged)
    def busy(self) -> bool:
        return self._busy

    @Property(int, notify=progressValueChanged)
    def progressValue(self) -> int:
        return self._progress_value

    @Property(str, notify=statusTextChanged)
    def statusText(self) -> str:
        return self._status_text

    @Property(str, notify=logTextChanged)
    def logText(self) -> str:
        return "\n".join(self._log_lines[-200:])

    @Property(str, notify=previewTextChanged)
    def previewText(self) -> str:
        return self._preview_text

    @Property(str, notify=selectedBookTitleChanged)
    def selectedBookTitle(self) -> str:
        return self.current_book_title

    @Property(int, notify=selectedCountChanged)
    def selectedCount(self) -> int:
        return len(self.selection)

    @Slot()
    def scanLibrary(self) -> None:
        self.library = self.indexer.scan()
        self.indexer.write_library_manifest(self.library)
        self.filtered_books = self.library
        self._load_books_model()
        if self.library:
            self.chooseBook(self.library[0].title)
        chapter_count = sum(len(book.chapters) for book in self.library)
        self._set_status(f"Loaded {len(self.library)} books and {chapter_count} chapters.")

    @Slot(str)
    def filterBooks(self, query: str) -> None:
        needle = query.strip().lower()
        if not needle:
            self.filtered_books = self.library
        else:
            self.filtered_books = [book for book in self.library if needle in book.title.lower()]
        self._load_books_model()

    @Slot(str)
    def chooseBook(self, book_title: str) -> None:
        self.current_book_title = book_title
        self.selectedBookTitleChanged.emit()
        self.selection.clear()
        self.selectedCountChanged.emit()
        self.current_chapters = self.indexer.get_chapters_for_book(book_title)
        self.chapters_model.set_items([self._chapter_item(chapter) for chapter in self.current_chapters])
        if self.current_chapters:
            self.previewSource(0)

    @Slot(int, bool)
    def toggleChapterSelection(self, row: int, selected: bool) -> None:
        chapter = self._chapter_at(row)
        if not chapter:
            return
        if selected:
            self.selection.add(chapter.key)
        else:
            self.selection.discard(chapter.key)
        self.chapters_model.update_item(row, "selected", selected)
        self.selectedCountChanged.emit()

    @Slot()
    def selectAllVisibleChapters(self) -> None:
        self.selection = {chapter.key for chapter in self.current_chapters}
        for row in range(len(self.current_chapters)):
            self.chapters_model.update_item(row, "selected", True)
        self.selectedCountChanged.emit()

    @Slot()
    def clearVisibleSelection(self) -> None:
        self.selection.clear()
        for row in range(len(self.current_chapters)):
            self.chapters_model.update_item(row, "selected", False)
        self.selectedCountChanged.emit()

    @Slot(str, bool)
    def runJobs(self, mode: str, overwrite: bool) -> None:
        if self._busy:
            return
        chapters = [chapter for chapter in self.current_chapters if chapter.key in self.selection]
        if not chapters:
            self._append_log("No chapters selected.")
            return

        self.last_failed_keys = []
        self._set_busy(True)
        self._set_status("Running jobs...")
        self._thread = QThread()
        self._worker = RunnerWorker(self.config, chapters, mode, overwrite)
        self._worker.moveToThread(self._thread)
        self._thread.started.connect(self._worker.run)
        self._worker.progress.connect(self._on_worker_progress)
        self._worker.logMessage.connect(self._append_log)
        self._worker.finished.connect(self._on_worker_finished)
        self._worker.finished.connect(self._thread.quit)
        self._worker.finished.connect(self._worker.deleteLater)
        self._thread.finished.connect(self._thread.deleteLater)
        self._thread.start()

    @Slot()
    def cancelRun(self) -> None:
        if self._worker:
            self._worker.cancel()
            self._append_log("Cancel requested.")

    @Slot(str, bool)
    def rerunFailed(self, mode: str, overwrite: bool) -> None:
        if not self.last_failed_keys or self._busy:
            return
        self.selection = set(self.last_failed_keys)
        self.selectedCountChanged.emit()
        self.runJobs(mode, overwrite)

    @Slot(int)
    def previewSource(self, row: int) -> None:
        chapter = self._chapter_at(row)
        if not chapter:
            return
        self._set_preview(chapter.markdown_path.read_text(encoding="utf-8"))

    @Slot(int)
    def previewTranslation(self, row: int) -> None:
        chapter = self._chapter_at(row)
        if not chapter:
            return
        self._set_preview(self._safe_read(chapter.translation_output_path))

    @Slot(int)
    def previewBooklet(self, row: int) -> None:
        chapter = self._chapter_at(row)
        if not chapter:
            return
        self._set_preview(self._safe_read(chapter.booklet_output_path))

    @Slot()
    def openOutputRoot(self) -> None:
        QDesktopServices.openUrl(QUrl.fromLocalFile(str(self.config.output_root)))

    @Slot()
    def openCurrentBookOutput(self) -> None:
        if not self.current_book_title:
            return
        folder = self.config.output_root / "translations" / sanitize_filename(self.current_book_title)
        if not folder.exists():
            folder = self.config.output_root
        QDesktopServices.openUrl(QUrl.fromLocalFile(str(folder)))

    def _chapter_item(self, chapter: ChapterSource) -> dict[str, object]:
        return {
            "chapterNumber": chapter.chapter_number,
            "chapterTitle": chapter.chapter_title,
            "selected": chapter.key in self.selection,
            "hasTranslation": chapter.translation_output_path.exists(),
            "hasBooklet": chapter.booklet_output_path.exists(),
        }

    def _chapter_at(self, row: int) -> ChapterSource | None:
        if row < 0 or row >= len(self.current_chapters):
            return None
        return self.current_chapters[row]

    def _load_books_model(self) -> None:
        self.books_model.set_items(
            [{"title": book.title, "chapterCount": len(book.chapters)} for book in self.filtered_books]
        )

    def _safe_read(self, path: Path) -> str:
        if not path.exists():
            return "This file has not been generated yet."
        return path.read_text(encoding="utf-8")

    def _set_busy(self, value: bool) -> None:
        self._busy = value
        self.busyChanged.emit()

    def _set_status(self, text: str) -> None:
        self._status_text = text
        self.statusTextChanged.emit()

    def _set_preview(self, text: str) -> None:
        self._preview_text = text
        self.previewTextChanged.emit()

    def _append_log(self, text: str) -> None:
        self._log_lines.append(text)
        self.logTextChanged.emit()

    @Slot(int, int, str)
    def _on_worker_progress(self, current: int, total: int, message: str) -> None:
        self._progress_value = int((current / total) * 100) if total else 0
        self.progressValueChanged.emit()
        self._set_status(message)

    @Slot(list)
    def _on_worker_finished(self, results: list[JobResult]) -> None:
        failed = [result.chapter_key for result in results if result.status == "failed"]
        self.last_failed_keys = failed
        self._set_busy(False)
        self._progress_value = 100 if results else 0
        self.progressValueChanged.emit()
        success_count = sum(result.status == "success" for result in results)
        self._set_status(f"Finished. Success: {success_count}, Failed: {len(failed)}")
        if self.current_book_title:
            self.chooseBook(self.current_book_title)
        if results:
            last_success = next((result for result in reversed(results) if result.status == "success"), None)
            if last_success and last_success.output_path.exists():
                self._set_preview(last_success.output_path.read_text(encoding="utf-8"))
