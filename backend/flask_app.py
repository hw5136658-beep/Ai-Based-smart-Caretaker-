"""
Flask-Based Web Application for Smart Caretaker AI
Fully complies with Table 7.1 Architecture:
- Backend: Flask, Python
- AI: OpenAI GPT-4o & Gemini Multi-Model Support
- Computer Vision: OpenCV, MediaPipe
- Bed Detection: OpenCV-based Automatic Bed Detection
- Sleeping / Resting Detection: Pose Analysis & Bed Region Detection
- Database / Storage: SQLite (care_taker.db) & Local Storage
- Speech APIs: Web Speech STT, Google TTS
- Alert System: Multi-stage Caregiver Alerts (SSE, Sound, SMS)
"""

import os
import sys
import json
import time
import queue
import re
import socket
import threading
import datetime
import urllib.parse
import urllib.request
from pathlib import Path

# Add backend directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from flask import Flask, request, jsonify, Response, send_from_directory
from flask_cors import CORS

import skills
import alert_service
import bed_detector
import database
import ai_engine

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR.parent / "frontend"
PORT = int(os.environ.get("PORT", 8080))

app = Flask(__name__, static_folder=str(FRONTEND_DIR), static_url_path="")
CORS(app)

# Real-Time In-Memory SSE Event Streaming for Caregivers
EMERGENCY_SUBSCRIBERS = []
SUBSCRIBER_LOCK = threading.Lock()

def broadcast_emergency_event(event_type: str, data: dict):
    """Pushes real-time SSE events to all connected caregiver and patient browser windows."""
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

def get_local_ip() -> str:
    """Detect LAN IP for multi-device caregiver access."""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"

# ============================================================================
# 1. STATIC ROUTES (FRONTEND SERVING)
# ============================================================================

@app.route("/")
def index():
    """Serves Elder Care Station Dashboard."""
    return send_from_directory(app.static_folder, "index.html")

@app.route("/healthz", methods=["GET", "HEAD"])
def healthz():
    """Lightweight 24/7 health check and keep-alive endpoint."""
    return jsonify({"status": "ok", "service": "smart-caretaker-ai"}), 200

@app.route("/<path:path>")
def static_files(path):
    """Serves frontend static assets (CSS, JS, Images, caregiver.html)."""
    return send_from_directory(app.static_folder, path)

# ============================================================================
# 2. CONVERSATIONAL AI & SKILLS API (GPT-4o & GEMINI)
# ============================================================================

@app.route("/api/chat", methods=["POST"])
def api_chat():
    """
    Conversational AI Chat API supporting OpenAI GPT-4o and Gemini.
    Features local elder skills, procedural recipe intelligence, and multi-turn context.
    """
    data = request.get_json(silent=True) or {}
    query = (data.get("query") or data.get("message") or "").strip()
    api_key = (data.get("apiKey") or "").strip()
    openai_key = (data.get("openaiKey") or "").strip() or os.environ.get("OPENAI_API_KEY", "")
    gemini_key = (data.get("geminiKey") or "").strip() or os.environ.get("GEMINI_API_KEY", "")
    force_llm = data.get("forceLlm", False)
    requested_model = (data.get("model") or "gpt-4o").strip()
    history = data.get("history", [])

    if not query:
        return jsonify({"error": "Query cannot be empty"}), 400

    response_text = ""
    source = "skills"
    action = None
    used_model = requested_model

    # Step 1: Check built-in elder care skills (vitals, recipes, music, emergency)
    if not force_llm:
        handled, skill_response, act = skills.execute_skill(query)
        if handled:
            response_text = skill_response
            source = "local_skill"
            action = act

    # Step 2: Route to Conversational AI (GPT-4o or Gemini)
    if not response_text:
        # Determine effective API keys
        effective_openai_key = openai_key or (api_key if api_key.startswith("sk-") else "")
        effective_gemini_key = gemini_key or (api_key if not api_key.startswith("sk-") else "")

        reply, eff_model, src = ai_engine.call_conversational_ai(
            query=query,
            model=requested_model,
            api_key=effective_openai_key,
            gemini_key=effective_gemini_key,
            history=history
        )
        if reply:
            response_text = reply
            used_model = eff_model
            source = src

    # Step 3: Resilient offline encyclopedic knowledge fallback
    if not response_text:
        wiki_ans = skills.search_live_wikipedia(query)
        if wiki_ans:
            response_text = f"According to live knowledge: {wiki_ans}"
            source = "wikipedia_offline"
        else:
            response_text = "I am right here with you, Ramesh. Your vitals, reminders, and safety monitoring are active. How can I help you right now?"
            source = "offline_companion"

    # Emergency check in response
    if any(w in query.lower() for w in ["emergency", "i fell", "fell down", "help me", "sos"]):
        action = {"type": "emergency"}

    return jsonify({
        "query": query,
        "response": response_text,
        "source": source,
        "model": used_model,
        "action": action
    })

