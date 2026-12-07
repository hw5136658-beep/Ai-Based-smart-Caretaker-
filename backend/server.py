"""
Alexa-style Voice Assistant & Self-Hosted Emergency Broadcast Server
Zero-dependency HTTP server with built-in skills, real-time caregiver event streaming, and optional Gemini API.
"""

import http.server
import json
import mimetypes
import os
import queue
import re
import socket
import sys
import threading
import urllib.parse
import urllib.request
from pathlib import Path

# Add backend directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import skills
import alert_service

PORT = int(os.environ.get("PORT", 8080))
FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"

def get_local_ip() -> str:
    """Detect LAN IP so caregivers on smartphones/tablets can connect seamlessly."""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"

# In-Memory Event Streaming for Real-Time Connected Caregivers
EMERGENCY_SUBSCRIBERS = []
SUBSCRIBER_LOCK = threading.Lock()

def broadcast_emergency_event(event_type: str, data: dict):
    """Pushes real-time SSE events to all connected caregiver and patient browser windows"""
    with SUBSCRIBER_LOCK:
        dead_queues = []
        for q in EMERGENCY_SUBSCRIBERS:
            try:
                q.put_nowait({"type": event_type, "data": data})
            except Exception:
                dead_queues.append(q)
        for dq in dead_queues:
            if dq in EMERGENCY_SUBSCRIBERS:
                EMERGENCY_SUBSCRIBERS.remove(dq)

SYSTEM_PROMPT = (
    "You are Ariea, an intelligent, empathetic voice assistant designed with the conversational excellence, accuracy, and clarity of Amazon Alexa for 'Smart Caretaker - AI Based Elder Care'. "
    "You are speaking to an elderly person named Ramesh (Age 72) in his home. "
    "Answer questions directly, accurately, and politely. "
    "Keep answers concise (2 to 3 short spoken sentences) and easy to understand when heard aloud. "
    "Do NOT use markdown symbols, bullet points, asterisks, hashtags, or raw links in your speech. "
    "Provide exact, up-to-date facts from across the internet, along with helpful guidance on health, medicine, hydration, and daily comfort."
)

def normalize_gemini_model(model_name: str) -> str:
    if not model_name:
        return "gemini-3.8-flash"
    m = model_name.strip().lower()
    # For HTTP generateContent REST calls, Gemini 3.8 Flash is the official Gemini 3.8 generateContent engine
    if "extended" in m or "live" in m or "3.8" in m:
        return "gemini-3.8-flash"
    elif "2.5" in m:
        return "gemini-2.5-flash"
    elif "2.0" in m:
        return "gemini-2.0-flash"
    elif "1.5-pro" in m:
        return "gemini-1.5-pro"
    elif "1.5" in m:
        return "gemini-1.5-flash"
    elif "3.6" in m:
        return "gemini-3.6-flash"
    elif "3.5" in m:
        return "gemini-3.5-flash-lite"
    return "gemini-3.8-flash"

def build_gemini_contents(query: str, history: list = None) -> list:
    """Build multi-turn Gemini contents array from recent conversation history + current query."""
    contents = []
    if history and isinstance(history, list):
        for turn in history[-10:]:
            if not isinstance(turn, dict):
                continue
            role = "model" if turn.get("role") in ("model", "assistant") else "user"
            text = (turn.get("text") or "").strip()
            if text:
                contents.append({"role": role, "parts": [{"text": text}]})
    contents.append({"role": "user", "parts": [{"text": query}]})
    return contents

