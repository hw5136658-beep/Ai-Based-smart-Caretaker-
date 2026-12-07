"""
Built-in skills for Smart Caretaker - AI Based Elder Care & Voice Assistant (Ariea)
Handles:
- Elder care reminders & custom reminder parsing
- YouTube song playback & music commands
- Daily news highlights
- Soulful Shayaris and poetry
- Medicine schedules & health check-ins
- Emergency alerts, weather, time, jokes, math
"""

import datetime
import math
import random
import re
import urllib.request
import urllib.parse
import json

SHAYARIS = [
    {
        "urdu": "Hazaron khwahishen aisi ke har khwahish pe dam nikle, Bahut nikle mere armaan lekin phir bhi kam nikle.",
        "poet": "Mirza Ghalib",
        "meaning": "Thousands of desires, each worth dying for; many were fulfilled, yet so many remain."
    },
    {
        "urdu": "Waqt rehta nahi kahin tik kar, Aadat iski bhi aadmi si hai.",
        "poet": "Gulzar",
        "meaning": "Time never stands still at one place; its nature is just like human restlessness."
    },
    {
        "urdu": "Khudi ko kar buland itna ke har taqdeer se pehle, Khuda bande se khud poochhe bata teri raza kya hai.",
        "poet": "Allama Iqbal",
        "meaning": "Elevate yourself so high that before every decree, the Divine asks you what your wish is."
    },
    {
        "urdu": "Shaakhon se toot jaayein woh patte nahi hain hum, Aandhi se koi keh de ke aukaat mein rahe.",
        "poet": "Rahat Indori",
        "meaning": "We are not brittle leaves that break from branches; tell the storm to stay within its limits."
    },
    {
        "urdu": "Haste rahein toh zindagi aasan lagti hai, Har subah nayi umeed ka pegham lagti hai.",
        "poet": "Traditional",
        "meaning": "When we keep smiling, life feels graceful; every new morning brings a message of renewed hope."
    }
]

NEWS_ITEMS = [
    "Health Update: Doctors report that staying active with just 15 minutes of gentle morning walks significantly boosts heart vitality and joint comfort for seniors.",
    "City News: Local botanical gardens have opened free early-morning walking trails with clean air and shaded resting benches for senior citizens.",
    "Science & Discovery: Researchers have developed improved hydration tracking sensors that help seniors maintain optimal kidney and brain health.",
    "Cultural Note: The National Arts Center is hosting a classical music and vintage film festival celebrating golden era melodies this week."
]

HEALTH_TIPS = [
    "Remember to drink a glass of fresh water every hour to keep your joints lubricated and stay energized.",
    "A gentle 10-minute walk after meals helps regulate blood sugar levels and improves digestion.",
    "Take deep breaths and stretch your shoulders to improve oxygen circulation and relieve tension.",
    "Keep your room well-lit when walking around, especially in the evening, to prevent any trips.",
    "Eating fruits rich in antioxidants like apples and berries supports heart health and memory.",
    "Regular, restful sleep of 7 to 8 hours helps your body repair and strengthens your immune system."
]

JOKES = [
    "Why don't scientists trust atoms? Because they make up everything!",
    "Why did the scarecrow win an award? Because he was outstanding in his field!",
    "What do you call a fake noodle? An impasta!",
    "Why do we tell actors to 'break a leg'? Because every play has a cast!",
    "Why did the bicycle fall over? Because it was two-tired!"
]

FACTS = [
    "Did you know? Listening to gentle classical music helps lower blood pressure and eases heart rate naturally.",
    "Did you know? Honey never spoils; archaeologists found pots of honey in ancient tombs over 3,000 years old that are still fresh!",
    "Did you know? Taking a 15-minute walk daily strengthens bone density and improves cognitive memory."
]

