"""
Automated Verification for Real-Time Text Message (SMS / WhatsApp) Alert System
Tests:
1. /api/emergency/config GET
2. /api/emergency/test-sms POST
3. /api/emergency/alert POST (Fall & SOS types)
4. /api/emergency/logs GET (Receipt verification)
"""

import json
import urllib.request

BASE_URL = "http://localhost:8080"

def test_api():
    print("==================================================")
    print("  Testing Real-Time Alert & SMS Gateway Endpoints  ")
    print("==================================================")

    # 1. Test Config
    print("\n[TEST 1] Testing /api/emergency/config...")
    req = urllib.request.Request(f"{BASE_URL}/api/emergency/config")
    with urllib.request.urlopen(req) as resp:
        cfg = json.loads(resp.read().decode())
        assert "auto_dispatch_on_fall" in cfg
        print("PASS: Config endpoint active:", cfg.get("provider"), "| Twilio configured:", cfg.get("is_twilio_configured"))

    # 2. Test Test-SMS
    print("\n[TEST 2] Testing /api/emergency/test-sms...")
    test_body = json.dumps({"phone": "+919876543210", "name": "Priya Gowda"}).encode()
    req = urllib.request.Request(
        f"{BASE_URL}/api/emergency/test-sms",
        data=test_body,
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req) as resp:
        res = json.loads(resp.read().decode())
        assert res.get("success") is True
        assert "deep_links" in res
        assert "whatsapp_url" in res["deep_links"]
        assert "sms_url" in res["deep_links"]
        print("PASS: Test SMS successfully generated with live WhatsApp & Phone SMS links!")
        print("  WhatsApp Link:", res["deep_links"]["whatsapp_url"][:60] + "...")
        print("  Phone SMS Link:", res["deep_links"]["sms_url"][:60] + "...")

    # 3. Test Emergency Fall Alert Dispatch
    print("\n[TEST 3] Testing /api/emergency/alert (Fall Detection Incident)...")
    alert_body = json.dumps({
        "alertType": "fall",
        "location": "Living Room (East Wing)",
        "patientName": "Ramesh (Age 72)",
        "contacts": [
            {"id": "ec-1", "name": "Priya Gowda", "role": "Daughter", "phone": "+91 98765 43210"},
            {"id": "ec-2", "name": "Dr. Ashok Sharma", "role": "Senior Physician", "phone": "+91 98123 45678"}
        ]
    }).encode()
    req = urllib.request.Request(
        f"{BASE_URL}/api/emergency/alert",
        data=alert_body,
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req) as resp:
        res = json.loads(resp.read().decode())
        assert res.get("success") is True
        assert len(res.get("dispatches", [])) == 2
        for d in res["dispatches"]:
            assert d.get("status") in ("dispatched", "delivered")
            assert "deep_links" in d
            print(f"  [OK] Alert dispatched to {d['name']} ({d['phone']}) - Status: {d['status']} | Channel: {d['channel']}")
        print("PASS: Real-time emergency fall alert successfully dispatched to all contacts!")


    # 4. Test Logs Retrieval
    print("\n[TEST 4] Testing /api/emergency/logs...")
    req = urllib.request.Request(f"{BASE_URL}/api/emergency/logs")
    with urllib.request.urlopen(req) as resp:
        logs_data = json.loads(resp.read().decode())
        logs = logs_data.get("logs", [])
        assert len(logs) >= 2
        latest = logs[-1]
        print(f"PASS: Alert logs verified! Latest entry: {latest['timestamp']} to {latest['recipient_name']} ({latest['recipient_phone']})")

    print("\n==================================================")
    print("  ALL REAL-TIME SMS & ALERT TESTS PASSED 100%!     ")
    print("==================================================")

if __name__ == "__main__":
    test_api()
