import os
import json
import logging
import asyncio
from typing import List, Dict, Any, Optional, AsyncGenerator
import requests

logger = logging.getLogger(__name__)

DEFAULT_OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
DEFAULT_MODEL = os.getenv("OLLAMA_DEFAULT_MODEL", "mistral:latest")


class OllamaClient:
    def __init__(self, base_url: str = DEFAULT_OLLAMA_BASE_URL, default_model: str = DEFAULT_MODEL):
        self.base_url = base_url.rstrip("/")
        self._active_model = default_model

    @property
    def active_model(self) -> str:
        return self._active_model

    @active_model.setter
    def active_model(self, model_name: str) -> None:
        self._active_model = model_name

    def _sync_check_health(self) -> bool:
        try:
            resp = requests.get(f"{self.base_url}/api/tags", timeout=(1.5, 2.0))
            return resp.status_code == 200
        except Exception:
            return False

    async def check_health(self) -> bool:
        """Check if local Ollama server is running and reachable."""
        return await asyncio.to_thread(self._sync_check_health)

    def _sync_list_models(self) -> List[str]:
        try:
            resp = requests.get(f"{self.base_url}/api/tags", timeout=(1.5, 3.0))
            if resp.status_code == 200:
                data = resp.json()
                return [m.get("name", "") for m in data.get("models", []) if m.get("name")]
        except Exception as e:
            logger.debug(f"Error listing Ollama models: {e}")
        return []

    async def list_models(self) -> List[str]:
        """Fetch list of locally installed model names from Ollama."""
        return await asyncio.to_thread(self._sync_list_models)

    async def ensure_active_model(self) -> str:
        """Verify active model is installed; fallback to first available if not."""
        models = await self.list_models()
        if not models:
            return self._active_model
        if self._active_model in models:
            return self._active_model
        for m in models:
            if m.startswith(self._active_model.split(":")[0]):
                self._active_model = m
                return m
        self._active_model = models[0]
        return self._active_model

    def _sync_chat(
        self,
        messages: List[Dict[str, str]],
        model: str,
        temperature: float,
        system_prompt: Optional[str],
    ) -> Dict[str, Any]:
        chat_messages = []
        if system_prompt:
            chat_messages.append({"role": "system", "content": system_prompt})
        chat_messages.extend(messages)

        payload = {
            "model": model,
            "messages": chat_messages,
            "stream": False,
            "keep_alive": "10m",
            "options": {
                "temperature": temperature,
                "num_predict": 480,
                "num_ctx": 2048,
            },
        }

        resp = requests.post(f"{self.base_url}/api/chat", json=payload, timeout=(2.0, 75.0))
        if resp.status_code != 200:
            raise RuntimeError(f"Ollama chat error (HTTP {resp.status_code}): {resp.text}")
        return resp.json()

    async def chat(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.3,
        system_prompt: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Send chat request to Ollama (non-streaming)."""
        target_model = model or self._active_model
        return await asyncio.to_thread(self._sync_chat, messages, target_model, temperature, system_prompt)

    async def chat_stream(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.3,
        system_prompt: Optional[str] = None,
    ) -> AsyncGenerator[str, None]:
        """Stream chat tokens from Ollama as an async generator."""
        target_model = model or self._active_model

        chat_messages = []
        if system_prompt:
            chat_messages.append({"role": "system", "content": system_prompt})
        chat_messages.extend(messages)

        payload = {
            "model": target_model,
            "messages": chat_messages,
            "stream": True,
            "keep_alive": "10m",
            "options": {
                "temperature": temperature,
                "num_predict": 480,
                "num_ctx": 2048,
            },
        }

        # Run streaming response generator in thread-safe manner
        def generate_chunks():
            resp = requests.post(f"{self.base_url}/api/chat", json=payload, stream=True, timeout=(3.0, 90.0))
            if resp.status_code != 200:
                raise RuntimeError(f"Ollama stream error (HTTP {resp.status_code}): {resp.text}")
            for line in resp.iter_lines():
                if not line:
                    continue
                try:
                    chunk = json.loads(line.decode("utf-8"))
                    msg = chunk.get("message", {})
                    content = msg.get("content", "")
                    if content:
                        yield content
                    if chunk.get("done", False):
                        break
                except Exception:
                    continue

        iterator = iter(generate_chunks())
        while True:
            chunk = await asyncio.to_thread(next, iterator, None)
            if chunk is None:
                break
            yield chunk


ollama_client = OllamaClient()