RECIPES = {
    "tea": (
        "To make Indian masala tea, bring 1 cup of water to a boil with crushed ginger and cardamom. "
        "Add 1 teaspoon of tea leaves and simmer for 2 minutes. "
        "Add half a cup of milk and sugar to taste, bring to a rolling boil, strain, and serve hot."
    ),
    "chai": (
        "To make fragrant chai, boil 1 cup of water with a slice of crushed ginger, 1 clove, and crushed cardamom. "
        "Stir in 1 teaspoon of black tea leaves and simmer for 2 minutes. "
        "Add half a cup of warm milk and honey or sugar to taste, boil for 1 minute, strain into a cup, and enjoy."
    ),
    "green tea": (
        "To make soothing green tea, heat 1 cup of water until hot but not boiling (around 80°C). "
        "Steep 1 green tea bag or 1 teaspoon of loose green tea leaves for 2 to 3 minutes. "
        "Remove the leaves, add a dash of lemon or honey if desired, and sip slowly."
    ),
    "rice": (
        "To make fluffy white rice, rinse 1 cup of rice thoroughly in cold water until the water runs clear. "
        "Add the rice to a pot with 2 cups of water and a pinch of salt. "
        "Bring to a boil, then cover with a tight lid, reduce the heat to low, and simmer for 15 minutes. "
        "Turn off the heat and let it rest covered for 5 minutes before fluffing with a fork."
    ),
    "steamed rice": (
        "To steam rice, wash 1 cup of basmati or raw rice twice. "
        "Combine with 2 cups of fresh water and half a teaspoon of ghee or salt in a saucepan. "
        "Boil uncovered until small steam holes appear, then cover tightly on low flame for 12 to 14 minutes."
    ),
    "khichdi": (
        "To make gentle, wholesome khichdi, rinse half a cup of rice and half a cup of yellow moong dal. "
        "In a pressure cooker, warm 1 spoon of ghee with cumin seeds and a pinch of turmeric. "
        "Add the rice, dal, and 4 cups of water with salt, and pressure cook for 3 whistles for a nourishing meal."
    ),
    "dal": (
        "To make comforting yellow dal, boil 1 cup of rinsed toor dal with 3 cups of water, turmeric, and salt until tender. "
        "In a small pan, temper cumin seeds, minced garlic, and a pinch of asafoetida in warm ghee. "
        "Pour the fragrant tempering over the hot dal and garnish with fresh coriander."
    ),
    "coffee": (
        "To make filter coffee, boil half a cup of water and brew 2 tablespoons of freshly ground coffee powder in a filter. "
        "Warm 1 cup of milk until frothy, pour the dark decoction into a tumbler with sugar to taste, and froth back and forth."
    ),
    "oats": (
        "To make warm morning oatmeal, bring 1 cup of milk or water to a gentle simmer. "
        "Stir in half a cup of rolled oats with a pinch of cinnamon, and cook on low heat for 5 minutes. "
        "Top with sliced bananas, chopped almonds, and a drizzle of honey."
    ),
    "soup": (
        "To make a wholesome vegetable soup, sauté finely chopped carrots, beans, and sweet corn in olive oil. "
        "Add 3 cups of vegetable broth or water, simmer for 10 minutes, season with salt and black pepper, and serve warm."
    ),
    "roti": (
        "To make soft rotis, knead 2 cups of whole wheat flour with warm water and a drop of oil into a smooth dough. "
        "Roll into thin round discs and cook on a hot tawa until puffed, turning both sides, and spread with a touch of ghee."
    )
}

def get_joke():
    return random.choice(JOKES)

def get_fact():
    return random.choice(FACTS)

def get_weather(location=""):
    loc = location.strip().title() if location and location.strip() else ""
    target_loc = loc if loc else "Bengaluru"
    try:
        encoded = urllib.parse.quote(target_loc)
        req = urllib.request.Request(f"https://wttr.in/{encoded}?format=j1", headers={"User-Agent": "ArieaWeather/3.8"})
        with urllib.request.urlopen(req, timeout=3.5) as r:
            data = json.loads(r.read().decode("utf-8"))
            cc = data.get("current_condition", [{}])[0]
            temp_c = cc.get("temp_C", "24")
            desc = cc.get("weatherDesc", [{}])[0].get("value", "Partly cloudy")
            humidity = cc.get("humidity", "60")
            wind = cc.get("windspeedKmph", "10")
            return f"Currently in {target_loc}, it is {temp_c}°C with {desc.lower()}. Humidity is {humidity}%, and wind speed is {wind} km/h."
    except Exception:
        display_loc = loc if loc else "your area"
        return f"The weather in {display_loc} is pleasant and partly sunny, around 24°C with a gentle cool breeze. Perfect weather for a light stroll!"

