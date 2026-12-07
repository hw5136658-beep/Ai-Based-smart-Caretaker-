"""
SQLite Database & Local Storage Layer
Part of Table 7.1 Implementation (Database / Storage: Local Storage / Database)
"""

import sqlite3
import os
import datetime
from pathlib import Path
from typing import Dict, Any, List, Optional

DB_PATH = Path(__file__).resolve().parent / "care_taker.db"

def get_connection():
    """Get SQLite database connection with row factory enabled."""
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Initialize SQLite tables according to Table 7.1 requirements."""
    with get_connection() as conn:
        cursor = conn.cursor()
        
        # 1. Activity & Posture Monitoring Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS activity_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                posture TEXT NOT NULL,
                in_bed INTEGER DEFAULT 0,
                confidence REAL DEFAULT 1.0,
                notes TEXT
            )
        """)
        
        # 2. Caregiver Emergency Alert Events Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS alert_events (
                id TEXT PRIMARY KEY,
                timestamp TEXT NOT NULL,
                patient TEXT NOT NULL,
                caregiver TEXT NOT NULL,
                status TEXT NOT NULL,
                response_time TEXT,
                trigger_type TEXT DEFAULT 'fall_sensor'
            )
        """)
        
        # 3. OpenCV Bed Region Configuration Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS bed_config (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                x REAL NOT NULL,
                y REAL NOT NULL,
                width REAL NOT NULL,
                height REAL NOT NULL,
                auto_detected INTEGER DEFAULT 1,
                label TEXT DEFAULT 'Bed Region (Safe Resting Zone)',
                updated_at TEXT NOT NULL
            )
        """)
        
        # 4. System Settings Table (Model, Wake Word, API Keys)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS system_settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
        """)
        
        # Seed default bed configuration if not present
        cursor.execute("SELECT id FROM bed_config WHERE id = 1")
        if not cursor.fetchone():
            now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            cursor.execute("""
                INSERT INTO bed_config (id, x, y, width, height, auto_detected, label, updated_at)
                VALUES (1, 0.15, 0.45, 0.70, 0.48, 0, 'Bed Region (Safe Resting Zone)', ?)
            """, (now,))
            
        conn.commit()

# --- Bed Region Configuration Operations ---

def get_bed_config() -> Dict[str, Any]:
    """Retrieve the current calibrated/detected bed bounding box."""
    init_db()
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT x, y, width, height, auto_detected, label, updated_at FROM bed_config WHERE id = 1")
        row = cursor.fetchone()
        if row:
            return {
                "x": row["x"],
                "y": row["y"],
                "width": row["width"],
                "height": row["height"],
                "auto_detected": bool(row["auto_detected"]),
                "label": row["label"],
                "updated_at": row["updated_at"]
            }
        return {
            "x": 0.15,
            "y": 0.45,
            "width": 0.70,
            "height": 0.48,
            "auto_detected": False,
            "label": "Bed Region (Safe Resting Zone)"
        }

def save_bed_config(config: Dict[str, Any]) -> bool:
    """Save or update calibrated/detected bed bounding box."""
    init_db()
    now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO bed_config (id, x, y, width, height, auto_detected, label, updated_at)
            VALUES (1, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                x = excluded.x,
                y = excluded.y,
                width = excluded.width,
                height = excluded.height,
                auto_detected = excluded.auto_detected,
                label = excluded.label,
                updated_at = excluded.updated_at
        """, (
            float(config.get("x", 0.15)),
            float(config.get("y", 0.45)),
            float(config.get("width", 0.70)),
            float(config.get("height", 0.48)),
            1 if config.get("auto_detected", True) else 0,
            config.get("label", "Bed Region (Safe Resting Zone)"),
            now
        ))
        conn.commit()
        return True

# --- Activity Logging Operations ---

def log_activity(posture: str, in_bed: bool = False, confidence: float = 1.0, notes: str = ""):
    """Log an activity/posture event (Standing, Sitting, Sleeping/Resting, Fall)."""
    init_db()
    now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO activity_logs (timestamp, posture, in_bed, confidence, notes)
            VALUES (?, ?, ?, ?, ?)
        """, (now, posture, 1 if in_bed else 0, confidence, notes))
        conn.commit()

def get_recent_activities(limit: int = 30) -> List[Dict[str, Any]]:
    """Retrieve recent posture and activity telemetry."""
    init_db()
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT id, timestamp, posture, in_bed, confidence, notes
            FROM activity_logs
            ORDER BY id DESC
            LIMIT ?
        """, (limit,))
        return [dict(row) for row in cursor.fetchall()]

# --- Emergency Alert Logging Operations ---

def log_alert_event(alert_id: str, timestamp: str, patient: str, caregiver: str, status: str, response_time: str = "", trigger_type: str = "fall_sensor"):
    """Persist emergency alert event to database."""
    init_db()
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO alert_events (id, timestamp, patient, caregiver, status, response_time, trigger_type)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                status = excluded.status,
                response_time = excluded.response_time
        """, (alert_id, timestamp, patient, caregiver, status, response_time, trigger_type))
        conn.commit()

def get_alert_events(limit: int = 40) -> List[Dict[str, Any]]:
    """Retrieve logged caregiver alert events."""
    init_db()
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT id, timestamp, patient, caregiver, status, response_time, trigger_type
            FROM alert_events
            ORDER BY rowid DESC
            LIMIT ?
        """, (limit,))
        return [dict(row) for row in cursor.fetchall()]

# Initialize database on module load
init_db()