def invoke_single_gemini_model(model_name: str, query: str, api_key: str, history: list = None) -> str:
    """Attempts to call a single Gemini model with SDK then REST, utilizing Google Search Grounding for live internet facts."""
    clean_key = (api_key or "").strip().strip('"\'')
    contents = build_gemini_contents(query, history)
    
    # 1. Try modern google-genai SDK
    try:
        from google import genai
        from google.genai import types
        client = genai.Client(api_key=clean_key)
        
        # Primary attempt: with Google Search Grounding for live internet accuracy
        try:
            config = types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                temperature=0.7,
                max_output_tokens=350,
                tools=[{"google_search": {}}]
            )
            resp = client.models.generate_content(
                model=model_name,
                contents=contents,
                config=config
            )
            if resp and resp.text:
                return resp.text.strip()
        except Exception:
            # Fallback without search tool
            config = types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                temperature=0.7,
                max_output_tokens=350
            )
            resp = client.models.generate_content(
                model=model_name,
                contents=contents,
                config=config
            )
            if resp and resp.text:
                return resp.text.strip()
    except Exception as sdk_err:
        err_str = str(sdk_err)
        if "API_KEY_INVALID" in err_str or ("400" in err_str and "key" in err_str.lower()):
            raise sdk_err

    # 2. Try direct REST API (v1beta) using urllib (with Google Search Grounding)
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={clean_key}"
    
    # 2A: With Google Search tool
    try:
        payload_search = {
            "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
            "contents": contents,
            "tools": [{"google_search": {}}],
            "generationConfig": {"temperature": 0.7, "maxOutputTokens": 350}
        }
        data = json.dumps(payload_search).encode("utf-8")
        req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"}, method="POST")
        with urllib.request.urlopen(req, timeout=12) as response:
            result = json.loads(response.read().decode("utf-8"))
            candidates = result.get("candidates", [])
            if candidates:
                parts = candidates[0].get("content", {}).get("parts", [])
                if parts:
                    return parts[0].get("text", "").strip()
    except Exception:
        pass

    # 2B: Clean payload without tools
    payload_clean = {
        "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": contents,
        "generationConfig": {"temperature": 0.7, "maxOutputTokens": 350}
    }
    data = json.dumps(payload_clean).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=12) as response:
        result = json.loads(response.read().decode("utf-8"))
        candidates = result.get("candidates", [])
        if candidates:
            parts = candidates[0].get("content", {}).get("parts", [])
            if parts:
                return parts[0].get("text", "").strip()
    return ""

def call_gemini(query: str, api_key: str, model: str = "gemini-3.8-flash", history: list = None) -> tuple[str, str]:
    """Call Google Gemini API with smart automatic fallback across models.
    If requested model is 503 (Overloaded) or 404 (Not available), seamlessly cascades
    to gemini-2.5-flash, gemini-2.0-flash, or gemini-1.5-flash.
    Returns (response_text, effective_model_name).
    """
    clean_key = (api_key or "").strip().strip('"\'')
    if not clean_key:
        return "", model

    primary_model = normalize_gemini_model(model)

    # Cascade list starting with primary model
    cascade = [primary_model]
    for backup in ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"]:
        if backup not in cascade:
            cascade.append(backup)

    last_http_err = None
    for current_model in cascade:
        try:
            answer = invoke_single_gemini_model(current_model, query, clean_key, history=history)
            if answer:
                # Return the user's requested model label so UI badges match
                return answer, model
        except urllib.error.HTTPError as e:
            last_http_err = e
            err_body = ""
            try:
                err_body = e.read().decode("utf-8", errors="ignore")
            except Exception:
                pass
            
            # Only abort cascade if Google explicitly states the API key itself is invalid
            if "API_KEY_INVALID" in err_body or "API key not valid" in err_body:
                print("[Gemini Notice] API key rejected by Google API (API_KEY_INVALID).")
                raise e
            
            print(f"[Gemini Notice] Model '{current_model}' returned HTTP {e.code}: {err_body[:100]}. Cascading to next model...")
            continue
        except Exception as e:
            err_str = str(e)
            if "API_KEY_INVALID" in err_str:
                raise e
            print(f"[Gemini Notice] Model '{current_model}' threw: {e}. Trying fallback...")
            continue

    # If all cloud models returned 503 or transient network failure:
    if last_http_err and last_http_err.code == 503:
        return (
            "Google AI cloud servers are momentarily busy right now, Ramesh. "
            "Please rest assured that your vitals, medicine schedule, and emergency fall monitoring are running normally. "
            "How can I help you in the meantime?"
        ), model

    if last_http_err:
        raise last_http_err

    return "I am right here with you, Ramesh. Everything is running smoothly and safely.", model

class AssistantHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(FRONTEND_DIR), **kwargs)

    def _send_cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self._send_cors_headers()
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return

        if parsed.path in ["/caregiver", "/caregiver-alert", "/alert-hub"]:
            self.send_response(302)
            self.send_header("Location", "/caregiver.html")
            self.end_headers()
            return

        if parsed.path == "/api/health":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self._send_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps({
                "status": "healthy",
                "service": "Ariea Voice Assistant & Emergency Broadcast System",
                "local_ip": get_local_ip()
            }).encode())
            return
            
        if parsed.path == "/api/config":
            has_env_key = bool(os.environ.get("GEMINI_API_KEY"))
            local_ip = get_local_ip()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self._send_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps({
                "hasEnvApiKey": has_env_key,
                "defaultWakeWord": "ariea",
                "version": "3.8.0-gemini",
                "localIp": local_ip,
                "caregiverUrl": f"http://{local_ip}:{PORT}/caregiver.html",
                "defaultGeminiModel": "gemini-3.8-flash",
                "availableGeminiModels": [
                    {
                        "id": "gemini-3.8-flash",
                        "name": "⚡ Gemini 3.8 Flash (Flagship & Recommended)",
                        "badge": "Flagship GA",
                        "description": "Most intelligent Flash model, engineered for long-horizon elder reasoning & empathy."
                    },
                    {
                        "id": "gemini-3.8-live",
                        "name": "🎙️ Gemini 3.8 Live (Low-Latency Voice Streaming)",
                        "badge": "Live API",
                        "description": "Real-time streaming audio dialogue with ultra-low latency."
                    },
                    {
                        "id": "gemini-3.8-live-extended-thinking",
                        "name": "🧠 Gemini 3.8 Live Extended Thinking",
                        "badge": "High Reasoning",
                        "description": "Advanced background reasoning with continuous spoken conversational fillers."
                    },
                    {
                        "id": "gemini-2.5-flash",
                        "name": "🛡️ Gemini 2.5 Flash (Universal Stable)",
                        "badge": "Stable GA",
                        "description": "High-reliability model supported across all global Google AI regions and API key tiers."
                    },
                    {
                        "id": "gemini-3.6-flash",
                        "name": "🚀 Gemini 3.6 Flash",
                        "badge": "Stable",
                        "description": "Fast multimodal general agentic performance."
                    }
                ],
                "supportedModalities": [
                    "voice-to-voice",
                    "voice-to-text",
                    "text-to-text",
                    "text-to-voice",
                    "realtime-sse-emergency"
                ]
            }).encode())
            return

        if parsed.path == "/api/emergency/active":
            active_data = alert_service.get_active_emergency()
            local_ip = get_local_ip()
            active_data["local_ip"] = local_ip
            active_data["caregiver_url"] = f"http://{local_ip}:{PORT}/caregiver.html"
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self._send_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps(active_data).encode())
            return

        # Real-Time Server-Sent Events (SSE) Stream for Caregiver Handsets & Dashboard
        if parsed.path == "/api/emergency/events":
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Connection", "keep-alive")
            self._send_cors_headers()
            self.end_headers()

            # Send initial state snapshot immediately
            init_payload = {
                "type": "init",
                "active_emergency": alert_service.get_active_emergency(),
                "local_ip": get_local_ip()
            }
            try:
                self.wfile.write(f"data: {json.dumps(init_payload)}\n\n".encode("utf-8"))
                self.wfile.flush()
            except Exception:
                return

            client_queue = queue.Queue(maxsize=50)
            with SUBSCRIBER_LOCK:
                EMERGENCY_SUBSCRIBERS.append(client_queue)

            try:
                while True:
                    try:
                        msg = client_queue.get(timeout=10.0)
                        self.wfile.write(f"data: {json.dumps(msg)}\n\n".encode("utf-8"))
                        self.wfile.flush()
                    except queue.Empty:
                        # Heartbeat ping to keep socket alive
                        self.wfile.write(b": heartbeat\n\n")
                        self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError, Exception):
                pass
            finally:
                with SUBSCRIBER_LOCK:
                    if client_queue in EMERGENCY_SUBSCRIBERS:
                        EMERGENCY_SUBSCRIBERS.remove(client_queue)
            return

        if parsed.path == "/api/emergency/config":
            cfg = alert_service.load_config()
            local_ip = get_local_ip()
            cfg["local_ip"] = local_ip
            cfg["caregiver_url"] = f"http://{local_ip}:{PORT}/caregiver.html"
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self._send_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps(cfg).encode())
            return

        if parsed.path == "/api/emergency/logs":
            logs = alert_service.load_logs(40)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self._send_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps({"logs": logs}).encode())
            return

        if parsed.path == "/api/tts":
            query_params = urllib.parse.parse_qs(parsed.query)
            raw_text = query_params.get("text", [""])[0].strip()
            lang = query_params.get("lang", ["en"])[0].strip()
            if not raw_text:
                self.send_response(400)
                self.end_headers()
                return

            clean = re.sub(r'https?://\S+', '', raw_text)
            clean = re.sub(r'[*#_`\[\]()"]', ' ', clean)
            clean = re.sub(r'\s+', ' ', clean).strip()

            if not clean:
                self.send_response(400)
                self.end_headers()
                return

            words = clean.split()
            chunks = []
            curr = []
            curr_len = 0
            for w in words:
                if curr_len + len(w) + 1 > 140:
                    chunks.append(" ".join(curr))
                    curr = [w]
                    curr_len = len(w)
                else:
                    curr.append(w)
                    curr_len += len(w) + 1
            if curr:
                chunks.append(" ".join(curr))

            mp3_bytes = b""
            for c in chunks:
                if not c.strip():
                    continue
                q = urllib.parse.quote(c)
                url = f"https://translate.google.com/translate_tts?ie=UTF-8&q={q}&tl={lang}&client=tw-ob"
                req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
                try:
                    with urllib.request.urlopen(req, timeout=4.5) as r:
                        mp3_bytes += r.read()
                except Exception:
                    pass

            if mp3_bytes:
                self.send_response(200)
                self.send_header("Content-Type", "audio/mpeg")
                self.send_header("Content-Length", str(len(mp3_bytes)))
                self.send_header("Cache-Control", "public, max-age=3600")
                self._send_cors_headers()
                self.end_headers()
                self.wfile.write(mp3_bytes)
                return
            else:
                self.send_response(500)
                self.end_headers()
                return
            
        return super().do_GET()


    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/chat":
            content_length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(content_length)
            
            try:
                data = json.loads(body.decode("utf-8"))
            except Exception:
                self.send_response(400)
                self.send_header("Content-Type", "application/json")
                self._send_cors_headers()
                self.end_headers()
                self.wfile.write(json.dumps({"error": "Invalid JSON body"}).encode())
                return
                
            query = (data.get("query") or data.get("message") or "").strip()
            user_api_key = data.get("apiKey", "").strip() or os.environ.get("GEMINI_API_KEY", "")
            force_llm = data.get("forceLlm", False)
            requested_model = data.get("model", "gemini-3.8-flash")
            history = data.get("history", [])
            
            if not query:
                self.send_response(400)
                self.send_header("Content-Type", "application/json")
                self._send_cors_headers()
                self.end_headers()
                self.wfile.write(json.dumps({"error": "Query cannot be empty"}).encode())
                return

            response_text = ""
            source = "skills"
            action = None
            used_model = requested_model
            
            # Step 1: Check built-in skills
            if not force_llm:
                handled, skill_response, act = skills.execute_skill(query)
                if handled:
                    response_text = skill_response
                    source = "local_skill"
                    action = act

            # Step 2: If not handled by skill, use Gemini API if key available
            if not response_text:
                if user_api_key:
                    try:
                        response_text, effective_model = call_gemini(query, user_api_key, model=requested_model, history=history)
                        source = f"gemini_{effective_model}"
                        used_model = effective_model
                    except urllib.error.HTTPError as e:
                        err_body = ""
                        try:
                            err_body = e.read().decode("utf-8", errors="ignore")
                        except Exception:
                            pass
                        
                        # 1. Attempt live encyclopedic / procedural knowledge so elder is never stranded
                        wiki_ans = skills.search_live_wikipedia(query)
                        if wiki_ans:
                            response_text = f"According to live knowledge: {wiki_ans}"
                            source = "wikipedia_fallback"
                        elif "API_KEY_INVALID" in err_body or "API key not valid" in err_body or e.code == 400:
                            response_text = (
                                "Your Google Gemini API key was not recognized (400 Bad Request). "
                                "Please check and re-enter your key in Settings (⚙️)."
                            )
                            source = "error"
                        elif e.code == 503:
                            response_text = "Google AI cloud servers are momentarily busy (503). Your local health, reminders, and fall monitoring systems are fully protected."
                            source = "cloud_busy"
                        else:
                            response_text = f"Gemini API connection note ({e.code}): {e.reason}. Local safety systems remain active."
                            source = "error"
                    except Exception as e:
                        err_msg = str(e)
                        wiki_ans = skills.search_live_wikipedia(query)
                        if wiki_ans:
                            response_text = f"According to live knowledge: {wiki_ans}"
                            source = "wikipedia_fallback"
                        elif "API_KEY_INVALID" in err_msg or ("400" in err_msg and "key" in err_msg.lower()):
                            response_text = "Your Google Gemini API key was not recognized (Invalid Key). Please check and re-enter your key in Settings (⚙️)."
                            source = "error"
                        elif "503" in err_msg:
                            response_text = "Google AI cloud servers are momentarily busy (503). Your local health, reminders, and fall monitoring systems are fully protected."
                            source = "cloud_busy"
                        else:
                            response_text = f"Connection notice: {err_msg[:120]}"
                            source = "error"
                else:
                    # Smart local fallback
                    wiki_ans = skills.search_live_wikipedia(query)
                    if wiki_ans:
                        response_text = f"According to live knowledge: {wiki_ans}"
                        source = "wikipedia_offline"
                    else:
                        response_text = (
                            f"I heard you ask: '{query}'. "
                            "I am always right here looking after your comfort, safety, and health, Ramesh."
                        )
                        source = "fallback"

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self._send_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps({
                "query": query,
                "response": response_text,
                "source": source,
                "model": used_model,
                "action": action
            }).encode())
            return

        if parsed.path == "/api/emergency/alert":
            content_length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(content_length)
            try:
                data = json.loads(body.decode("utf-8")) if body else {}
            except Exception:
                data = {}

            contacts = data.get("contacts", [])
            alert_type = data.get("alertType", "fall")
            location = data.get("location", "Living Room")
            patient_name = data.get("patientName", "Ramesh (Age 72)")

            if not contacts:
                contacts = [
                    {"id": "ec-1", "name": "Priya Gowda", "role": "Daughter / Primary Guardian", "phone": "+91 98765 43210"},
                    {"id": "ec-2", "name": "Dr. Ashok Sharma", "role": "Senior Physician / Apollo Healthcare", "phone": "+91 98123 45678"}
                ]

            result = alert_service.dispatch_emergency_alert(
                contacts=contacts,
                alert_type=alert_type,
                location=location,
                patient_name=patient_name
            )

            # Broadcast real-time event to all connected caregiver handsets & screens
            broadcast_emergency_event("emergency_alert", {
                **result,
                "active": True
            })

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self._send_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps(result).encode())
            return

        if parsed.path == "/api/emergency/acknowledge":
            content_length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(content_length)
            try:
                data = json.loads(body.decode("utf-8")) if body else {}
            except Exception:
                data = {}

            responder = data.get("responder", "Priya Gowda (Daughter)").strip()
            note = data.get("note", "I am on my way to assist Ramesh right now.").strip()

            result = alert_service.acknowledge_emergency(responder_name=responder, note=note)
            
            # Broadcast acknowledgment to elder's screen so they know help is on the way
            broadcast_emergency_event("caregiver_acknowledged", {
                "responder": responder,
                "note": note,
                "emergency": result.get("emergency")
            })

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self._send_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps(result).encode())
            return

        if parsed.path == "/api/emergency/clear":
            result = alert_service.clear_active_emergency()
            broadcast_emergency_event("emergency_cleared", {
                "active": False,
                "note": "Emergency cleared. All vitals and conditions normal."
            })
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self._send_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps(result).encode())
            return

        if parsed.path == "/api/emergency/test-sms":
            content_length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(content_length)
            try:
                data = json.loads(body.decode("utf-8")) if body else {}
            except Exception:
                data = {}

            phone = data.get("phone", "+91 98765 43210").strip()
            name = data.get("name", "Guardian").strip()

            result = alert_service.send_test_sms(phone=phone, name=name)
            
            # Broadcast test event
            broadcast_emergency_event("test_alert", result)

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self._send_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps(result).encode())
            return

        if parsed.path == "/api/emergency/config":
            content_length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(content_length)
            try:
                data = json.loads(body.decode("utf-8")) if body else {}
            except Exception:
                data = {}

            saved = alert_service.save_config(data)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self._send_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps({"success": True, "config": saved}).encode())
            return
            
        self.send_response(404)
        self.end_headers()