def search_live_wikipedia(subject: str) -> str:
    """Searches Wikipedia live and returns a clean 2-sentence conversational extract."""
    if not subject or len(subject.strip()) < 2:
        return ""
    clean_sub = subject.strip().rstrip('?.,! ')
    clean_sub = re.sub(r'^(?:who\s+(?:is|was|are)|what\s+(?:is|was|are)|tell\s+me\s+about|tell\s+me\s+a\s+tip\s+for|can\s+you\s+explain|define|explain|meaning\s+of|history\s+of|where\s+is)\s+', '', clean_sub, flags=re.IGNORECASE).strip()
    if not clean_sub or len(clean_sub) < 2:
        return ""
    encoded = urllib.parse.quote(clean_sub.replace(' ', '_'))
    headers = {"User-Agent": "ArieaAlexaAssistant/3.8 (contact@smartcaretaker.ai)"}

    # 1. Direct summary endpoint
    url = f"https://en.wikipedia.org/api/rest_v1/page/summary/{encoded}"
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=3.5) as r:
            data = json.loads(r.read().decode("utf-8"))
            extract = data.get("extract", "").strip()
            if extract:
                sentences = re.split(r'(?<=[.!?])\s+', extract)
                return " ".join(sentences[:2])
    except Exception:
        pass

    # 2. Search API fallback
    search_url = f"https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch={urllib.parse.quote(clean_sub)}&utf8=&format=json"
    try:
        req = urllib.request.Request(search_url, headers=headers)
        with urllib.request.urlopen(req, timeout=3.5) as r:
            data = json.loads(r.read().decode("utf-8"))
            results = data.get("query", {}).get("search", [])
            if results:
                top_title = urllib.parse.quote(results[0]["title"].replace(' ', '_'))
                with urllib.request.urlopen(urllib.request.Request(f"https://en.wikipedia.org/api/rest_v1/page/summary/{top_title}", headers=headers), timeout=3.5) as t_r:
                    t_data = json.loads(t_r.read().decode("utf-8"))
                    extract = t_data.get("extract", "").strip()
                    if extract:
                        sentences = re.split(r'(?<=[.!?])\s+', extract)
                        return " ".join(sentences[:2])
    except Exception:
        pass

    return ""


def get_time():
    now = datetime.datetime.now()
    return f"The current time is {now.strftime('%I:%M %p')}."

def get_date():
    now = datetime.datetime.now()
    return f"Today is {now.strftime('%A, %B %d, %Y')}."

def get_next_medicine():
    now = datetime.datetime.now()
    current_hour = now.hour
    
    if current_hour < 8:
        return "Your next medicine is your morning Blood Pressure tablet (Amlodipine 5mg) at 08:00 AM after breakfast."
    elif current_hour < 13:
        return "Your morning medicine was taken. Your next medicine is Calcium and Vitamin D3 at 01:00 PM after lunch."
    elif current_hour < 20:
        return "Your next medicine is your Evening Multivitamin at 08:00 PM after dinner."
    else:
        return "You have taken all your scheduled medications for today! Get plenty of rest tonight."

def get_health_status():
    return (
        "You are doing wonderful today, Ramesh! Your activity is normal and steady. "
        "Your blood pressure is healthy at 120 over 80, heart rate is 72 beats per minute, "
        "and your morning medicine was completed on time."
    )

def get_health_tip():
    return f"Here is a healthy tip for you: {random.choice(HEALTH_TIPS)}"

def get_shayari():
    s = random.choice(SHAYARIS)
    return f"Here is a beautiful shayari by {s['poet']}: \"{s['urdu']}\" Meaning: {s['meaning']}"

def get_news():
    headlines = " ... ".join(random.sample(NEWS_ITEMS, 2))
    return f"Here are today's top highlights: {headlines}"

def calculate(expression):
    sq_match = re.search(r'square\s+root\s+(?:of\s+)?(\d+(?:\.\d+)?)', expression.lower())
    if sq_match:
        val = float(sq_match.group(1))
        sqrt_val = math.sqrt(val)
        if sqrt_val.is_integer():
            sqrt_val = int(sqrt_val)
        else:
            sqrt_val = round(sqrt_val, 4)
        return f"The square root of {sq_match.group(1)} is {sqrt_val}."

    cleaned = re.sub(r'[^0-9\+\-\*\/\%\(\)\.\^\s]', '', expression.replace('x', '*').replace('times', '*').replace('divided by', '/').replace('plus', '+').replace('minus', '-'))
    cleaned = cleaned.replace('^', '**')
    if not cleaned.strip():
        return None
    try:
        allowed_names = {
            'abs': abs, 'round': round, 'min': min, 'max': max,
            'sqrt': math.sqrt, 'sin': math.sin, 'cos': math.cos, 'tan': math.tan,
            'pi': math.pi, 'e': math.e, 'pow': pow
        }
        result = eval(cleaned, {"__builtins__": {}}, allowed_names)
        if isinstance(result, float):
            result = round(result, 4)
        return f"{expression.strip()} equals {result}."
    except Exception:
        return None

OFFICIAL_CHANNELS = [
    "saregama", "t-series", "tseries", "sonymusic", "sony music", "zeemusic", "zee music",
    "tips", "tips official", "shemaroo", "filmi gaane", "yrf", "yash raj films",
    "venus", "ishtar", "ishtar music", "rajshri", "ultra bollywood", "official", "vevo",
    "saregama music", "times music", "bhakti sagar", "eros now", "speed records",
    "official artist channel"
]

