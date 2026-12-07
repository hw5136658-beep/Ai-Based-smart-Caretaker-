"""
End-to-end test for EchoSphere backend server
"""

import threading
import time
import urllib.request
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import server

def test_server_endpoints():
    # Start server in daemon thread
    t = threading.Thread(target=server.run_server, daemon=True)
    t.start()
    time.sleep(1)

    print("Checking /api/health ...")
    with urllib.request.urlopen("http://localhost:8080/api/health") as res:
        health_data = json.loads(res.read().decode())
        print("Health status:", health_data)
        assert health_data.get("status") == "healthy"

    print("Checking /api/config ...")
    with urllib.request.urlopen("http://localhost:8080/api/config") as res:
        cfg_data = json.loads(res.read().decode())
        print("Config data:", cfg_data)
        assert "supportedModalities" in cfg_data

    print("Checking /api/chat with 'what time is it' ...")
    req = urllib.request.Request(
        "http://localhost:8080/api/chat",
        data=json.dumps({"query": "what time is it"}).encode("utf-8"),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req) as res:
        chat_data = json.loads(res.read().decode())
        print("Chat response:", chat_data)
        assert "current time is" in chat_data.get("response", "")

    print("Checking /api/chat with 'tell me a joke' ...")
    req = urllib.request.Request(
        "http://localhost:8080/api/chat",
        data=json.dumps({"query": "tell me a joke"}).encode("utf-8"),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req) as res:
        chat_data = json.loads(res.read().decode())
        print("Joke response:", chat_data)
        assert len(chat_data.get("response", "")) > 5

    print("\nALL SERVER ENDPOINTS VERIFIED SUCCESSFULLY!")

if __name__ == "__main__":
    test_server_endpoints()
