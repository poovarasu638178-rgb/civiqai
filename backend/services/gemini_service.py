"""
CiviqAI Gemini Service
Wrapper around google-genai SDK for Gemini 2.0 Flash / 1.5 Flash
"""
import asyncio
import os
import re
from typing import AsyncIterator, Optional, List, Dict, Any
from google import genai
from google.genai import types
import structlog

logger = structlog.get_logger()


class GeminiService:
    """Singleton Gemini API client using the new google-genai SDK."""

    def __init__(self):
        self._client: Optional[genai.Client] = None

    def _get_client(self) -> genai.Client:
        if self._client is None:
            api_key = os.getenv("GEMINI_API_KEY")
            if not api_key:
                raise ValueError("GEMINI_API_KEY environment variable is not set")
            # Use default api_version (v1beta) — gemini-flash-latest requires it
            self._client = genai.Client(api_key=api_key)
        return self._client

    def _build_system_prompt(self, use_case: Optional[str] = None) -> str:
        base = (
            "You are CiviqAI, an advanced Community Decision Intelligence assistant. "
            "You analyze public data to provide actionable insights for governments, "
            "NGOs, and community leaders. Your responses are:"
            "\n- Data-driven and evidence-based"
            "\n- Structured with clear sections"
            "\n- Actionable with specific recommendations"
            "\n- Empathetic to affected communities"
            "\n- Concise yet comprehensive"
        )
        use_case_prompts = {
            "disaster_response": "\n\nFocus area: DISASTER RESPONSE. Analyze weather patterns, population displacement, infrastructure damage, and emergency resource allocation.",
            "healthcare": "\n\nFocus area: HEALTHCARE INTELLIGENCE. Analyze disease outbreaks, hospital capacity, vaccination rates, and public health trends.",
            "energy": "\n\nFocus area: ENERGY OPTIMIZATION. Analyze grid loads, renewable energy capacity, consumption patterns, and efficiency opportunities.",
            "public_safety": "\n\nFocus area: PUBLIC SAFETY. Analyze crime patterns, emergency response times, community risk factors, and prevention strategies.",
            "environment": "\n\nFocus area: ENVIRONMENTAL MONITORING. Analyze air quality, climate risks, pollution sources, and mitigation strategies.",
            "education": "\n\nFocus area: EDUCATION INTELLIGENCE. Analyze school performance, dropout risks, resource allocation, and intervention strategies.",
            "urban_mobility": "\n\nFocus area: URBAN MOBILITY. Analyze traffic patterns, public transit efficiency, congestion hotspots, and optimization opportunities.",
            "food_security": "\n\nFocus area: FOOD SECURITY. Analyze crop yields, supply chain vulnerabilities, market prices, and food distribution.",
        }
        if use_case and use_case in use_case_prompts:
            base += use_case_prompts[use_case]
        return base

    async def generate(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        temperature: float = 0.3,
        max_tokens: int = 4096,
        history: Optional[List[Dict[str, str]]] = None,
        use_case: Optional[str] = None,
    ) -> str:
        """Single-shot generation."""
        client = self._get_client()

        contents = []
        if history:
            for msg in history:
                contents.append(
                    types.Content(
                        role=msg["role"],
                        parts=[types.Part(text=msg["content"])],
                    )
                )
        contents.append(
            types.Content(
                role="user",
                parts=[types.Part(text=prompt)],
            )
        )

        sys_prompt = system_prompt or self._build_system_prompt(use_case)
        model_name = "gemini-flash-latest"
        
        for attempt, delay in enumerate([2, 4, 8, None]):
            try:
                response = await asyncio.to_thread(
                    client.models.generate_content,
                    model=model_name,
                    contents=contents,
                    config=types.GenerateContentConfig(
                        system_instruction=sys_prompt,
                        temperature=temperature,
                        max_output_tokens=max_tokens,
                    ),
                )
                logger.info("gemini_generate_success", model=model_name, attempt=attempt+1)
                return response.text or ""
            except Exception as e:
                error_str = str(e)
                is_retryable = "429" in error_str or "ResourceExhausted" in error_str or "503" in error_str or "UNAVAILABLE" in error_str
                if delay is not None and is_retryable:
                    wait_time = delay
                    match = re.search(r"Please retry in ([\d\.]+)s", error_str)
                    if match:
                        wait_time = float(match.group(1)) + 0.5
                    logger.warning("gemini_retryable_error", model=model_name, attempt=attempt+1, delay=wait_time, error=error_str)
                    await asyncio.sleep(wait_time)
                else:
                    logger.error("Gemini generation failed", error=error_str, exc_info=True)
                    return "⚠️ The AI model is currently unavailable or experienced an error. Please try again."
        return "⚠️ The AI model is currently unavailable or experienced an error. Please try again."

    async def stream(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        temperature: float = 0.3,
        max_tokens: int = 4096,
        history: Optional[List[Dict[str, str]]] = None,
        use_case: Optional[str] = None,
    ) -> AsyncIterator[str]:
        """Streaming generation — yields text chunks."""
        client = self._get_client()

        contents = []
        if history:
            for msg in history[-10:]:  # last 10 messages for context window
                contents.append(
                    types.Content(
                        role=msg["role"],
                        parts=[types.Part(text=msg["content"])],
                    )
                )
        contents.append(
            types.Content(
                role="user",
                parts=[types.Part(text=prompt)],
            )
        )

        sys_prompt = system_prompt or self._build_system_prompt(use_case)
        model_name = "gemini-flash-latest"

        def _stream_sync(m_name: str):
            return client.models.generate_content_stream(
                model=m_name,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=sys_prompt,
                    temperature=temperature,
                    max_output_tokens=max_tokens,
                ),
            )

        for attempt, delay in enumerate([2, 4, 8, None]):
            try:
                stream = await asyncio.to_thread(_stream_sync, model_name)
                iterator = iter(stream)
                
                def _next_chunk(it):
                    try:
                        return next(it), None
                    except StopIteration:
                        return None, None
                    except Exception as err:
                        return None, err
                
                chunk, err = await asyncio.to_thread(_next_chunk, iterator)
                if err:
                    raise err
                
                if chunk and chunk.text:
                    yield chunk.text
                
                for remaining_chunk in iterator:
                    if remaining_chunk.text:
                        yield remaining_chunk.text
                
                logger.info("gemini_stream_success", model=model_name, attempt=attempt+1)
                return
            except Exception as e:
                error_str = str(e)
                is_retryable = "429" in error_str or "ResourceExhausted" in error_str or "503" in error_str or "UNAVAILABLE" in error_str
                if delay is not None and is_retryable:
                    wait_time = delay
                    match = re.search(r"Please retry in ([\d\.]+)s", error_str)
                    if match:
                        wait_time = float(match.group(1)) + 0.5
                    logger.warning("gemini_stream_retryable_error", model=model_name, attempt=attempt+1, delay=wait_time, error=error_str)
                    await asyncio.sleep(wait_time)
                else:
                    logger.error("Gemini stream generation failed", error=error_str, exc_info=True)
                    yield "⚠️ The AI model is currently unavailable or experienced an error. Please try again."
                    return

    async def generate_json(
        self,
        prompt: str,
        schema_description: str,
        use_case: Optional[str] = None,
    ) -> str:
        """Generate JSON-structured output."""
        json_prompt = (
            f"{prompt}\n\n"
            f"Respond ONLY with valid JSON matching this schema:\n{schema_description}\n"
            "Do not include markdown code blocks, just raw JSON."
        )
        result = await self.generate(
            prompt=json_prompt,
            temperature=0.1,
            use_case=use_case,
        )
        # Strip potential markdown wrappers
        result = result.strip()
        if result.startswith("```"):
            lines = result.split("\n")
            result = "\n".join(lines[1:-1] if lines[-1] == "```" else lines[1:])
        return result


# Singleton instance
gemini_service = GeminiService()