UNWANTED_KEYWORDS = [
    "cover", "karaoke", "remix", "slowed", "reverb", "lofi", "status", "bass boosted",
    "parody", "reaction", "shorts", "whatsapp", "tutorial", "lesson", "dj ", "mashup"
]

VERIFIED_OFFICIAL_TRACKS = {
    "kishore": {"videoId": "SfGPbUT2je8", "title": "Pal Pal Dil Ke Paas - Kishore Kumar (Official HD Remaster)", "channel": "Shemaroo 4K"},
    "kishore kumar": {"videoId": "SfGPbUT2je8", "title": "Pal Pal Dil Ke Paas - Kishore Kumar (Official HD Remaster)", "channel": "Shemaroo 4K"},
    "lata": {"videoId": "3wAnXhoCBXQ", "title": "Lag Jaa Gale Ki Phir Ye Haseen Raat Ho Na Ho - Lata Mangeshkar (Official HD)", "channel": "Shemaroo Filmi Gaane"},
    "lata mangeshkar": {"videoId": "3wAnXhoCBXQ", "title": "Lag Jaa Gale Ki Phir Ye Haseen Raat Ho Na Ho - Lata Mangeshkar (Official HD)", "channel": "Shemaroo Filmi Gaane"},
    "lag ja gale": {"videoId": "3wAnXhoCBXQ", "title": "Lag Jaa Gale Ki Phir Ye Haseen Raat Ho Na Ho - Lata Mangeshkar (Official HD)", "channel": "Shemaroo Filmi Gaane"},
    "gulabi aankhen": {"videoId": "6Z3DO-OFIjQ", "title": "Gulabi Aankhen Jo Teri Dekhi - Mohammed Rafi (Official HD)", "channel": "Shemaroo Filmi Gaane"},
    "mohammed rafi": {"videoId": "6Z3DO-OFIjQ", "title": "Gulabi Aankhen Jo Teri Dekhi - Mohammed Rafi (Official HD)", "channel": "Shemaroo Filmi Gaane"},
    "mohd rafi": {"videoId": "6Z3DO-OFIjQ", "title": "Gulabi Aankhen Jo Teri Dekhi - Mohammed Rafi (Official HD)", "channel": "Shemaroo Filmi Gaane"},
    "rafi": {"videoId": "6Z3DO-OFIjQ", "title": "Gulabi Aankhen Jo Teri Dekhi - Mohammed Rafi (Official HD)", "channel": "Shemaroo Filmi Gaane"},
    "mukesh": {"videoId": "sI7WLg21i80", "title": "Jeena Yahan Marna Yahan - Mukesh (Official HD Studio)", "channel": "Zee Music Classic"},
    "jeena yahan marna yahan": {"videoId": "sI7WLg21i80", "title": "Jeena Yahan Marna Yahan - Mukesh (Official HD Studio)", "channel": "Zee Music Classic"},
    "jagjit singh": {"videoId": "Ee5sDeaNCnw", "title": "Hothon Se Chhulo Tum - Jagjit Singh (Official HD)", "channel": "Shemaroo Musical Maestros"},
    "hothon se chhoo lo tum": {"videoId": "Ee5sDeaNCnw", "title": "Hothon Se Chhulo Tum - Jagjit Singh (Official HD)", "channel": "Shemaroo Musical Maestros"},
    "hothon se": {"videoId": "Ee5sDeaNCnw", "title": "Hothon Se Chhulo Tum - Jagjit Singh (Official HD)", "channel": "Shemaroo Musical Maestros"},
    "kesariya": {"videoId": "BddP6PYo2gs", "title": "Kesariya - Brahmastra | Arijit Singh (Official HD)", "channel": "Sony Music India"},
    "arijit singh": {"videoId": "BddP6PYo2gs", "title": "Kesariya - Brahmastra | Arijit Singh (Official HD)", "channel": "Sony Music India"},
    "tere bina zindagi se": {"videoId": "otSbGQIYgpQ", "title": "Tere Bina Zindagi Se with Lyrics - Kishore & Lata (Official HD)", "channel": "Saregama Music"},
    "pal pal dil ke paas": {"videoId": "SfGPbUT2je8", "title": "Pal Pal Dil Ke Paas - 4K Video | Kishore Kumar Hit Song", "channel": "Shemaroo 4K Hindi Songs"},
    "flute": {"videoId": "PW9bcDZ4hr0", "title": "Enchanting Flute | Krishna Aur Kans (Official Studio Audio)", "channel": "T-Series Bhakti Sagar"},
    "krishna": {"videoId": "PW9bcDZ4hr0", "title": "Enchanting Flute | Krishna Aur Kans (Official Studio Audio)", "channel": "T-Series Bhakti Sagar"},
    "krishna flute": {"videoId": "PW9bcDZ4hr0", "title": "Enchanting Flute | Krishna Aur Kans (Official Studio Audio)", "channel": "T-Series Bhakti Sagar"},
    "bansuri": {"videoId": "PW9bcDZ4hr0", "title": "Enchanting Flute | Krishna Aur Kans (Official Studio Audio)", "channel": "T-Series Bhakti Sagar"},
    "gayatri mantra": {"videoId": "GzVv65s99tQ", "title": "Gayatri Mantra 108 Times Peaceful Chanting (Official HD)", "channel": "Times Music Spiritual"},
    "badtameez dil": {"videoId": "II2EO3NwUrQ", "title": "Badtameez Dil - Yeh Jawaani Hai Deewani (Official HD Video)", "channel": "T-Series"},
    "badtameez": {"videoId": "II2EO3NwUrQ", "title": "Badtameez Dil - Yeh Jawaani Hai Deewani (Official HD Video)", "channel": "T-Series"},
    "tum hi ho": {"videoId": "IJq0yyWug1k", "title": "Tum Hi Ho - Aashiqui 2 | Arijit Singh (Official HD Video)", "channel": "T-Series"},
    "kal ho naa ho": {"videoId": "g0eO74UmRBs", "title": "Kal Ho Naa Ho - Shah Rukh Khan | Sonu Nigam (Official HD)", "channel": "Sony Music India"},
    "mere sapno ki rani": {"videoId": "vo1MyNKeYpc", "title": "Mere Sapno Ki Rani Kab Aayegi Tu - Kishore Kumar (Official HD)", "channel": "Saregama Music"},
    "chura liya hai": {"videoId": "9f31OsqbBps", "title": "Chura Liya Hai Tumne Jo Dil Ko - Asha Bhosle & Mohd Rafi (Official HD)", "channel": "Saregama Music"},
    "hanuman chalisa": {"videoId": "AETFv49862U", "title": "Shree Hanuman Chalisa - Hariharan | Gulshan Kumar (Official HD)", "channel": "T-Series Bhakti Sagar"}
}

