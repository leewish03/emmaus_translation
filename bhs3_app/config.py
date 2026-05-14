from __future__ import annotations

import json
import os
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from .app_paths import CONFIG_DIR, PROJECT_ROOT, resolve_project_path


@dataclass
class AppConfig:
    project_root: Path
    input_root: Path
    output_root: Path
    bible_json_path: Path
    translation_prompt_path: Path
    chat_prompt_path: Path
    openai_base_url: str
    translation_model: str
    request_timeout_sec: int
    translation_temperature: float
    max_chunk_chars: int
    overwrite_default: bool
    log_level: str
    openai_api_key: str | None = None

    @property
    def translations_dir(self) -> Path:
        return self.output_root / "translations"

    @property
    def scripture_books_dir(self) -> Path:
        return self.output_root / "scripture_books"

    @property
    def manifests_dir(self) -> Path:
        return self.output_root / "manifests"

    @property
    def logs_dir(self) -> Path:
        return self.project_root / "logs"

    @property
    def log_path(self) -> Path:
        return self.logs_dir / "app.log"

    def ensure_runtime_dirs(self) -> None:
        for directory in (
            self.output_root,
            self.translations_dir,
            self.scripture_books_dir,
            self.manifests_dir,
            self.logs_dir,
        ):
            directory.mkdir(parents=True, exist_ok=True)


def _read_json(path: Path) -> dict[str, Any]:
    if not path.exists():
        return {}
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def load_app_config() -> AppConfig:
    base_config = _read_json(CONFIG_DIR / "app.json")
    local_config = _read_json(CONFIG_DIR / "app.local.json")
    merged = {**base_config, **local_config}

    config = AppConfig(
        project_root=PROJECT_ROOT,
        input_root=resolve_project_path(merged.get("input_root", "organized")),
        output_root=resolve_project_path(merged.get("output_root", "output")),
        bible_json_path=resolve_project_path(merged.get("bible_json_path", "data/bible.json")),
        translation_prompt_path=resolve_project_path("config/prompts/translation.md"),
        chat_prompt_path=resolve_project_path("config/prompts/chat.md"),
        openai_base_url=str(merged.get("openai_base_url", "https://api.openai.com/v1")).rstrip("/"),
        translation_model=str(merged.get("translation_model", "gpt-4.1-mini")),
        request_timeout_sec=int(merged.get("request_timeout_sec", 180)),
        translation_temperature=float(merged.get("translation_temperature", 0.2)),
        max_chunk_chars=int(merged.get("max_chunk_chars", 6000)),
        overwrite_default=bool(merged.get("overwrite_default", False)),
        log_level=str(merged.get("log_level", "INFO")),
        openai_api_key=(
            os.getenv("OPENAI_API_KEY")
            or merged.get("openai_api_key")
            or None
        ),
    )
    config.ensure_runtime_dirs()
    return config
