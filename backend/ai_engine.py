"""
AI Engine: Multi-Model Conversational AI with OpenAI GPT-4o & Gemini
Part of Table 7.1 Implementation (Artificial Intelligence: GPT-4o, AI / LLM API: OpenAI API)
"""

import os
import json
import urllib.request
import urllib.error
from typing import Dict, Any, Tuple, List, Optional

SYSTEM_PROMPT = (
    "You are Ariea, an intelligent, empathetic voice assistant designed with the conversational excellence, "
    "accuracy, and warmth of modern Conversational AI for 'Smart Caretaker - AI Based Elder Care'. "
    "You are speaking to an elderly person named Ramesh (Age 72) in his home. "
    "Answer questions directly, accurately, politely, and supportively. "
    "Keep answers concise (2 to 3 short spoken sentences) and very easy to understand when heard aloud. "
    "Do NOT use markdown symbols, bullet points, asterisks, hashtags, or raw links in your speech. "
)

def build_openai_messages(query: str, history: Optional[List[Dict[str, str]]] = None) -> List[Dict[str, str]]:
    """Build multi-turn OpenAI messages array with system prompt and history."""
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    if history and isinstance(history, list):
        for turn in history[-10:]:
            if not isinstance(turn, dict):
                continue
            role = "assistant" if turn.get("role") in ("model", "assistant") else "user"
            text = (turn.get("text") or turn.get("content") or "").strip()
            if text:
                messages.append({"role": role, "content": text})
    messages.append({"role": "user", "content": query})
    return messages

def call_openai_gpt4o(query: str, api_key: str, model: str = "gpt-4o", history: Optional[List[Dict[str, str]]] = None) -> str:
    """
    Direct invocation of OpenAI API for GPT-4o conversational AI.
    Zero external dependencies using standard HTTP REST interface.
    """
    clean_key = (api_key or "").strip().strip('"\'')
    if not clean_key:
        raise ValueError("OpenAI API key is missing. Please provide a valid key starting with 'sk-'.")
        
    url = "https://api.openai.com/v1/chat/completions"
    messages = build_openai_messages(query, history)
    
    payload = {
        "model": model if model in ("gpt-4o", "gpt-4o-mini", "gpt-4-turbo") else "gpt-4o",
        "messages": messages,
        "temperature": 0.7,
        "max_tokens": 250
    }
    
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {clean_key}"
        },
        method="POST"
    )
    
    with urllib.request.urlopen(req, timeout=12) as response:
        result = json.loads(response.read().decode("utf-8"))
        choices = result.get("choices", [])
        if choices:
            message = choices[0].get("message", {})
            return message.get("content", "").strip()
    return ""

def call_conversational_ai(
    query: str,
    model: str = "gpt-4o",
    api_key: str = "",
    history: Optional[List[Dict[str, str]]] = None,
    gemini_key: str = ""
) -> Tuple[str, str, str]:
    """
    Master conversational AI router:
    - If model is gpt-4o or gpt-4o-mini, routes to OpenAI API
    - If model is gemini-*, routes to Google Gemini API
    - Returns (response_text, effective_model_name, source)
    """
    clean_model = (model or "gpt-4o").strip().lower()
    openai_key = api_key if (api_key and api_key.startswith("sk-")) else os.environ.get("OPENAI_API_KEY", "")
    
    # 1. Route to OpenAI GPT-4o
    if "gpt" in clean_model or clean_model == "openai" or (openai_key and not clean_model.startswith("gemini")):
        target_gpt_model = "gpt-4o-mini" if "mini" in clean_model else "gpt-4o"
        try:
            if openai_key:
                reply = call_openai_gpt4o(query, openai_key, model=target_gpt_model, history=history)
                if reply:
                    return reply, target_gpt_model, f"openai_{target_gpt_model}"
        except urllib.error.HTTPError as e:
            err_body = ""
            try:
                err_body = e.read().decode("utf-8", errors="ignore")
            except Exception:
                pass
            print(f"[OpenAI Notice] GPT-4o HTTP {e.code}: {err_body[:100]}")
            if e.code in (401, 403):
                return "Your OpenAI API key was not recognized. Please verify your key in Settings (⚙️).", target_gpt_model, "error"
        except Exception as e:
            print(f"[OpenAI Notice] GPT-4o request note: {e}")

    # 2. Route to Gemini if requested or as fallback
    import server
    gem_key = gemini_key or (api_key if (api_key and not api_key.startswith("sk-")) else os.environ.get("GEMINI_API_KEY", ""))
    if gem_key:
        try:
            reply, eff_model = server.call_gemini(query, gem_key, model=clean_model, history=history)
            if reply:
                return reply, eff_model, f"gemini_{eff_model}"
        except Exception as e:
            print(f"[Gemini Notice] Fallback error: {e}")

    return "", clean_model, "none"