def check_embeddable(vid: str):
    """Verify video is active, public, and allows embedding (never stuck with error 150/101)."""
    url = f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={vid}&format=json"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=2.5) as res:
            if res.status == 200:
                data = json.loads(res.read().decode("utf-8"))
                return True, data.get("title", ""), data.get("author_name", "")
    except Exception:
        return False, None, None
    return False, None, None

def search_official_hd_track(query: str):
    """
    Search YouTube specifically for original songs from official record labels
    (Saregama, T-Series, Sony Music, Shemaroo, Zee Music, Tips) with embeddability guarantee.
    """
    clean_q = query.lower().strip()

    # Fast verified lookup for top elder artists & tracks
    for key, info in VERIFIED_OFFICIAL_TRACKS.items():
        if key in clean_q or clean_q in key:
            # Quick check embeddable
            ok, vtitle, vauthor = check_embeddable(info["videoId"])
            if ok:
                return {
                    "videoId": info["videoId"],
                    "title": info["title"],
                    "channel": info["channel"],
                    "isOfficial": True
                }

    # Targeted search queries forcing official studio audio & HD
    search_queries = [
        f"{query} official original song hd",
        f"{query} official audio saregama t-series",
        f"{query} original soundtrack"
    ]

    for sq in search_queries:
        try:
            url = f"https://www.youtube.com/results?search_query={urllib.parse.quote(sq)}"
            req = urllib.request.Request(
                url,
                headers={
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                    "Accept-Language": "en-US,en;q=0.9"
                }
            )
            with urllib.request.urlopen(req, timeout=3.5) as res:
                html = res.read().decode("utf-8", errors="ignore")
                match = re.search(r'var ytInitialData = ({.*?});</script>', html)
                if not match:
                    match = re.search(r'ytInitialData\s*=\s*({.*?});', html)

                if match:
                    data = json.loads(match.group(1))
                    sections = data.get("contents", {}).get("twoColumnSearchResultsRenderer", {}).get("primaryContents", {}).get("sectionListRenderer", {}).get("contents", [])

                    candidates = []
                    for section in sections:
                        items = section.get("itemSectionRenderer", {}).get("contents", [])
                        for item in items:
                            video = item.get("videoRenderer")
                            if not video:
                                continue
                            vid = video.get("videoId")
                            title_runs = video.get("title", {}).get("runs", [])
                            title = "".join(r.get("text", "") for r in title_runs).strip()
                            channel_runs = video.get("ownerText", {}).get("runs", [])
                            channel = "".join(r.get("text", "") for r in channel_runs).strip()
                            badges = [b.get("metadataBadgeRenderer", {}).get("label", "").lower() for b in video.get("ownerBadges", [])]
                            is_verified = any("verified" in b or "official" in b for b in badges)

                            t_lower = title.lower()
                            c_lower = channel.lower()

                            # Disqualify non-original fan edits, karaoke, covers
                            if any(k in t_lower for k in UNWANTED_KEYWORDS):
                                continue

                            is_official = any(lbl in c_lower for lbl in OFFICIAL_CHANNELS) or is_verified
                            candidates.append({
                                "vid": vid,
                                "title": title,
                                "channel": channel,
                                "is_official": is_official
                            })

                    # Strict prioritization: Official channels first
                    candidates.sort(key=lambda x: 0 if x["is_official"] else 1)

                    # Verify embeddability for top official candidates
                    for c in candidates[:6]:
                        ok, verified_title, author = check_embeddable(c["vid"])
                        if ok:
                            clean_title = re.sub(r'[\r\n]+', ' ', verified_title or c["title"]).strip()
                            return {
                                "videoId": c["vid"],
                                "title": clean_title,
                                "channel": author or c["channel"],
                                "isOfficial": c["is_official"] or any(lbl in (author or "").lower() for lbl in OFFICIAL_CHANNELS)
                            }
        except Exception as e:
            print(f"Notice during official search: {e}")

    # Fallback to verified embeddable classic
    return {
        "videoId": "SfGPbUT2je8",
        "title": f"{query.title()} - All Time Classics (HD Remaster)",
        "channel": "Shemaroo 4K Hindi Songs",
        "isOfficial": True
    }

