# Water Quality Monitoring in Aquaculture

## Run the demo
Open `web/index.html` in a browser. No install needed. Use the "Demo scenario" list to show judges each situation
(low oxygen, high ammonia, heavy rain, sensor disconnected, ...).

## Publish on GitHub Pages
Upload the **contents of `web/`** (index.html, css/, js/) to a repository, then enable Settings > Pages.

## Real data (IoT Sensors page > Connect real sensors)
| Source | What to send |
|---|---|
| ThingSpeak | field1 pH, field2 water temp, field3 DO, field4 turbidity, field5 ammonia, field6 chlorine, field7 level % |
| Firebase Realtime DB | push objects `{"ts":ms,"ph":..,"temp":..,"do":..,"turb":..,"nh3":..,"cl":..,"level":..}`; `ts` is required |
| Flask backend | the ESP32 sketch posts to `/api/readings` |

Data older than 5 minutes is treated as disconnected. Missing values show as "No data", never as demo values.

The sketch in `iot/` targets the Flask backend. For ThingSpeak or Firebase, change its upload part.
Firebase: the website reads without signing in, so the path needs public read access. Keep writes locked down.
A ThingSpeak read key entered on the website stays in that browser. Never put a write key in the website.

## Backend (optional)
    cd backend
    pip install -r requirements.txt
    DEVICE_KEY=choose-a-secret python app.py
Optional SMS: TWILIO_SID, TWILIO_TOKEN, TWILIO_FROM, ALERT_PHONE.
Optional email: SMTP_HOST, SMTP_USER, SMTP_PASSWORD, ALERT_EMAIL.
A GitHub Pages (https) site cannot call an http backend: open the site from the Flask server, or host the backend with https.
Reading data from this server needs no login. Add one before putting it on the public internet.

## Honest limits (say these to judges)
- Demo values are simulated and labelled.
- Analysis is rule based plus a straight-line trend. The backend adds an Isolation Forest anomaly check. No trained
  prediction model or TensorFlow is included; train one only after collecting real labelled pond data.
- Thresholds are starting values. Confirm them for your species with a fisheries expert.
- Ammonia limits assume un-ionised NH3. Many probes report total ammonia, which must be converted using pH and temperature.
- The ESP32 sketch has not been compiled or tested on hardware. Ammonia and chlorine are sent as null until you add probes.
- Website notifications work only while the page is open.
- Illustrations are original drawings, not photographs. For your own photo, see the comment above `.scene` in css/styles.css.
- Weather: Open-Meteo (check its terms for commercial use).