# ============================================================================
# 3. OPENCV AUTOMATIC BED DETECTION & RESTING VS FALL POSTURE API
# ============================================================================

@app.route("/api/vision/bed_detect", methods=["POST"])
def api_bed_detect():
    """
    OpenCV-based Automatic Bed Detection endpoint.
    Accepts webcam frame (base64 image), detects bed surface boundaries,
    and persists the coordinates to SQLite.
    """
    data = request.get_json(silent=True) or {}
    image_b64 = data.get("image", "")

    if not image_b64:
        # Return currently saved or default bed region
        config = database.get_bed_config()
        return jsonify({"success": True, "bed_region": config})

    img = bed_detector.decode_base64_image(image_b64)
    if img is None:
        config = database.get_bed_config()
        return jsonify({"success": False, "error": "Could not decode frame", "bed_region": config})

    detected = bed_detector.detect_bed_region(img)
    database.save_bed_config(detected)

    return jsonify({
        "success": True,
        "bed_region": detected,
        "message": "Bed region automatically detected with OpenCV and saved."
    })

@app.route("/api/vision/bed_config", methods=["GET", "POST"])
def api_bed_config():
    """Retrieve or update calibrated bed region configuration."""
    if request.method == "POST":
        data = request.get_json(silent=True) or {}
        database.save_bed_config(data)
        return jsonify({"success": True, "bed_region": database.get_bed_config()})
    else:
        return jsonify({"success": True, "bed_region": database.get_bed_config()})

@app.route("/api/vision/classify_posture", methods=["POST"])
def api_classify_posture():
    """
    Classifies posture and distinguishes Sleeping/Resting on bed from a Fall on the floor.
    """
    data = request.get_json(silent=True) or {}
    head_point = data.get("head", {"x": 0.5, "y": 0.5})
    hip_point = data.get("hip", {"x": 0.5, "y": 0.5})
    bed_region = data.get("bed_region") or database.get_bed_config()
    posture_raw = data.get("posture_raw", "unknown")

    result = bed_detector.classify_lying_posture(head_point, hip_point, bed_region)
    
    # Log to SQLite
    database.log_activity(
        posture=result["posture"],
        in_bed=result["in_bed"],
        confidence=float(data.get("confidence", 0.95)),
        notes=result["message"]
    )

    # Broadcast event if it's a fall
    if result["is_emergency"]:
        broadcast_emergency_event("FALL_DETECTED", {
            "posture": result["posture"],
            "timestamp": datetime.datetime.now().strftime("%d-%b-%Y %I:%M:%S %p"),
            "patient": "Ramesh (Age 72)",
            "message": result["message"]
        })

    return jsonify(result)

@app.route("/api/vision/activity_logs", methods=["GET"])
def api_activity_logs():
    """Returns recent posture & activity logs from SQLite."""
    limit = int(request.args.get("limit", 30))
    logs = database.get_recent_activities(limit)
    return jsonify({"activities": logs})

# ============================================================================
# 4. EMERGENCY ALERTS & CAREGIVER SSE STREAM
# ============================================================================