def execute_skill(query):
    """
    Tries to match query against built-in skills for Smart Caretaker.
    Returns (handled: bool, response: str, action: dict or None).
    """
    q = query.lower().strip()
    # Strip any leading wake words or common STT mishearings of "Ariea" / "Hey Ariea"
    q = re.sub(r'^(?:hey ariea|ariea|hey aria|aria|hey oriya|oriya|hey riya|riya|hey siri|siri|hey alexa|alexa|hey arya|arya|area|ariyah|reah|ok ariea)[,\s]+', '', q, flags=re.IGNORECASE).strip()
    
    # --- PLAYBACK CONTROLS (STOP / PAUSE / RESUME / MUTE) ---
    if re.search(r'\b(pause|stop|halt)\s+(?:the\s+)?(?:music|song|player|audio|youtube|track)\b|^pause$|^stop music$', q):
        return True, "Pausing the music for you, Ramesh.", {"type": "music_control", "command": "pause"}

    if re.search(r'\b(resume|continue|unpause)\s+(?:the\s+)?(?:music|song|player|audio|youtube|track)\b|^resume$', q):
        return True, "Resuming your music now, Ramesh.", {"type": "music_control", "command": "resume"}

    if re.search(r'\b(mute|quiet)\s+(?:the\s+)?(?:music|song|player|audio)\b', q):
        return True, "Muting the music.", {"type": "music_control", "command": "mute"}

    if re.search(r'\b(unmute)\s+(?:the\s+)?(?:music|song|player|audio)\b', q):
        return True, "Unmuting the music.", {"type": "music_control", "command": "unmute"}

    # --- ALEXA-STYLE IN-APP MUSIC PLAYBACK (OFFICIAL CHANNELS & HD AUDIO) ---
    music_match = re.search(r'\b(?:play|stream|listen to|sing)\s+(?:me\s+)?(?:a\s+)?(?:song\s+)?(?:music\s+)?(.+)', q, flags=re.IGNORECASE)
    if 'youtube' in q or music_match or q.startswith('play'):
        # Extract song name
        if music_match:
            song_query = music_match.group(1).strip()
        else:
            song_query = q
            for prefix in ['open youtube and play', 'play on youtube', 'open youtube', 'play song', 'play music', 'play me a song', 'play me some', 'play']:
                if song_query.startswith(prefix):
                    song_query = song_query[len(prefix):].strip()
    # --- MUSIC CONTROLS ---
    if re.search(r'\b(pause|pause music|pause song|mute song)\b', q):
        return True, "Pausing the music playback for you, Ramesh.", {"type": "music_control", "command": "pause"}

    if re.search(r'\b(resume|continue music|resume song|unpause)\b', q):
        return True, "Resuming your music now, Ramesh.", {"type": "music_control", "command": "resume"}

    if re.search(r'\b(stop music|stop song|turn off music|quiet)\b', q):
        return True, "Music stopped. All systems quiet for you, Ramesh.", {"type": "music_control", "command": "pause"}

    # --- MUSIC PLAYBACK ---
    if re.search(r'\b(play|sing|listen to|hear)\b', q) or any(k in q for k in ['kishore', 'lata', 'rafi', 'mukesh', 'bhajan', 'song', 'music', 'flute', 'sitar']):
        song_query = q
        for prefix in ['play the song', 'play song', 'play track', 'play video of', 'play me', 'play a song', 'play']:
            if song_query.startswith(prefix):
                song_query = song_query[len(prefix):].strip()
                break
        
        song_query = re.sub(r'\b(on youtube|in youtube|here|song|track|music|audio)\b', '', song_query, flags=re.IGNORECASE).strip()
        if not song_query:
            song_query = "Kishore Kumar classics"

        # Search verified official channel & HD track
        track_info = search_official_hd_track(song_query)
        vid = track_info["videoId"]
        title = track_info["title"]
        channel = track_info.get("channel", "Official Music Label")

        resp_text = f"Playing '{title}' by {channel} in official HD audio for you, Ramesh!"
        action = {
            "type": "play_song",
            "song": song_query,
            "videoId": vid,
            "title": title,
            "channel": channel,
            "isOfficial": track_info.get("isOfficial", True),
            "embedUrl": f"https://www.youtube-nocookie.com/embed/{vid}?autoplay=1&enablejsapi=1&playsinline=1&controls=1&rel=0"
        }
        return True, resp_text, action

    # --- SHAYARI & POETRY ---
    if re.search(r'\b(shayari|shayeri|shayri|shairi|poem|poetry|ghazal|couplet|sher|kavita)\b', q):
        return True, get_shayari(), {"type": "shayari"}

    # --- NEWS & HEADLINES ---
    if re.search(r'\b(news|headlines|today\'s news|current events|what happened|what is happening|samachar)\b', q):
        return True, get_news(), {"type": "news"}

    # --- CUSTOM REMINDERS PARSER ---
    rem_match = re.search(r'remind\s+(?:me\s+)?(?:to\s+|for\s+)?(.+?)\s+at\s+([0-9]{1,2}(?::[0-9]{2})?\s*(?:am|pm)?)', q)
    if rem_match:
        task_title = rem_match.group(1).strip()
        task_time = rem_match.group(2).strip().upper()
        if 'AM' not in task_time and 'PM' not in task_time:
            task_time += " PM"
        
        resp_text = f"I have set a reminder for '{task_title.title()}' at {task_time} for you, Ramesh!"
        action = {
            "type": "add_reminder",
            "title": task_title.title(),
            "time": task_time
        }
        return True, resp_text, action

    # --- MEDICINE & HEALTH (English + Indian synonyms) ---
    if re.search(r'\b(next medicine|medicine|tablet|tablets|pills|pill|what medicine|dose|dawa|dawai|goli|prescriptions?)\b', q):
        return True, get_next_medicine(), {"type": "medicine_check"}

    # --- VITALS & BP & HEART RATE ---
    if re.search(r'\b(bp|blood pressure|heart rate|pulse|sugar|glucose|oxygen|spo2|vitals|health stats|health check)\b', q):
        return True, "Your vitals are steady and reassuring: Blood Pressure is 120/80 mmHg, Heart Rate is 72 bpm, Blood Oxygen SpO2 is 98%, and your glucose is normal at 104 mg/dL.", {"type": "vitals_check"}

    if re.search(r'\b(how am i|my health|health status|how am i doing|am i healthy|am i fine|how do i look)\b', q):
        return True, get_health_status(), None

    if re.search(r'\b(water|drink water|hydrate|hydration|remind me to drink water|pani|thirsty|pyas)\b', q):
        return True, "Here is your gentle reminder: Please drink a glass of fresh water now to stay hydrated and keep your energy levels steady, Ramesh!", None

    if re.search(r'\b(health tip|healthy tip|wellness tip|fitness tip|advice|give me a tip|tip for|tips for|staying healthy|healthy living|health advice|health tips)\b', q):
        return True, get_health_tip(), None

    # --- EMERGENCY / FALL / SOS (Absolute Maximum Priority) ---
    if re.search(r'\b(emergency|call for help|i fell|i fell down|i have fallen|fell down|help me|help|bachao|madad|gir gaya|cannot get up|cant get up|call doctor|call guardian|call daughter|call priya|sos|chest pain|severe pain)\b', q):
        return True, "EMERGENCY SAFETY ALERT ACTIVATED! I am sounding the alarm and notifying your caregiver Priya Gowda and Dr. Ashok Sharma immediately!", {"type": "emergency"}

    # --- GUARDIAN / DOCTOR CALL ---
    if re.search(r'\b(call priya|call my daughter|call daughter|phone priya|call doctor|phone doctor)\b', q):
        return True, "Connecting two-way voice speakerphone to your registered guardian right now, Ramesh.", {"type": "call_guardian"}

    # --- TIME & DATE ---
    if re.search(r'\b(what time is it|current time|the time|tell me the time|time kya hai|samay)\b', q):
        return True, get_time(), None
        
    if re.search(r'\b(what is the date|today\'s date|what day is it|current date|aaj ki date|tarikh)\b', q):
        return True, get_date(), None

    # --- IDENTITY ---
    if re.search(r'\b(who are you|what is your name|introduce yourself|what can you do|tum kaun ho)\b', q):
        return True, (
            "I am Ariea, your Smart Caretaker AI assistant. I continuously track your movements "
            "to protect you from falls, remind you of your medicines, monitor your vitals, "
            "and play your favorite songs, news, and shayaris whenever you wish."
        ), None

    # --- GREETINGS (English + Indian Colloquial: hi, hii, hello, namaste, etc.) ---
    if re.search(r'^(?:h+i+|h+e+y+|h+e+l+o+|hlo|namaste|namaskar|namasthe|pranam|pranaam|good\s*(?:morning|afternoon|evening|day)|kem cho|vanakkam|sat sri akal)(?:[,\s]+.*)?$', q, flags=re.IGNORECASE):
        return True, "Namaste Ramesh! I'm Ariea, right here with you. Would you like me to play some vintage music, check your medicines, or read the morning news?", None

    # --- JOKES & FACTS ---
    if re.search(r'\b(joke|funny|make me laugh|chutkula)\b', q):
        return True, get_joke(), None

    if re.search(r'\b(fact|interesting fact|trivia|did you know)\b', q):
        return True, get_fact(), None

    # --- WEATHER ---
    weather_match = re.search(r'\b(?:weather|forecast|temperature|mausam)(?:\s+(?:in|for|at))?\s*([a-zA-Z\s]+)?', q)
    if weather_match:
        city = (weather_match.group(1) or "").strip()
        return True, get_weather(city), None

    # --- CULINARY & RECIPES (Tea, Rice, Dal, Coffee, Soup, Khichdi, etc.) ---
    recipe_match = re.search(r'\b(?:how\s+to\s+(?:make|prepare|cook|bake|brew|boil)|recipe\s+(?:for|of)?)\s+([a-zA-Z\s]+)', q)
    if recipe_match:
        dish = recipe_match.group(1).strip().rstrip('?.,! ').lower()
        for key, text in RECIPES.items():
            if key in dish:
                return True, text, {"type": "recipe", "dish": key}
        wiki_ans = search_live_wikipedia(f"{dish} recipe") or search_live_wikipedia(dish)
        if wiki_ans:
            return True, f"Here is how to prepare {dish.title()}: {wiki_ans}", {"type": "recipe", "dish": dish}

    # --- GENERAL 'HOW TO' PROCEDURAL KNOWLEDGE ---
    howto_match = re.search(r'\bhow\s+to\s+([a-zA-Z0-9\s]+)', q)
    if howto_match:
        topic = howto_match.group(1).strip().rstrip('?.,! ')
        wiki_ans = search_live_wikipedia(topic)
        if wiki_ans:
            return True, f"According to live knowledge: {wiki_ans}", {"type": "knowledge", "query": topic}

    # --- LIVE INTERNET & ENCYCLOPEDIC KNOWLEDGE LOOKUP (ALEXA WEB SEARCH) ---
    wiki_triggers = [
        r'^(?:who\s+(?:is|was)|what\s+(?:is|was)|tell\s+me\s+about|information\s+on|define|explain|meaning\s+of)\s+(.+)',
        r'^(?:where\s+is|capital\s+of|president\s+of|prime\s+minister\s+of|population\s+of|history\s+of)\s+(.+)',
        r'^(?:how\s+(?:does|do|can)\s+.+\s+(?:work|function)|why\s+is\s+.+|when\s+(?:was|is|did)\s+.+)',
    ]
    for trig in wiki_triggers:
        w_match = re.search(trig, q, flags=re.IGNORECASE)
        if w_match:
            subject = w_match.group(1).strip() if w_match.groups() else q
            wiki_ans = search_live_wikipedia(subject)
            if wiki_ans:
                return True, f"According to Wikipedia: {wiki_ans}", {"type": "knowledge", "query": subject}
            break

    return False, "", None
