"""
Unit test for EchoSphere Voice Assistant skills
"""

import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import skills

def test_skills():
    queries = [
        "what time is it",
        "what is the date today",
        "tell me a joke",
        "tell me an interesting fact",
        "calculate 45 * 12",
        "what is the square root of 144",
        "who are you",
        "hello there",
        "what's the weather in London",
        "play Kishore Kumar",
        "pause music",
        "resume music"
    ]

    print("--- Running EchoSphere Skill Tests ---")
    all_passed = True
    for q in queries:
        handled, response, action = skills.execute_skill(q)
        print(f"Query: '{q}'")
        print(f"Handled: {handled} | Response: '{response}' | Action: {action}")
        if not handled or not response:
            all_passed = False
            print(f"[FAIL] Expected '{q}' to be handled with non-empty response.")
        print("-" * 50)

    if all_passed:
        print("ALL TESTS PASSED SUCCESSFULLY! Skills are ready.")
    else:
        print("SOME TESTS FAILED.")

if __name__ == "__main__":
    test_skills()
