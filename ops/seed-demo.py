#!/usr/bin/env python3
"""Fill a Beejaank server with a believable demo shop for showing dealers.

    python3 ops/seed-demo.py                 # live API from ~/.beejaank-admin (BEEJAANK_API)
    python3 ops/seed-demo.py http://localhost:8080

Creates (through the normal API, so every rule and total is real):
  owner  mobile 9822000001 / Demo@1234     shop "श्री गणेश कृषि सेवा केंद्र"
  staff  mobile 9822000002 / Staff@1234    (to show owner-only sales totals)
  12 farmers, 12 products, stock with 2 batches expiring soon and 2 items running low,
  18 bills (cash / UPI / udhari), a few payments received.
Plan is extended 365 days with the admin token so the demo never shows "plan ended".
Refuses to run twice on the same server (the demo mobile number would already exist).
All names and numbers are made up.
"""
import json, os, sys, urllib.request, urllib.error
from datetime import datetime, timedelta, timezone

def load_admin():
    env = {}
    p = os.path.expanduser("~/.beejaank-admin")
    if os.path.exists(p):
        for line in open(p):
            if "=" in line and not line.startswith("#"):
                k, v = line.strip().split("=", 1)
                env[k] = v.strip("'\"")
    return env

ADMIN = load_admin()
API = (sys.argv[1] if len(sys.argv) > 1 else ADMIN.get("BEEJAANK_API", "")).rstrip("/")
if not API:
    sys.exit("usage: seed-demo.py <api url>  (or set BEEJAANK_API in ~/.beejaank-admin)")

OWNER = ("9822000001", "Demo@1234")    # mobile login, password
STAFF = ("9822000002", "Staff@1234")