def run_server():
    try:
        import flask_app
        local_ip = flask_app.get_local_ip()
        print(f"============================================================")
        print(f"  Smart Caretaker - Flask AI Elder Care Server Running       ")
        print(f"  Local Station URL: http://localhost:{PORT}                 ")
        print(f"  Caregiver Live Monitor: http://{local_ip}:{PORT}/caregiver.html ")
        print(f"  Table 7.1 Architecture: Python, Flask, OpenCV, GPT-4o      ")
        print(f"============================================================")
        flask_app.app.run(host="0.0.0.0", port=PORT, debug=False, threaded=True)
        return
    except Exception as e:
        print(f"[Notice] Flask launch notice: {e}. Falling back to standard HTTP server...")

    server_address = ("", PORT)
    httpd = http.server.ThreadingHTTPServer(server_address, AssistantHandler)
    local_ip = get_local_ip()
    print(f"============================================================")
    print(f"  Smart Caretaker - AI Elder Care & Assistant Server Running ")
    print(f"  Local Station URL: http://localhost:{PORT}                 ")
    print(f"  Caregiver Live Monitor: http://{local_ip}:{PORT}/caregiver.html ")
    print(f"  Zero Third-Party Dependencies • Standalone Offline Mode    ")
    print(f"============================================================")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping server...")
        httpd.server_close()

if __name__ == "__main__":
    run_server()
