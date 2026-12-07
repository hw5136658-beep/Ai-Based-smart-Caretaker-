# Smart Caretaker - AI Based Elder Care & Voice Assistant

An intelligent, multi-modal Elder Care and Voice Assistant application implementing the comprehensive architecture specified in **Table 7.1: Tools and technologies used in the implementation**.

---

## 📋 Table 7.1 Implementation Matrix

| Category | Tools / Technologies | Implementation Details |
|---|---|---|
| **Programming Language** | Python | Python 3.12+ backend |
| **Development Environment** | Visual Studio Code | VS Code workspace configuration (`.vscode`) |
| **Backend** | Flask | Flask RESTful server (`backend/flask_app.py`) with CORS |
| **Backend Programming** | Python, Flask | Modular blueprints, SSE streams, JSON endpoints |
| **Computer Vision** | OpenCV, MediaPipe | OpenCV (`cv2`) contour processing, MediaPipe Pose 33-landmarks |
| **Artificial Intelligence** | GPT-4o | OpenAI GPT-4o conversational companion for elder care |
| **AI / LLM API** | OpenAI API | Direct Chat Completions API (`gpt-4o`, `gpt-4o-mini`) + Gemini fallback |
| **Speech APIs** | Speech-to-Text API, Text-to-Speech API | Web Speech STT, SpeechRecognition, Google TTS audio streaming |
| **Frontend** | HTML, CSS, JavaScript | Interactive, responsive Station Dashboard and Caregiver Hub |
| **Web Application** | Flask-based Web Application | Served via Flask static and dynamic API routes |
| **Database / Storage** | Local Storage / Database | SQLite (`care_taker.db`), local JSON logs, browser localStorage |
| **Camera Input** | Webcam / Camera | Live MediaDevices browser webcam feed with OpenCV frame processing |
| **AI Interaction** | Conversational AI | Multi-turn contextual dialogue with voice, emergency intercept, and skills |
| **Monitoring** | Real-time Activity and Posture Monitoring | Real-time tracking of Standing, Sitting, Walking, Resting, and Falling |
| **Fall Detection** | MediaPipe Pose, OpenCV | Hybrid landmark velocity, torso angle, and floor immobility verification |
| **Bed Detection** | OpenCV-based Automatic Bed Detection | Automatic edge/contour detection of bed boundaries (`backend/bed_detector.py`) |
| **Sleeping / Resting Detection** | Pose Analysis, Bed Region Detection | Distinguishes safe in-bed sleeping/resting from floor falls |
| **Alert System** | Caregiver Alerts and Notifications | Multi-stage safety checks, audible siren, SMS (Fast2SMS/Twilio), SSE live stream |
| **API Integration** | OpenAI API, Speech Processing APIs | OpenAI GPT-4o, Speech APIs, Wikipedia knowledge REST |
| **Data Format** | JSON | Standardized JSON payload across all REST and SSE endpoints |
| **Web Browser** | Google Chrome | Optimized for Google Chrome & Chromium browsers |

---

## 🚀 Quick Start

1. Start the Flask server:
   ```bash
   python scratch/voice-assistant/backend/flask_app.py
   ```
   Or double-click `start.bat`.

2. Open in Google Chrome:
   - **Elder Station**: [http://localhost:8080/](http://localhost:8080/)
   - **Caregiver Portal**: [http://localhost:8080/caregiver.html](http://localhost:8080/caregiver.html)
