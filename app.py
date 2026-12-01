"""Flask backend: receives ESP32 readings, stores them, flags anomalies, sends SMS/email.

Run:  pip install -r requirements.txt
      DEVICE_KEY=choose-a-secret python app.py
Open: http://localhost:5000
"""
import base64, os, smtplib, sqlite3, threading, time, urllib.parse, urllib.request
from email.message import EmailMessage
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory

try:
    from sklearn.ensemble import IsolationForest
except ImportError:  # the rest of the server works without it
    IsolationForest = None

HERE = Path(__file__).parent
WEB = HERE.parent / "web"
DB = os.getenv("DB_PATH", str(HERE / "readings.db"))
KEY = os.getenv("DEVICE_KEY", "")
PARAMS = ["level", "ph", "temp", "do", "turb", "nh3", "cl"]
VALID = {"level": (0, 150), "ph": (0, 14), "temp": (-5, 60), "do": (0, 25),
         "turb": (0, 4000), "nh3": (0, 100), "cl": (0, 20)}
# Critical (low, high) limits for server-side SMS/email. Edit to match your species;
# thresholds changed on the website apply to the website only.
CRITICAL = {"level": (50, None), "ph": (6, 9), "temp": (20, 35), "do": (3, None),
            "turb": (None, 100), "nh3": (None, 0.2), "cl": (None, 0.03)}
COOLDOWN = 30 * 60
_last_sent = {}
COLS = ",".join(f'"{p}"' for p in PARAMS)

app = Flask(__name__, static_folder=None)


def db():
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    con.execute(f"CREATE TABLE IF NOT EXISTS readings (ts INTEGER, {COLS})")
    return con


@app.after_request
def cors(resp):
    # Reading is open to the website; set ALLOW_ORIGIN to your site address when deploying.
    resp.headers["Access-Control-Allow-Origin"] = os.getenv("ALLOW_ORIGIN", "*")
    return resp


def valid(name, value):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    lo, hi = VALID[name]
    return float(value) if lo <= value <= hi else None


def notify(text):
    """Send by SMS (Twilio) and email (SMTP) when the environment variables are set."""
    try:
        sid, token = os.getenv("TWILIO_SID"), os.getenv("TWILIO_TOKEN")
        if sid and token:
            data = urllib.parse.urlencode({"To": os.environ["ALERT_PHONE"],
                                           "From": os.environ["TWILIO_FROM"], "Body": text}).encode()
            req = urllib.request.Request(
                f"https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json", data)
            req.add_header("Authorization", "Basic " + base64.b64encode(f"{sid}:{token}".encode()).decode())
            urllib.request.urlopen(req, timeout=10)
    except Exception as exc:
        app.logger.error("SMS failed: %s", exc)
    try:
        if os.getenv("SMTP_HOST"):
            msg = EmailMessage()
            msg["Subject"], msg["From"], msg["To"] = "Pond alert", os.environ["SMTP_USER"], os.environ["ALERT_EMAIL"]
            msg.set_content(text)
            with smtplib.SMTP_SSL(os.environ["SMTP_HOST"], 465, timeout=10) as s:
                s.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
                s.send_message(msg)
    except Exception as exc:
        app.logger.error("Email failed: %s", exc)


@app.post("/api/readings")
def add_reading():
    if not KEY or request.headers.get("X-Device-Key") != KEY:
        return jsonify(error="missing or wrong device key"), 401
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        return jsonify(error="JSON object required"), 400
    values = [valid(p, body.get(p)) for p in PARAMS]
    with db() as con:
        con.execute(f"INSERT INTO readings VALUES (?{',?' * len(PARAMS)})", [int(time.time() * 1000), *values])
    problems = []
    for name, value in zip(PARAMS, values):
        lo, hi = CRITICAL[name]
        if value is not None and ((lo is not None and value < lo) or (hi is not None and value > hi)):
            if time.time() - _last_sent.get(name, 0) > COOLDOWN:
                _last_sent[name] = time.time()
                problems.append(f"{name}={value}")
    if problems:
        threading.Thread(target=notify, args=("CRITICAL pond reading: " + ", ".join(problems),), daemon=True).start()
    return jsonify(ok=True), 201


def rows(limit):
    with db() as con:
        found = con.execute("SELECT * FROM readings ORDER BY ts DESC LIMIT ?", (limit,)).fetchall()
    return [dict(r) for r in reversed(found)]


@app.get("/api/readings")
def get_readings():
    limit = request.args.get("limit", 1000, type=int)
    return jsonify(rows(max(1, min(limit, 10000))))


@app.get("/api/anomaly")
def anomaly():
    """Unsupervised anomaly check on complete rows. It is not a forecast."""
    data = [[r[p] for p in PARAMS] for r in rows(2000)]
    latest = data[-1] if data else []
    complete = [d for d in data[:-1] if None not in d]
    if IsolationForest is None or len(complete) < 50 or not latest or None in latest:
        return jsonify(ready=False)
    model = IsolationForest(contamination=0.03, random_state=0).fit(complete)
    return jsonify(ready=True, anomaly=bool(model.predict([latest])[0] == -1), samples=len(complete))


@app.get("/")
@app.get("/<path:name>")
def site(name="index.html"):
    return send_from_directory(WEB, name)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 5000)))