@app.route("/api/emergency/alert", methods=["POST"])
def api_emergency_alert():
    """Receives and dispatches urgent emergency fall alerts."""
    data = request.get_json(silent=True) or {}
    trigger = data.get("trigger", "voice")
    note = data.get("note", "")

    alert_record = alert_service.trigger_emergency_alert(trigger, note)
    alert_id = alert_record.get("id", f"alert-{int(time.time())}")
    
    # Save to SQLite database
    database.log_alert_event(
        alert_id=alert_id,
        timestamp=alert_record.get("timestamp", ""),
        patient=alert_record.get("patient", "Ramesh"),
        caregiver=alert_record.get("caregiver", "Priya Gowda"),
        status=alert_record.get("status", "DISPATCHED"),
        response_time=alert_record.get("response_time", "< 15s"),
        trigger_type=trigger
    )

    broadcast_emergency_event("EMERGENCY_DISPATCH", alert_record)

    return jsonify({"success": True, "alert": alert_record})

@app.route("/api/emergency/logs", methods=["GET"])
def api_emergency_logs():
    """Loads alert history logs from SQLite database."""
    logs = database.get_alert_events(40)
    if not logs:
        logs = alert_service.load_logs(40)
    return jsonify({"logs": logs})

@app.route("/api/emergency/config", methods=["GET", "POST"])
def api_emergency_config():
    """Caregiver SMS and contact notification configuration."""
    if request.method == "POST":
        data = request.get_json(silent=True) or {}
        alert_service.save_config(data)
        return jsonify({"success": True, "config": alert_service.load_config()})
    else:
        return jsonify(alert_service.load_config())

@app.route("/api/emergency/events", methods=["GET"])
def api_emergency_events():
    """Real-time Server-Sent Events (SSE) stream for connected Caregiver Dashboards."""
    def event_stream():
        client_queue = queue.Queue(maxsize=50)
        with SUBSCRIBER_LOCK:
            EMERGENCY_SUBSCRIBERS.append(client_queue)
        
        try:
            # Send initial ping
            yield f"data: {json.dumps({'type': 'CONNECTED', 'time': time.time()})}\n\n"
            while True:
                try:
                    event = client_queue.get(timeout=25)
                    yield f"data: {json.dumps(event)}\n\n"
                except queue.Empty:
                    # Keep-alive heartbeat
                    yield f": heartbeat\n\n"
        finally:
            with SUBSCRIBER_LOCK:
                if client_queue in EMERGENCY_SUBSCRIBERS:
                    EMERGENCY_SUBSCRIBERS.remove(client_queue)

    return Response(event_stream(), mimetype="text/event-stream")

# ============================================================================
# 5. TEXT-TO-SPEECH API (SPEECH SYNTHESIS STREAM)
# ============================================================================

@app.route("/api/tts", methods=["GET"])
def api_tts():
    """Text-to-Speech MP3 audio streaming endpoint."""
    raw_text = request.args.get("text", "").strip()
    lang = request.args.get("lang", "en").strip()

    if not raw_text:
        return Response("Missing text parameter", status=400)

    clean = re.sub(r'https?://\S+', '', raw_text)
    clean = re.sub(r'[*#_`\[\]()"]', ' ', clean)
    clean = re.sub(r'\s+', ' ', clean).strip()

    if not clean:
        return Response("Empty text", status=400)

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
        return Response(mp3_bytes, mimetype="audio/mpeg", headers={"Cache-Control": "public, max-age=3600"})
    else:
        return Response("TTS Generation Failed", status=500)

if __name__ == "__main__":
    local_ip = get_local_ip()
    print("=" * 64)
    print("  Smart Caretaker - Flask AI Elder Care Server Running")
    print(f"  Local Station URL: http://localhost:{PORT}")
    print(f"  Caregiver Live Monitor: http://{local_ip}:{PORT}/caregiver.html")
    print("  Table 7.1 Architecture: Python, Flask, OpenCV, GPT-4o, MediaPipe")
    print("=" * 64)
    app.run(host="0.0.0.0", port=PORT, debug=False, threaded=True)
