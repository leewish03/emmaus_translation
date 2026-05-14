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
)
from .models import ChapterSource

logger = logging.getLogger(__name__)

TRANSLATION_RESPONSE_SCHEMA = {
    "type": "json_schema",
    "json_schema": {
        "name": "TranslationResponse",
        "schema": {
            "type": "object",
            "properties": {
                "chapter_id": {"type": "string"},
                "book_title": {"type": "string"},
                "chapter_number": {"type": "string"},
                "translated_markdown": {"type": "string"},
                "term_decisions": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "source_term": {"type": "string"},
                            "target_term": {"type": "string"},
                            "reason": {"type": "string"}
                        },
                        "required": ["source_term", "target_term", "reason"],
                        "additionalProperties": False
                    }
                },
                "translated_headings": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "original_heading": {"type": "string"},
                            "translated_heading": {"type": "string"}
                        },
                        "required": ["original_heading", "translated_heading"],
                        "additionalProperties": False
                    }
                },
                "review_flags": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "type": {"type": "string"},
                            "source_snippet": {"type": "string"},
                            "note": {"type": "string"}
                        },
                        "required": ["type", "source_snippet", "note"],
                        "additionalProperties": False
                    }
                }
            },
            "required": [
                "chapter_id",
                "book_title",
                "chapter_number",
                "translated_markdown",
                "term_decisions",
                "translated_headings",
                "review_flags"
            ],
            "additionalProperties": False
        },
        "strict": True
    }
}

CHAT_RESPONSE_SCHEMA = {
    "type": "json_schema",
    "json_schema": {
        "name": "ChatResponse",
        "schema": {
            "type": "object",
            "properties": {
                "reply_message": {"type": "string"},
                "replacements": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "target_text": {"type": "string"},
                            "replacement_text": {"type": "string"}
                        },
                        "required": ["target_text", "replacement_text"],
                        "additionalProperties": False
                    }
                },
                "new_glossary_terms": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "en": {"type": "string"},
                            "ko": {"type": "string"}
                        },
                        "required": ["en", "ko"],
                        "additionalProperties": False
                    }
                }
            },
            "required": ["reply_message", "replacements", "new_glossary_terms"],
            "additionalProperties": False
        },
        "strict": True
    }
}


@dataclass(slots=True)
class TranslationPayload:
    content: str
    api_response: dict
    model: str
    prompt_hash: str
    translated_at: str


class TranslationService:
    def __init__(self, config: AppConfig):
        self.config = config
        self.prompt_template = read_text(config.translation_prompt_path)
        self.prompt_hash = prompt_hash(self.prompt_template, json.dumps(TRANSLATION_RESPONSE_SCHEMA))

    def translate_chapter(self, chapter: ChapterSource, glossary_text: str = "(None provided yet)") -> TranslationPayload:
        if not self.config.openai_api_key:
            raise RuntimeError(
                "OPENAI_API_KEY or config/app.local.json openai_api_key is required."
            )

        source_markdown = read_text(chapter.markdown_path)
        
        user_prompt = (
            f"Book Title: {chapter.book_title}\n"
            f"Chapter Number: {chapter.chapter_number}\n"
            f"File Path: {chapter.markdown_path.name}\n\n"
            f"Glossary Subset: {glossary_text}\n\n"
            f"Markdown Content:\n"
            f"{source_markdown}"
        )

        api_response = self._translate_structured(self.prompt_template, user_prompt)

        translated = api_response.get("translated_markdown", "")
        translated = normalize_bible_links_to_korean(translated, use_abbreviation=False)
        
        return TranslationPayload(
            content=translated,
            api_response=api_response,
            model=self.config.translation_model,
            prompt_hash=self.prompt_hash,
            translated_at=datetime.now(timezone.utc).isoformat(),
        )

    def _translate_structured(self, system_prompt: str, user_prompt: str) -> dict:
        payload = {
            "model": self.config.translation_model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "response_format": TRANSLATION_RESPONSE_SCHEMA,
        }
        
        # gpt-5.4 reasoning extensions
        if self.config.translation_model.startswith("gpt-5.4"):
            payload["reasoning_effort"] = "high"
            payload["verbosity"] = "high"
            payload["summary"] = "none"
            payload["store"] = True
            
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
            content_str = data["choices"][0]["message"]["content"]
            parsed_content = json.loads(content_str)
        except Exception as e:
            logger.error(f"Translation API request failed: {e}")
            raise
            
        return parsed_content

    def chat_with_context(self, original_text: str, translated_text: str, glossary_text: str, history: list, user_message: str) -> dict:
        try:
            prompt_template = read_text(self.config.chat_prompt_path)
        except Exception as e:
            logger.warning(f"Failed to read chat prompt from {self.config.chat_prompt_path}, using fallback. {e}")
            prompt_template = (
                "You are a helpful AI Translation Assistant for a theological text translation project. "
                "You are chatting with a human reviewer.\n\n"
                "<Glossary>\n{glossary_text}\n</Glossary>\n\n"
                "<English Original>\n{original_text}\n</English Original>\n\n"
                "<Korean Translation>\n{translated_text}\n</Korean Translation>\n\n"
                "Respond to the user's message in Korean. "
                "If the user asks to modify the translation, populate 'replacements' with the exact string in the Korean Translation to be replaced and what to replace it with. Do NOT provide replacements if the user just asks a question or if no changes are needed. target_text MUST exactly match the text currently in the translation. "
                "If the user asks to add terms to the glossary, populate 'new_glossary_terms'. "
                "Otherwise, leave those arrays empty. Your 'reply_message' should be kind and helpful."
            )
            
        # 프롬프트 템플릿에 변수 주입
        system_prompt = prompt_template.format(
            glossary_text=glossary_text,
            original_text=original_text,
            translated_text=translated_text
        )

        messages = [{"role": "system", "content": system_prompt}]
        for msg in history:
            # history comes from frontend as {"role": "user"|"assistant", "content": "..."}
            messages.append({"role": msg.get("role", "user"), "content": msg.get("content", "")})
        messages.append({"role": "user", "content": user_message})

        payload = {
            "model": self.config.translation_model,
            "messages": messages,
            "response_format": CHAT_RESPONSE_SCHEMA,
        }
        
        if self.config.translation_model.startswith("gpt-5.4"):
            payload["reasoning_effort"] = "high"
            payload["verbosity"] = "high"
            payload["summary"] = "none"
            payload["store"] = True
            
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
            with request.urlopen(req) as resp:
                result_json = json.loads(resp.read().decode("utf-8"))
            
            content = result_json.get("choices", [{}])[0].get("message", {}).get("content")
            if not content:
                raise ValueError("Empty content from API")
            
            return json.loads(content)
        except Exception as e:
            logger.error(f"Chat API failed: {e}")
            raise RuntimeError("Translation schema content was not properly returned from the OpenAI response.")

    @staticmethod
    def _supports_temperature(model_name: str) -> bool:
        normalized = model_name.strip().lower()
        return not normalized.startswith(("o1", "o3", "o4"))

