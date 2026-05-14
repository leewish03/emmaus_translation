from __future__ import annotations

import json
import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from urllib import error, request

from .config import AppConfig
from .markdown_utils import (
    normalize_bible_links_to_korean,
    prompt_hash,
    read_text,
    render_translation_prompt,
    split_markdown_sections,
    strip_wrapping_code_fence,
)
from .models import ChapterSource


logger = logging.getLogger(__name__)

SYSTEM_PROMPT = (
    "You are a professional Korean Christian translator. "
    "Translate English Markdown into clear, natural Korean while preserving all Markdown syntax, "
    "links, heading levels, emphasis, lists, and paragraph structure. Return only Markdown."
)


@dataclass(slots=True)
class TranslationPayload:
    content: str
    model: str
    prompt_hash: str
    translated_at: str


class TranslationService:
    def __init__(self, config: AppConfig):
        self.config = config
        self.prompt_template = read_text(config.translation_prompt_path)
        self.prompt_hash = prompt_hash(SYSTEM_PROMPT, self.prompt_template)

    def translate_chapter(self, chapter: ChapterSource) -> TranslationPayload:
        if not self.config.openai_api_key:
            raise RuntimeError(
                "OPENAI_API_KEY or config/app.local.json openai_api_key is required."
            )

        source_markdown = read_text(chapter.markdown_path)
        chunks = split_markdown_sections(source_markdown, self.config.max_chunk_chars)
        translated_chunks: list[str] = []

        for chunk in chunks:
            user_prompt = render_translation_prompt(
                self.prompt_template,
                book_title=chapter.book_title,
                chapter_title=chapter.chapter_title,
                content=chunk,
            )
            translated_chunks.append(self._translate_chunk(user_prompt))

        translated = "\n\n".join(part.strip() for part in translated_chunks if part.strip()).strip()
        translated = normalize_bible_links_to_korean(translated, use_abbreviation=False)
        return TranslationPayload(
            content=translated,
            model=self.config.translation_model,
            prompt_hash=self.prompt_hash,
            translated_at=datetime.now(timezone.utc).isoformat(),
        )

    def _translate_chunk(self, user_prompt: str) -> str:
        payload = {
            "model": self.config.translation_model,
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt},
            ],
        }
        if self._supports_temperature(self.config.translation_model):
            payload["temperature"] = self.config.translation_temperature

        encoded = json.dumps(payload).encode("utf-8")
        req = request.Request(
            url=f"{self.config.openai_base_url}/chat/completions",
            data=encoded,
            method="POST",
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.config.openai_api_key}",
            },
        )
        try:
            with request.urlopen(req, timeout=self.config.request_timeout_sec) as response:
                data = json.loads(response.read().decode("utf-8"))
        except error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")
            raise RuntimeError(f"OpenAI HTTP error {exc.code}: {detail}") from exc
        except error.URLError as exc:
            raise RuntimeError(f"OpenAI connection error: {exc}") from exc

        try:
            content = data["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError) as exc:
            logger.error("unexpected OpenAI response: %s", data)
            raise RuntimeError("Translation content was not found in the OpenAI response.") from exc
        return strip_wrapping_code_fence(content)

    @staticmethod
    def _supports_temperature(model_name: str) -> bool:
        normalized = model_name.strip().lower()
        return not normalized.startswith(("o1", "o3", "o4"))
