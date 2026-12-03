#!/usr/bin/env python3
"""
Deep validation probes for the AgriDesk API: money, stock, concurrency, tenancy,
roles, the subscription gate, input hygiene, webhooks and error handling.

Usage: python3 docs/deep-validation.py [BASE_URL] [--pg-container NAME --pg-db DB]
       (default http://127.0.0.1:8080; the --pg options also run the subscription-expiry probes)
Needs a running API with high signup/login limits (the rate-limit probes run separately).
Standard library only. Exits 1 if any check fails.
"""
import concurrent.futures as cf
import hashlib
import hmac
import json
import sys
import time
import urllib.error
import urllib.request
from decimal import Decimal

BASE = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1].startswith("http") else "http://127.0.0.1:8080"
WEBHOOK_SECRET = "whsec_validation"
results = []


def call(method, path, token=None, body=None, headers=None, raw=None):
    h = {"Content-Type": "application/json"}
    if token:
        h["Authorization"] = f"Bearer {token}"
    h.update(headers or {})
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    req = urllib.request.Request(BASE + path, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            txt = r.read().decode()
            return r.status, (json.loads(txt) if txt else None), dict(r.headers)
    except urllib.error.HTTPError as e:
        txt = e.read().decode()
        try:
            return e.code, json.loads(txt) if txt else None, dict(e.headers)
        except ValueError:
            return e.code, txt, dict(e.headers)


def check(area, name, ok, detail=""):
    results.append((area, name, bool(ok), detail))
    mark = "PASS" if ok else "FAIL"
    print(f"  [{mark}] {area}: {name}" + (f"  -- {detail}" if detail and not ok else ""))


_n = [0]


def dealer(prefix="dv"):
    _n[0] += 1
    email = f"{prefix}-{int(time.time()*1000)}-{_n[0]}@test.com"
    s, b, _ = call("POST", "/api/auth/signup", body={
        "shopName": "DV Shop", "ownerName": "Owner", "phone": "9876543210",
        "email": email, "password": "secret1234"})
    assert s == 200, (s, b)
    return {"token": b["token"], "dealerId": b["dealerId"], "email": email}


def farmer(t, name="Farmer", phone="9876500001"):
    s, b, _ = call("POST", "/api/farmers", t, {"name": name, "phone": phone})
    assert s == 200, (s, b)
    return b["id"]


def product(t, gst=0, name="Prod"):
    s, b, _ = call("POST", "/api/products", t, {"name": name, "category": "fertilizer", "unit": "kg", "gstRate": gst})
    assert s == 200, (s, b)
    return b["id"]


def stock(t, pid, qty, price=100, expiry=None, batch=None):
    body = {"productId": pid, "quantity": qty, "costPrice": 50, "sellingPrice": price}
    if expiry:
        body["expiryDate"] = expiry
    if batch:
        body["batchNo"] = batch
    s, b, _ = call("POST", "/api/stock", t, body)
    assert s == 200, (s, b)
    return b["id"]


def bal(t, fid):
    return Decimal(str(call("GET", f"/api/farmers/{fid}", t)[1]["outstandingBalance"]))


def qty(t, pid):
    ps = call("GET", "/api/products", t)[1]
    return Decimal(str(next(p for p in ps if p["id"] == pid)["totalQuantity"]))


# ---------------------------------------------------------------- auth
def auth_probes():
    A = "auth"
    bad = [
        ({"shopName": "S", "ownerName": "O", "phone": "9876543210", "email": "x@t.com", "password": "short"}, "short password"),
        ({"shopName": "S", "ownerName": "O", "phone": "12345", "email": "y@t.com", "password": "secret1234"}, "bad phone"),
        ({"shopName": "S", "ownerName": "O", "phone": "9876543210", "email": "not-an-email", "password": "secret1234"}, "bad email"),
        ({"shopName": "S" * 121, "ownerName": "O", "phone": "9876543210", "email": "z@t.com", "password": "secret1234"}, "121-char shop name"),
        ({"shopName": "S", "ownerName": "O", "phone": "9876543210", "email": "w@t.com", "password": "secret1234", "language": "fr"}, "unknown language"),
        ({"shopName": "S", "ownerName": "O", "phone": "9876543210", "email": "v@t.com", "password": "x" * 73}, "73-char password (bcrypt limit)"),
    ]
    for body, label in bad:
        s, b, _ = call("POST", "/api/auth/signup", body=body)
        check(A, f"signup rejects {label}", s == 400, f"got {s} {b}")

    d = dealer()
    parts = d["token"].split(".")
    import base64
    def b64(o):
        return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip("=")
    payload = json.loads(base64.urlsafe_b64decode(parts[1] + "=="))
    forged_none = b64({"alg": "none", "typ": "JWT"}) + "." + b64(payload) + "."
    payload2 = dict(payload, role="owner", dealerId="someone-else")
    tampered = parts[0] + "." + b64(payload2) + "." + parts[2]
    for tok, label in [(forged_none, "alg=none token"), (tampered, "tampered payload"), ("garbage", "garbage token"), ("", "empty bearer")]:
        s, _, _ = call("GET", "/api/farmers", tok)
        check(A, f"{label} is rejected (401)", s == 401, f"got {s}")
    s, _, _ = call("GET", "/api/farmers")
    check(A, "no token -> 401", s == 401, f"got {s}")
    s, b, _ = call("POST", "/api/auth/login", body={"email": d["email"], "password": "wrong-password"})
    check(A, "wrong password -> 401 invalid_credentials", s == 401 and b.get("error") == "invalid_credentials", f"{s} {b}")
    s, b, _ = call("POST", "/api/auth/login", body={"email": "nobody-" + d["email"], "password": "whatever123"})
    check(A, "unknown email gives the same 401 (no account enumeration)", s == 401 and b.get("error") == "invalid_credentials", f"{s} {b}")


# ---------------------------------------------------------------- billing / money
def billing_probes():
    A = "billing"
    d = dealer(); t = d["token"]
    f = farmer(t)
    p18 = product(t, gst=18, name="P18"); stock(t, p18, 100, price=33.33)
    p5 = product(t, gst=5, name="P5"); stock(t, p5, 100, price=19.99)

    # GST math with odd paise
    s, b, _ = call("POST", "/api/bills", t, {"farmerId": f, "method": "cash", "items": [
        {"productId": p18, "quantity": 3, "unitPrice": 33.33},
        {"productId": p5, "quantity": 7, "unitPrice": 19.99}]})
    ok = s == 200
    if ok:
        sub, gst, cg, sg, tot = (Decimal(str(b[k])) for k in ("subtotal", "gstAmount", "cgstAmount", "sgstAmount", "totalAmount"))
        line_gst = sum(Decimal(str(i["gstAmount"])) for i in b["items"])
        check(A, "subtotal = sum of lines (99.99 + 139.93)", sub == Decimal("239.92"), f"{sub}")
        check(A, "GST = sum of line GST, rounded per line", gst == line_gst, f"{gst} vs {line_gst}")
        check(A, "CGST + SGST = GST exactly", cg + sg == gst, f"{cg}+{sg} vs {gst}")
        check(A, "total = subtotal + GST", tot == sub + gst, f"{tot}")
        check(A, "cash with no paid amount = fully paid", Decimal(str(b["paidAmount"])) == tot and b["status"] == "paid", f"{b['paidAmount']} {b['status']}")
        check(A, "farmer balance unchanged for a paid bill", bal(t, f) == 0)
    else:
        check(A, "multi-line GST bill created", False, f"{s} {b}")

    # Overpay is capped, never creates negative credit
    s, b, _ = call("POST", "/api/bills", t, {"farmerId": f, "method": "cash", "paidAmount": 999999,
                                              "items": [{"productId": p5, "quantity": 1, "unitPrice": 10}]})
    check(A, "paid more than total is capped at the total", s == 200 and Decimal(str(b["paidAmount"])) == Decimal(str(b["totalAmount"])) and Decimal(str(b["creditAmount"])) == 0, f"{s} {b and b.get('paidAmount')}")

    # Partial payment -> credit
    before = bal(t, f)
    s, b, _ = call("POST", "/api/bills", t, {"farmerId": f, "method": "cash", "paidAmount": 5,
                                              "items": [{"productId": p5, "quantity": 1, "unitPrice": 10}]})
    check(A, "partial payment: credit = total - paid, status partial", s == 200 and Decimal(str(b["creditAmount"])) == Decimal(str(b["totalAmount"])) - 5 and b["status"] == "partial", f"{s}")
    check(A, "farmer balance goes up by the credit", bal(t, f) == before + Decimal(str(b["creditAmount"])))

    # Invalid inputs -> 400, never 500
    invalid = [
        ({"farmerId": f, "method": "cash", "items": []}, "no items"),
        ({"farmerId": f, "method": "cash", "items": [{"productId": p5, "quantity": 0, "unitPrice": 10}]}, "zero quantity"),
        ({"farmerId": f, "method": "cash", "items": [{"productId": p5, "quantity": -1, "unitPrice": 10}]}, "negative quantity"),
        ({"farmerId": f, "method": "cash", "items": [{"productId": p5, "quantity": 1, "unitPrice": -10}]}, "negative price"),
        ({"farmerId": f, "method": "cash", "items": [{"productId": p5, "quantity": 1.23456, "unitPrice": 10}]}, "4+ decimal quantity"),
        ({"farmerId": f, "method": "cash", "items": [{"productId": p5, "quantity": 1, "unitPrice": 10000000000000}]}, "price beyond numeric(12,2)"),
        ({"farmerId": f, "method": "barter", "items": [{"productId": p5, "quantity": 1, "unitPrice": 10}]}, "unknown method"),
        ({"farmerId": f, "method": "cash", "paidAmount": -5, "items": [{"productId": p5, "quantity": 1, "unitPrice": 10}]}, "negative paid amount"),
    ]
    for body, label in invalid:
        s, b, _ = call("POST", "/api/bills", t, body)
        check(A, f"rejects {label} with 400", s == 400, f"got {s} {b}")

    # Oversell via duplicate lines (each line fits, together they don't)
    pd = product(t, name="Dup"); stock(t, pd, 5, price=10)
    s, b, _ = call("POST", "/api/bills", t, {"farmerId": f, "method": "cash", "items": [
        {"productId": pd, "quantity": 3, "unitPrice": 10}, {"productId": pd, "quantity": 3, "unitPrice": 10}]})
    check(A, "two lines of the same product can't oversell (3+3 of 5)", s == 409, f"got {s} {b}")
    check(A, "stock untouched after the refused bill", qty(t, pd) == 5, f"{qty(t, pd)}")

    # FIFO by expiry across batches + cancel restores exactly
    pf = product(t, name="FIFO")
    late = stock(t, pf, 10, expiry="2028-12-31T18:29:59Z", batch="LATE")
    early = stock(t, pf, 10, expiry="2027-06-30T18:29:59Z", batch="EARLY")
    s, b, _ = call("POST", "/api/bills", t, {"farmerId": f, "method": "credit", "items": [{"productId": pf, "quantity": 15, "unitPrice": 10}]})
    ok = s == 200
    check(A, "15 units across two batches accepted", ok, f"{s} {b}")
    if ok:
        batches = {bt["batchNo"]: Decimal(str(bt["quantity"])) for bt in next(p for p in call("GET", "/api/products", t)[1] if p["id"] == pf)["stockBatches"]}
        check(A, "earliest-expiry batch is used first (EARLY empty, LATE has 5)", batches.get("EARLY") == 0 and batches.get("LATE") == 5, f"{batches}")
        bid = b["id"]; bal_before_cancel = bal(t, f)
        s2, b2, _ = call("DELETE", f"/api/bills/{bid}", t)
        check(A, "cancel returns the bill with status cancelled", s2 == 200 and b2["status"] == "cancelled", f"{s2}")
        batches = {bt["batchNo"]: Decimal(str(bt["quantity"])) for bt in next(p for p in call("GET", "/api/products", t)[1] if p["id"] == pf)["stockBatches"]}
        check(A, "cancel puts stock back into the same batches", batches.get("EARLY") == 10 and batches.get("LATE") == 10, f"{batches}")
        check(A, "cancel removes the bill's udhari", bal(t, f) == bal_before_cancel - 150, f"{bal(t, f)}")
        s3, b3, _ = call("DELETE", f"/api/bills/{bid}", t)
        check(A, "cancelling twice -> 409", s3 == 409, f"{s3} {b3}")
        bills = call("GET", "/api/bills", t)[1]
        check(A, "cancelled bill stays in the list (serial kept)", any(x["id"] == bid and x["status"] == "cancelled" for x in bills))

    # Expired batch can't be sold, explicit or automatic
    pe = product(t, name="Expired")
    exp_batch = stock(t, pe, 10, expiry="2020-01-01T00:00:00Z")
    s, b, _ = call("POST", "/api/bills", t, {"farmerId": f, "method": "cash", "items": [{"productId": pe, "quantity": 1, "unitPrice": 10, "batchId": exp_batch}]})
    check(A, "explicit expired batch -> 409", s == 409, f"{s} {b}")
    s, b, _ = call("POST", "/api/bills", t, {"farmerId": f, "method": "cash", "items": [{"productId": pe, "quantity": 1, "unitPrice": 10}]})
    check(A, "only-expired stock -> 409 insufficient", s == 409, f"{s} {b}")
    s, b, _ = call("POST", "/api/bills", t, {"farmerId": f, "method": "cash", "items": [{"productId": p5, "quantity": 1, "unitPrice": 10, "batchId": exp_batch}]})
    check(A, "batch of another product -> 409/400", s in (400, 409), f"{s} {b}")

    # GST snapshot: changing the product later doesn't rewrite old bills
    s, b, _ = call("POST", "/api/bills", t, {"farmerId": f, "method": "cash", "items": [{"productId": p18, "quantity": 1, "unitPrice": 100}]})
    old_id = b["id"]
    call("PUT", f"/api/products/{p18}", t, {"name": "P18", "category": "fertilizer", "unit": "kg", "gstRate": 5})
    s, b, _ = call("GET", f"/api/bills/{old_id}", t)
    check(A, "old bill keeps its GST rate after the product changes", s == 200 and Decimal(str(b["items"][0]["gstRate"])) == 18 and Decimal(str(b["gstAmount"])) == 18, f"{b and b['items'][0]['gstRate']}")

    # Product in use can't be deleted; farmer with history can't be deleted
    s, b, _ = call("DELETE", f"/api/products/{p18}", t)
    check(A, "product with bills can't be deleted (409)", s == 409, f"{s}")
    s, b, _ = call("DELETE", f"/api/farmers/{f}", t)
    check(A, "farmer with history can't be deleted (409)", s == 409, f"{s}")


# ---------------------------------------------------------------- ledger
def ledger_probes():
    A = "ledger"
    d = dealer(); t = d["token"]; f = farmer(t)
    for amt, label in [(0, "zero"), (-10, "negative"), (1e13, "huge")]:
        s, b, _ = call("POST", "/api/ledger/payment", t, {"farmerId": f, "amount": amt})
        check(A, f"{label} amount rejected (400)", s == 400, f"{s} {b}")
    call("POST", "/api/ledger/credit", t, {"farmerId": f, "amount": 100})
    s, b, _ = call("POST", "/api/ledger/payment", t, {"farmerId": f, "amount": 150, "note": "advance"})
    check(A, "payment above balance allowed -> advance (balance -50)", s == 200 and bal(t, f) == -50, f"{bal(t, f)}")
    dash = call("GET", "/api/dashboard", t)[1]
    check(A, "dashboard outstanding ignores advances (0, not -50)", Decimal(str(dash["totalOutstanding"])) == 0, f"{dash['totalOutstanding']}")
    s, _, _ = call("DELETE", f"/api/ledger/{b['id']}", t)
    check(A, "deleting a manual payment reverts the balance", s == 200 and bal(t, f) == 100, f"{bal(t, f)}")
    st = call("GET", f"/api/farmers/{f}/statement", t)[1]
    run = Decimal(0); ok = True
    for e in st["entries"]:
        run += Decimal(str(e["amount"])) * (1 if e["type"] == "credit" else -1)
        ok &= Decimal(str(e["balanceAfter"])) == run
    check(A, "statement running balance matches entries and farmer balance", ok and run == bal(t, f), f"{run} vs {bal(t, f)}")


# ---------------------------------------------------------------- concurrency
def concurrency_probes():
    A = "concurrency"
    d = dealer(); t = d["token"]; f = farmer(t)
    p = product(t); stock(t, p, 10, price=10)

    def one_bill(_):
        return call("POST", "/api/bills", t, {"farmerId": f, "method": "cash", "items": [{"productId": p, "quantity": 1, "unitPrice": 10}]})[0]
    with cf.ThreadPoolExecutor(20) as ex:
        codes = list(ex.map(one_bill, range(20)))
    check(A, "20 parallel bills on 10 units: exactly 10 succeed", codes.count(200) == 10 and codes.count(409) == 10, f"{sorted(codes)}")
    check(A, "stock ends at exactly 0, never negative", qty(t, p) == 0, f"{qty(t, p)}")
    nos = [b["billNo"] for b in call("GET", "/api/bills", t)[1]]
    check(A, "bill numbers unique and gap-free", len(set(nos)) == len(nos) == 10 and sorted(nos) == [f"B-{i:04d}" for i in range(1, 11)], f"{sorted(nos)}")

    # parallel ledger entries on one farmer (lost-update check)
    f2 = farmer(t, "Busy", "9876500002")
    def pay(_):
        return call("POST", "/api/ledger/credit", t, {"farmerId": f2, "amount": 10})[0]
    with cf.ThreadPoolExecutor(25) as ex:
        codes = list(ex.map(pay, range(25)))
    b2 = bal(t, f2)
    check(A, "25 parallel ₹10 udhari entries -> balance exactly ₹250", codes.count(200) == 25 and b2 == 250, f"codes={set(codes)} balance={b2}")

    # bills and payments on the same farmer at the same time
    p2 = product(t, name="Mix"); stock(t, p2, 1000, price=10)
    f3 = farmer(t, "Mixed", "9876500003")
    def mixed(i):
        if i % 2:
            return call("POST", "/api/bills", t, {"farmerId": f3, "method": "credit", "items": [{"productId": p2, "quantity": 1, "unitPrice": 10}]})[0]
        return call("POST", "/api/ledger/payment", t, {"farmerId": f3, "amount": 10})[0]
    with cf.ThreadPoolExecutor(20) as ex:
        codes = list(ex.map(mixed, range(40)))
    b3 = bal(t, f3)
    check(A, "20 credit bills + 20 payments in parallel -> balance exactly ₹0", codes.count(200) == 40 and b3 == 0, f"codes={set(codes)} balance={b3}")

    # the same bill cancelled twice at once restores stock once
    p3 = product(t, name="Cancel"); stock(t, p3, 5, price=10)
    bid = call("POST", "/api/bills", t, {"farmerId": f, "method": "cash", "items": [{"productId": p3, "quantity": 5, "unitPrice": 10}]})[1]["id"]
    with cf.ThreadPoolExecutor(6) as ex:
        codes = list(ex.map(lambda _: call("DELETE", f"/api/bills/{bid}", t)[0], range(6)))
    check(A, "6 simultaneous cancels: one succeeds, stock restored once (5)", codes.count(200) == 1 and qty(t, p3) == 5, f"codes={sorted(codes)} stock={qty(t, p3)}")


# ---------------------------------------------------------------- tenancy + roles + subscription
def access_probes():
    A = "tenancy"
    a = dealer("ta"); b = dealer("tb")
    fa = farmer(a["token"]); pa = product(a["token"]); stock(a["token"], pa, 10)
    bill = call("POST", "/api/bills", a["token"], {"farmerId": fa, "method": "credit", "items": [{"productId": pa, "quantity": 1, "unitPrice": 10}]})[1]
    entry = call("POST", "/api/ledger/credit", a["token"], {"farmerId": fa, "amount": 5})[1]
    tb = b["token"]
    attempts = [
        ("GET", f"/api/farmers/{fa}", None), ("PUT", f"/api/farmers/{fa}", {"name": "X", "phone": "9876500009"}),
        ("DELETE", f"/api/farmers/{fa}", None), ("GET", f"/api/farmers/{fa}/statement", None),
        ("PUT", f"/api/products/{pa}", {"name": "X", "category": "seed"}), ("DELETE", f"/api/products/{pa}", None),
        ("POST", "/api/stock", {"productId": pa, "quantity": 1, "costPrice": 1, "sellingPrice": 1}),
        ("GET", f"/api/bills/{bill['id']}", None), ("DELETE", f"/api/bills/{bill['id']}", None),
        ("POST", "/api/bills", {"farmerId": fa, "method": "cash", "items": [{"productId": pa, "quantity": 1, "unitPrice": 1}]}),
        ("POST", "/api/ledger/payment", {"farmerId": fa, "amount": 1}), ("DELETE", f"/api/ledger/{entry['id']}", None),
    ]
    for m, path, body in attempts:
        s, _, _ = call(m, path, tb, body)
        check(A, f"dealer B {m} {path.split('/')[2]}… on A's data -> 404/403", s in (403, 404), f"got {s}")
    lists = {k: call("GET", f"/api/{k}", tb)[1] for k in ("farmers", "products", "bills", "ledger")}
    check(A, "dealer B's lists contain none of A's records", all(len(v) == 0 for v in lists.values()), f"{ {k: len(v) for k, v in lists.items()} }")
    check(A, "A's data untouched after B's attempts", bal(a["token"], fa) == 15 and qty(a["token"], pa) == 9)

    R = "roles"
    s, st, _ = call("POST", "/api/settings/staff", a["token"], {"name": "Staff", "email": f"st-{time.time()}@t.com", "password": "staffpass1"})
    s, lg, _ = call("POST", "/api/auth/login", body={"email": st["email"], "password": "staffpass1"})
    ts = lg["token"]
    allowed = [("POST", "/api/farmers", {"name": "ByStaff", "phone": "9876500010"}),
               ("POST", "/api/ledger/payment", {"farmerId": fa, "amount": 1}),
               ("POST", "/api/bills", {"farmerId": fa, "method": "cash", "items": [{"productId": pa, "quantity": 1, "unitPrice": 10}]})]
    for m, path, body in allowed:
        s, _, _ = call(m, path, ts, body)
        check(R, f"staff can {m} {path}", s == 200, f"got {s}")
    denied = [("DELETE", f"/api/farmers/{fa}"), ("DELETE", f"/api/products/{pa}"), ("DELETE", f"/api/bills/{bill['id']}"),
              ("DELETE", f"/api/ledger/{entry['id']}"), ("PUT", "/api/settings/dealer"), ("POST", "/api/settings/staff"),
              ("POST", "/api/payment/create-order")]
    for m, path in denied:
        s, _, _ = call(m, path, ts, {"shopName": "x", "name": "x", "email": "e@e.com", "password": "password1"})
        check(R, f"staff can't {m} {path}", s == 403, f"got {s}")

    S = "subscription"
    e = dealer("exp"); te = e["token"]; fe = farmer(te)
    # expire the trial through the DB-independent path: time travel isn't available, so use the
    # documented test hook only if present; otherwise skip with a note.
    return e, fe


def subscription_probes(expired_token, fid):
    S = "subscription"
    te = expired_token
    reads = ["/api/farmers", "/api/products", "/api/bills", "/api/ledger", "/api/dashboard", "/api/settings/dealer"]
    for r in reads:
        s, _, _ = call("GET", r, te)
        check(S, f"expired plan can still read {r}", s == 200, f"got {s}")
    writes = [("POST", "/api/farmers", {"name": "N", "phone": "9876500020"}), ("POST", "/api/ledger/payment", {"farmerId": fid, "amount": 1}),
              ("POST", "/api/products", {"name": "N", "category": "seed"}), ("PUT", "/api/settings/dealer", {"shopName": "N"})]
    for m, path, body in writes:
        s, b, _ = call(m, path, te, body)
        check(S, f"expired plan blocked: {m} {path} -> 402", s == 402 and b.get("error") == "subscription_expired", f"got {s}")
    s, _, _ = call("POST", "/api/payment/create-order", te)
    check(S, "expired plan can still start a payment", s in (200, 502, 503), f"got {s}")
    s, _, _ = call("PUT", "/api/auth/password", te, {"currentPassword": "secret1234", "newPassword": "secret12345"})
    check(S, "expired plan can still change password", s == 200, f"got {s}")


# ---------------------------------------------------------------- hygiene, webhooks, errors, headers
def hygiene_probes():
    A = "input"
    d = dealer(); t = d["token"]
    xss = '<script>alert(1)</script><img src=x onerror=alert(2)>'
    s, b, _ = call("POST", "/api/farmers", t, {"name": xss, "phone": "9876500030", "village": "' OR 1=1 --"})
    check(A, "script/SQL-looking text stored as plain text (no 500)", s == 200 and b["name"] == xss, f"{s}")
    s, b, _ = call("POST", "/api/farmers", t, {"name": "रामेश्वर सिंह चौहान", "phone": "+91 98765 00031", "village": "पुरानी बाजार"})
    check(A, "Hindi names round-trip; +91 phone normalised", s == 200 and b["name"] == "रामेश्वर सिंह चौहान" and b["phone"] == "9876500031", f"{s} {b}")
    s, b, _ = call("POST", "/api/farmers", t, {"name": "N" * 121, "phone": "9876500032"})
    check(A, "121-char farmer name -> 400", s == 400, f"{s}")
    s, b, _ = call("POST", "/api/farmers", t, raw=b'{"name": "x", "phone": ')
    check(A, "malformed JSON -> 400 bad_request, no internals", s == 400 and b.get("error") == "bad_request" and "message" not in b, f"{s} {b}")
    big = json.dumps({"name": "x" * 3_000_000, "phone": "9876500033"}).encode()
    s, b, _ = call("POST", "/api/farmers", t, raw=big)
    check(A, "3 MB request body rejected, not stored", s in (400, 413), f"{s}")
    s, b, _ = call("GET", "/api/does-not-exist", t)
    check(A, "unknown route -> 404 JSON without stack trace", s == 404 and "trace" not in str(b) and "Exception" not in str(b), f"{s} {str(b)[:80]}")
    s, b, _ = call("PATCH", "/api/farmers", t, {})
    check(A, "wrong HTTP method -> 405, no internals", s == 405 and "Exception" not in str(b), f"{s} {str(b)[:80]}")
    s, b, _ = call("GET", "/api/farmers/not-a-uuid", t)
    check(A, "random id -> 404", s == 404, f"{s}")

    W = "webhook"
    payload = lambda oid: json.dumps({"event": "order.paid", "payload": {"payment": {"entity": {"id": "pay_x", "order_id": oid}}}}).encode()
    sig = lambda raw: hmac.new(WEBHOOK_SECRET.encode(), raw, hashlib.sha256).hexdigest()
    raw = payload("order_unknown")
    s, _, _ = call("POST", "/api/payment/webhook", raw=raw, headers={"X-Razorpay-Signature": "bad"})
    check(W, "bad signature -> 400", s == 400, f"{s}")
    s, _, _ = call("POST", "/api/payment/webhook", raw=raw)
    check(W, "missing signature -> 400", s == 400, f"{s}")
    s, _, _ = call("POST", "/api/payment/webhook", raw=raw, headers={"X-Razorpay-Signature": sig(raw)})
    check(W, "valid signature, unknown order -> 200 (ignored, Razorpay stops retrying)", s == 200, f"{s}")
    junk = b"not json"
    s, _, _ = call("POST", "/api/payment/webhook", raw=junk, headers={"X-Razorpay-Signature": sig(junk)})
    check(W, "signed but malformed body -> 4xx, not 500", 400 <= s < 500 or s == 200, f"{s}")

    H = "headers"
    s, _, h = call("GET", "/actuator/health")
    hl = {k.lower(): v for k, v in h.items()}
    check(H, "nosniff", hl.get("x-content-type-options") == "nosniff")
    check(H, "frame deny", hl.get("x-frame-options", "").upper() == "DENY", hl.get("x-frame-options"))
    check(H, "referrer policy", "referrer-policy" in hl)
    s, _, h = call("OPTIONS", "/api/farmers", headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "GET"})
    check(H, "CORS refuses an unknown origin", "access-control-allow-origin" not in {k.lower() for k in h}, f"{s} {h.get('Access-Control-Allow-Origin')}")
    s, _, h = call("OPTIONS", "/api/farmers", headers={"Origin": "http://127.0.0.1:5501", "Access-Control-Request-Method": "GET"})
    check(H, "CORS allows the configured web origin", {k.lower(): v for k, v in h.items()}.get("access-control-allow-origin") == "http://127.0.0.1:5501", f"{s}")
    for path in ("/swagger-ui/index.html", "/v3/api-docs", "/h2-console", "/actuator/env", "/actuator/heapdump"):
        s, _, _ = call("GET", path)
        check(H, f"{path} not exposed in prod", s in (401, 403, 404), f"got {s}")