def call(method, path, body=None, token=None, headers=None):
    h = {"Content-Type": "application/json"}
    if token: h["Authorization"] = f"Bearer {token}"
    h.update(headers or {})
    data = json.dumps(body, ensure_ascii=False).encode() if body is not None else None
    req = urllib.request.Request(API + path, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            raw = r.read()
            return r.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as e:
        raw = e.read()
        try: return e.code, json.loads(raw)
        except Exception: return e.code, raw.decode(errors="replace")

def ok(status, body, what):
    if not 200 <= status < 300:
        sys.exit(f"FAILED {what}: HTTP {status} {body}")
    return body

def in_days(n):
    return (datetime.now(timezone.utc) + timedelta(days=n)).strftime("%Y-%m-%dT%H:%M:%SZ")

print(f"Target: {API}")
ok(*call("GET", "/actuator/health"), "health (free server may take a minute to wake)")

# 1. Owner
s, b = call("POST", "/api/auth/signup", {
    "shopName": "श्री गणेश कृषि सेवा केंद्र", "ownerName": "संजय पाटील",
    "phone": OWNER[0], "password": OWNER[1], "language": "hi"})
if s == 409:
    sys.exit(f"{OWNER[0]} already exists on this server: demo data is already there. Nothing changed.")
T = ok(s, b, "owner signup")["token"]
ok(*call("PUT", "/api/settings/dealer", {
    "shopName": "श्री गणेश कृषि सेवा केंद्र", "phone": OWNER[0],
    "address": "मुख्य बाजार रोड, शिरूर, जि. पुणे", "gstin": "27ABCDE1234F1Z5", "language": "hi"}, T), "shop details")
print("owner + shop details")

# 2. Staff
ok(*call("POST", "/api/settings/staff", {"name": "राजू शिंदे", "phone": STAFF[0], "password": STAFF[1]}, T), "staff")
print("staff")

# 3. Farmers
farmers = [
    ("गणेश जाधव", "9822100001", "शिरूर", "ऊस, सोयाबीन"),
    ("सुनीता पवार", "9822100002", "रांजणगाव", "कांदा, गहू"),
    ("रामदास शिंदे", "9822100003", "न्हावरा", "कापूस"),
    ("विठ्ठल गायकवाड", "9822100004", "करडे", "सोयाबीन, हरभरा"),
    ("अशोक भोसले", "9822100005", "शिरूर", "डाळिंब"),
    ("मंगल कदम", "9822100006", "तळेगाव ढमढेरे", "टोमॅटो, कांदा"),
    ("बाळासाहेब थोरात", "9822100007", "पाबळ", "ऊस"),
    ("संतोष मोरे", "9822100008", "केंदूर", "मका, बाजरी"),
    ("लक्ष्मण घोडके", "9822100009", "करडे", "कापूस, तूर"),
    ("कविता देशमुख", "9822100010", "रांजणगाव", "भाजीपाला"),
    ("दत्तात्रय काळे", "9822100011", "न्हावरा", "गहू, हरभरा"),
    ("प्रकाश वाघ", "9822100012", "पाबळ", "द्राक्ष"),
]
F = []
for name, phone, village, crops in farmers:
    F.append(ok(*call("POST", "/api/farmers", {"name": name, "phone": phone, "village": village, "crops": crops}, T), name)["id"])
print(f"{len(F)} farmers")

# 4. Products + stock: (name, category, unit, hsn, gst, low-stock alert, [(batch, qty, cost, sell, expiry days, supplier)])
products = [
    ("यूरिया 45kg (Urea)", "fertilizer", "bag", "31021000", 5, 20, [("UR-2611", 140, 255, 266.50, 540, "IFFCO")]),
    ("DAP 50kg", "fertilizer", "bag", "31053000", 5, 15, [("DAP-2610", 60, 1290, 1350, 540, "Coromandel")]),
    ("10:26:26 50kg", "fertilizer", "bag", "31052000", 5, 10, [("NPK-2609", 8, 1400, 1470, 540, "RCF")]),
    ("MOP 50kg (Potash)", "fertilizer", "bag", "31042000", 5, 10, [("MOP-2610", 35, 1600, 1700, 540, "IPL")]),
    ("SSP 50kg", "fertilizer", "bag", "31031100", 5, 10, [("SSP-2611", 45, 470, 520, 540, "Mahadhan")]),
    ("कोराजन 150ml (Coragen)", "pesticide", "bottle", "38089199", 18, 5, [("CR-2604", 6, 1700, 1950, 21, "FMC")]),
    ("इमिडाक्लोप्रिड 250ml", "pesticide", "bottle", "38089199", 18, 10, [("IM-2605", 30, 210, 280, 300, "Bayer")]),
    ("ग्लायफोसेट 1L", "pesticide", "bottle", "38089390", 18, 10, [("GL-2603", 12, 380, 450, 18, "Dhanuka")]),
    ("मॅन्कोझेब 500g", "pesticide", "packet", "38089290", 18, 10, [("MZ-2606", 4, 230, 290, 400, "UPL")]),
    ("सोयाबीन बियाणे JS-335 25kg", "seed", "bag", "12010000", 0, 5, [("SB-2605", 22, 2100, 2400, 200, "Mahabeej")]),
    ("कापूस बियाणे BG-II 475g", "seed", "packet", "12072900", 0, 20, [("CT-2605", 120, 780, 864, 240, "Rasi Seeds")]),
    ("कांदा बियाणे 500g", "seed", "packet", "12099190", 0, 5, [("ON-2606", 18, 1100, 1350, 150, "Panchganga")]),
]
P = {}
for name, cat, unit, hsn, gst, low, batches in products:
    pid = ok(*call("POST", "/api/products", {"name": name, "category": cat, "unit": unit, "hsnCode": hsn,
                                             "gstRate": gst, "lowStockThreshold": low}, T), name)["id"]
    for bno, qty, cost, sell, exp, sup in batches:
        bid = ok(*call("POST", "/api/stock", {"productId": pid, "batchNo": bno, "quantity": qty, "costPrice": cost,
                                              "sellingPrice": sell, "expiryDate": in_days(exp), "supplierName": sup}, T), bno)["id"]
        P[name] = (pid, bid, sell)
print(f"{len(P)} products with stock")

# 5. Bills: (farmer index, [(product, qty)], method, paid or None)
bills = [
    (0, [("यूरिया 45kg (Urea)", 10), ("DAP 50kg", 4)], "credit", None),
    (1, [("कांदा बियाणे 500g", 2), ("10:26:26 50kg", 3)], "credit", 2000),
    (2, [("कापूस बियाणे BG-II 475g", 8), ("इमिडाक्लोप्रिड 250ml", 3)], "credit", None),
    (3, [("सोयाबीन बियाणे JS-335 25kg", 3), ("SSP 50kg", 6)], "upi", None),
    (4, [("कोराजन 150ml (Coragen)", 2), ("मॅन्कोझेब 500g", 2)], "cash", None),
    (5, [("ग्लायफोसेट 1L", 2), ("यूरिया 45kg (Urea)", 5)], "credit", 500),
    (6, [("यूरिया 45kg (Urea)", 20), ("MOP 50kg (Potash)", 5)], "credit", 5000),
    (7, [("DAP 50kg", 2)], "cash", None),
    (8, [("कापूस बियाणे BG-II 475g", 6), ("DAP 50kg", 3)], "credit", None),
    (9, [("इमिडाक्लोप्रिड 250ml", 2), ("मॅन्कोझेब 500g", 1)], "upi", None),
    (10, [("यूरिया 45kg (Urea)", 6), ("SSP 50kg", 4)], "credit", 1000),
    (11, [("कोराजन 150ml (Coragen)", 1), ("MOP 50kg (Potash)", 2)], "upi", None),
    (0, [("इमिडाक्लोप्रिड 250ml", 2)], "credit", None),
    (2, [("यूरिया 45kg (Urea)", 8)], "cash", None),
    (3, [("MOP 50kg (Potash)", 3)], "credit", None),
    (6, [("10:26:26 50kg", 2)], "upi", None),
    (8, [("ग्लायफोसेट 1L", 3)], "credit", None),
    (4, [("सोयाबीन बियाणे JS-335 25kg", 1)], "cash", None),
]
for fi, items, method, paid in bills:
    body = {"farmerId": F[fi], "method": method,
            "items": [{"productId": P[n][0], "batchId": P[n][1], "quantity": q, "unitPrice": P[n][2]} for n, q in items]}
    if paid is not None:
        body["paidAmount"] = paid
    ok(*call("POST", "/api/bills", body, T), f"bill for farmer {fi}")
print(f"{len(bills)} bills")

# 6. Money received against udhari
for fi, amt, note in [(0, 3000, "UPI"), (2, 5000, "रोख"), (6, 10000, "ऊस बिल आल्यावर"), (8, 2000, "रोख")]:
    ok(*call("POST", "/api/ledger/payment", {"farmerId": F[fi], "amount": amt, "note": note}, T), "payment")
print("4 payments received")

# 7. Keep the plan active for a year
tok = ADMIN.get("BEEJAANK_ADMIN_TOKEN")
if tok:
    s, b = call("POST", "/api/admin/extend-plan", {"login": OWNER[0], "days": 365}, headers={"X-Admin-Token": tok})
    print("plan extended 365 days" if s == 200 else f"plan not extended (HTTP {s}); run ops/admin.sh paid {OWNER[0]} 365")

d = ok(*call("GET", "/api/dashboard", token=T), "dashboard")
print("dashboard:", {k: d.get(k) for k in ("todaySales", "totalOutstanding", "totalFarmers", "lowStock", "expiringStock")})
print(f"\nLog in at the website with mobile {OWNER[0]} / {OWNER[1]}   (staff: {STAFF[0]} / {STAFF[1]})")