def expire_dealer_in_db(dealer_id):
    """Optional: --pg-container NAME --pg-db DB expires the probe dealer via docker+psql, so the
    subscription probes run in the same pass. Without it they are skipped (and listed)."""
    if "--pg-container" not in sys.argv:
        return False
    import subprocess
    container = sys.argv[sys.argv.index("--pg-container") + 1]
    db = sys.argv[sys.argv.index("--pg-db") + 1] if "--pg-db" in sys.argv else "agridesk"
    if not all(c.isalnum() or c == "-" for c in dealer_id):
        raise ValueError("unexpected dealer id")
    sql = f"UPDATE dealers SET trial_ends_at = now() - interval '1 day' WHERE id = '{dealer_id}'"
    subprocess.run(["docker", "exec", container, "psql", "-U", "postgres", "-d", db, "-qc", sql], check=True)
    return True


def main():
    print(f"Deep validation against {BASE}\n")
    for fn in (auth_probes, billing_probes, ledger_probes, concurrency_probes):
        print(f"== {fn.__name__}")
        fn()
    print("== access_probes")
    expired = access_probes()
    print("== hygiene_probes")
    hygiene_probes()
    print("== subscription_probes")
    if expire_dealer_in_db(expired[0]["dealerId"]):
        subscription_probes(expired[0]["token"], expired[1])
    else:
        print("  [SKIP] pass --pg-container <name> --pg-db <db> to expire a dealer and run these")
    return expired


if __name__ == "__main__":
    main()
    fails = [r for r in results if not r[2]]
    print(f"\nTOTAL {len(results)}  PASSED {len(results) - len(fails)}  FAILED {len(fails)}")
    for a, n, _, dt in fails:
        print(f"  FAIL {a}: {n}  -- {dt}")
    sys.exit(1 if fails else 0)
