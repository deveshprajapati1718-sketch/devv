"""End-to-end test against a RUNNING app + migrated, seeded database (see docs/TESTING.md).
   BASE=http://localhost:3000 DIRECT_URL=<owner/superuser url> python3 tests/e2e.py"""
import json, os, random, urllib.request, urllib.error, http.cookiejar
B = os.environ.get("BASE", "http://localhost:3000"); sfx = "%06x" % random.randrange(16**6)
EA, EB, EC, ED, EZ = (f"{n}{sfx}@e2e.test" for n in ("alice", "bob", "chef", "evil", "zed"))
class C:
    def __init__(s): s.j = http.cookiejar.CookieJar(); s.o = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(s.j))
    def call(s, m, path, body=None, _retry=True):
        st, d = s._call(m, path, body)
        if st == 429 and _retry:  # the rate limiter is doing its job; wait out the window and retry once
            import time; time.sleep(62); st, d = s._call(m, path, body)
        return st, d
    def _call(s, m, path, body=None):
        r = urllib.request.Request(B + path, method=m, data=json.dumps(body).encode() if body is not None else None, headers={"Content-Type": "application/json"})
        try: x = s.o.open(r, timeout=60); return x.status, json.loads(x.read() or b"{}")
        except urllib.error.HTTPError as e:
            try: return e.code, json.loads(e.read() or b"{}")
            except Exception: return e.code, {}
res = []
def check(name, cond, extra=""):
    res.append(cond); print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  -> {extra}"))
A, Bc = C(), C()
st, d = A.call("POST", "/api/auth/register", {"restaurantName": f"Cafe Alpha {sfx}", "name": "Alice", "email": EA, "password": "correct-horse-1"}); check("register A", st == 200, (st, d))
st, d = Bc.call("POST", "/api/auth/register", {"restaurantName": f"Cafe Beta {sfx}", "name": "Bob", "email": EB, "password": "correct-horse-2"}); check("register B", st == 200, (st, d))
check("duplicate email rejected", A.call("POST", "/api/auth/register", {"restaurantName": "Xx Cafe", "name": "Al", "email": EA, "password": "correct-horse-1"})[0] == 409)
check("short password rejected", C().call("POST", "/api/auth/register", {"restaurantName": "Y", "name": "Zed", "email": EZ, "password": "short"})[0] == 400)
check("bad login rejected", C().call("POST", "/api/auth/login", {"email": EA, "password": "nope"})[0] == 401)
check("login works", C().call("POST", "/api/auth/login", {"email": EA, "password": "correct-horse-1"})[0] == 200)
# menu
st, cat = A.call("POST", "/api/menu", {"kind": "category", "name": "Mains"}); check("create category", st == 201, (st, cat))
st, item = A.call("POST", "/api/menu", {"kind": "item", "categoryId": cat["id"], "name": "Paneer Tikka", "price": 20000, "isVeg": True}); check("create menu item", st == 201, (st, item))
st, m = A.call("GET", "/api/menu"); check("A sees own menu", st == 200 and len(m["categories"]) == 1 and len(m["categories"][0]["items"]) == 1)
st, mb = Bc.call("GET", "/api/menu"); check("ISOLATION: B sees none of A's menu", st == 200 and mb["categories"] == [], mb)
st, x = Bc.call("POST", "/api/menu", {"kind": "item", "categoryId": cat["id"], "name": "Hack", "price": 1, "isVeg": True}); check("ISOLATION: B cannot add item to A's category", st == 404, (st, x))
# inventory + purchasing
A.call("POST", "/api/inventory", {"kind": "ingredient", "name": "Paneer", "unit": "g", "reorderLevel": 100})
st, inv = A.call("GET", "/api/inventory"); ing = inv["ingredients"][0]["id"]
check("recipe line", A.call("POST", "/api/inventory", {"kind": "recipeLine", "menuItemId": item["id"], "ingredientId": ing, "qty": 100})[0] == 200)
A.call("POST", "/api/purchasing", {"kind": "supplier", "name": "Dairy Co"}); st, p = A.call("GET", "/api/purchasing"); sup = p["suppliers"][0]["id"]
check("create PO", A.call("POST", "/api/purchasing", {"kind": "po", "supplierId": sup, "lines": [{"ingredientId": ing, "qty": 1000, "lineTotal": 50000}]})[0] == 200)
st, p = A.call("GET", "/api/purchasing"); po = p["orders"][0]["id"]
check("receive PO", A.call("POST", "/api/purchasing", {"kind": "receive", "id": po})[0] == 200)
check("receive PO twice is refused", A.call("POST", "/api/purchasing", {"kind": "receive", "id": po})[0] == 400)
st, inv = A.call("GET", "/api/inventory"); check("stock = 1000 after receiving", inv["ingredients"][0]["stock"] == 1000, inv["ingredients"][0])
# customer + order
A.call("POST", "/api/customers", {"name": "Carol", "phone": "9999999999"}); st, cu = A.call("GET", "/api/customers"); cid = cu["customers"][0]["id"]
st, o = A.call("POST", "/api/orders", {"type": "TAKEAWAY", "customerId": cid, "items": [{"menuItemId": item["id"], "qty": 2}]}); check("place order", st == 201 and o["subtotal"] == 40000 and o["number"] == 1, (st, o))
st, ob = Bc.call("GET", "/api/orders"); check("ISOLATION: B sees no orders", ob["orders"] == [])
check("ISOLATION: B cannot change A's order", Bc.call("PATCH", f"/api/orders/{o['id']}", {"status": "PREPARING"})[0] == 409)
check("client-sent price ignored (unknown item rejected)", A.call("POST", "/api/orders", {"type": "TAKEAWAY", "items": [{"menuItemId": "nope", "qty": 1}]})[0] == 400)
check("skip a step is refused", A.call("PATCH", f"/api/orders/{o['id']}", {"status": "READY"})[0] == 409)
for s_ in ["PREPARING", "READY", "COMPLETED"]: check(f"order -> {s_}", A.call("PATCH", f"/api/orders/{o['id']}", {"status": s_})[0] == 200)
check("complete twice is refused (no double deduction)", A.call("PATCH", f"/api/orders/{o['id']}", {"status": "COMPLETED"})[0] == 409)
st, inv = A.call("GET", "/api/inventory"); check("stock deducted once: 1000 - 2x100 = 800", inv["ingredients"][0]["stock"] == 800, inv["ingredients"][0]["stock"])
st, cu = A.call("GET", "/api/customers"); check("loyalty points earned on completion", cu["customers"][0]["points"] == 4 and cu["customers"][0]["_count"]["orders"] == 1, cu["customers"][0])
st, o2 = A.call("POST", "/api/orders", {"type": "TAKEAWAY", "items": [{"menuItemId": item["id"], "qty": 1}]}); check("second order numbered 2", o2.get("number") == 2, o2)
st, pay = A.call("POST", f"/api/orders/{o['id']}/pay", {"method": "CASH", "amount": 40000}); check("record payment", st == 200 and pay["remaining"] == 0, (st, pay))
check("overpayment refused", A.call("POST", f"/api/orders/{o['id']}/pay", {"method": "CASH", "amount": 1})[0] == 400)
# reports
st, an = A.call("GET", "/api/analytics"); check("analytics reflect real order", st == 200 and an["ordersToday"] == 1 and an["revenueToday"] == 40000, an)
st, fin = A.call("GET", "/api/finance?days=30"); check("finance: sales, COGS estimate (50000/1000g*200g=10000)", st == 200 and fin["subtotal"] == 40000 and fin["cogsEstimate"] == 10000, fin)
# staff + roles
st, x = A.call("POST", "/api/staff", {"kind": "add", "name": "Chef Charlie", "email": EC, "password": "chef-password-1", "role": "CHEF"}); check("owner adds chef", st == 201, (st, x))
Ch = C(); Ch.call("POST", "/api/auth/login", {"email": EC, "password": "chef-password-1"})
check("chef can read orders", Ch.call("GET", "/api/orders")[0] == 200)
check("chef cannot take payments", Ch.call("POST", f"/api/orders/{o2['id']}/pay", {"method": "CASH", "amount": 100})[0] == 403)
check("chef cannot view finance", Ch.call("GET", "/api/finance")[0] == 403)
check("chef cannot add staff", Ch.call("POST", "/api/staff", {"kind": "add", "name": "Eve Evil", "email": ED, "password": "evil-password-1", "role": "MANAGER"})[0] == 403)
check("unauthenticated API call refused", C().call("GET", "/api/orders")[0] == 401)
# tables + public ordering
A.call("POST", "/api/tables", {"kind": "table", "label": "T1", "seats": 4}); st, tb = A.call("GET", "/api/tables"); slug = tb["slug"]
st, pm = C().call("GET", f"/api/public/{slug}/menu"); check("public menu (no login)", st == 200 and pm["categories"][0]["items"][0]["name"] == "Paneer Tikka", (st, pm))
st, po_ = C().call("POST", f"/api/public/{slug}/order", {"type": "DINE_IN", "tableLabel": "T1", "name": "Guest", "phone": "8888888888", "items": [{"menuItemId": item["id"], "qty": 1}]}); check("guest places dine-in order", st == 201 and len(po_["token"]) == 32, (st, po_))
check("guest order without valid table refused", C().call("POST", f"/api/public/{slug}/order", {"type": "DINE_IN", "tableLabel": "ZZ", "name": "Guest", "phone": "8888888888", "items": [{"menuItemId": item["id"], "qty": 1}]})[0] == 400)
st, tr = C().call("GET", f"/api/public/{slug}/track?token={po_['token']}"); check("guest tracks order", st == 200 and tr["status"] == "NEW", (st, tr))
check("tracking needs the secret token", C().call("GET", f"/api/public/{slug}/track?token={'0'*32}")[0] == 404)
st, kd = A.call("GET", "/api/orders"); check("guest order shows in kitchen with table note", any("Table T1" in (x.get("note") or "") for x in kd["orders"]), kd)
# delivery + branches
A.call("POST", "/api/delivery", {"kind": "zone", "name": "Near", "fee": 3000}); st, dv = A.call("GET", "/api/delivery"); zid = dv["zones"][0]["id"]
st, dord = A.call("POST", "/api/orders", {"type": "DELIVERY", "deliveryAddress": "12 Main St", "zoneId": zid, "items": [{"menuItemId": item["id"], "qty": 1}]}); check("delivery order adds zone fee (20000+3000)", st == 201 and dord["total"] == 23000, (st, dord))
check("delivery without address refused", A.call("POST", "/api/orders", {"type": "DELIVERY", "items": [{"menuItemId": item["id"], "qty": 1}]})[0] == 400)
st, br = A.call("POST", "/api/branches", {"kind": "branch", "name": "Second"}); check("plan limit: Starter allows 1 branch", st == 400, (st, br))
# settings, coupons, service charge, refunds, split payments
check("owner sets 5% tax + 10% dine-in service charge", A.call("POST", "/api/settings", {"taxRateBp": 500, "serviceChargeBp": 1000, "pointsPer": 10000})[0] == 200)
check("chef cannot change settings", Ch.call("POST", "/api/settings", {"taxRateBp": 0, "serviceChargeBp": 0, "pointsPer": 1})[0] == 403)
check("chef cannot create coupons", Ch.call("POST", "/api/coupons", {"kind": "create", "code": "HACK", "type": "PERCENT", "value": 99})[0] == 403)
check("create 10% coupon", A.call("POST", "/api/coupons", {"kind": "create", "code": "save10", "type": "PERCENT", "value": 10})[0] == 201)
check("duplicate coupon code refused", A.call("POST", "/api/coupons", {"kind": "create", "code": "SAVE10", "type": "PERCENT", "value": 5})[0] == 409)
check("percent coupon over 100 refused", A.call("POST", "/api/coupons", {"kind": "create", "code": "BIG", "type": "PERCENT", "value": 150})[0] == 400)
st, co = A.call("POST", "/api/orders", {"type": "DINE_IN", "couponCode": "Save10", "items": [{"menuItemId": item["id"], "qty": 2}]})
check("coupon math: 40000 -10% = 36000 +5% tax 1800 +10% service 3600 = 41400", st == 201 and co["discount"] == 4000 and co["tax"] == 1800 and co["serviceCharge"] == 3600 and co["total"] == 41400, co)
check("unknown coupon refused", A.call("POST", "/api/orders", {"type": "TAKEAWAY", "couponCode": "NOPE", "items": [{"menuItemId": item["id"], "qty": 1}]})[0] == 400)
st, to = A.call("POST", "/api/orders", {"type": "TAKEAWAY", "items": [{"menuItemId": item["id"], "qty": 1}]}); check("takeaway has tax but no service charge (20000+1000)", to.get("total") == 21000 and to.get("serviceCharge") == 0, to)
st, x = A.call("POST", f"/api/orders/{co['id']}/pay", {"method": "CASH", "amount": 20000}); check("split payment 1 of 2 leaves 21400", st == 200 and x["remaining"] == 21400, x)
st, x = A.call("POST", f"/api/orders/{co['id']}/pay", {"method": "UPI", "amount": 21400}); check("split payment 2 of 2 settles in full", st == 200 and x["remaining"] == 0, x)
check("refund before any payment refused", A.call("POST", f"/api/orders/{to['id']}/refund", {"amount": 100, "reason": "test"})[0] == 400)
check("chef cannot refund", Ch.call("POST", f"/api/orders/{co['id']}/refund", {"amount": 100, "reason": "test"})[0] == 403)
check("refund needs a reason", A.call("POST", f"/api/orders/{co['id']}/refund", {"amount": 100})[0] == 400)
st, x = A.call("POST", f"/api/orders/{co['id']}/refund", {"amount": 1000, "reason": "cold food"}); check("partial refund ok", st == 201 and x["refundableLeft"] == 40400, (st, x))
check("refund beyond amount paid refused", A.call("POST", f"/api/orders/{co['id']}/refund", {"amount": 40401, "reason": "too much"})[0] == 400)
check("B cannot refund A's order", Bc.call("POST", f"/api/orders/{co['id']}/refund", {"amount": 100, "reason": "x y z"})[0] in (400, 402, 403))
st, fin = A.call("GET", "/api/finance?days=30"); check("finance shows refunds total 1000", st == 200 and fin["refundsTotal"] == 1000, fin.get("refundsTotal"))
# receipt data, cash register shift, menu CSV import/export
st, rc = A.call("GET", f"/api/orders/{co['id']}"); check("receipt data: items, total, payments, refunds", st == 200 and rc["total"] == 41400 and sum(p["amount"] for p in rc["payments"]) == 41400 and sum(r["amount"] for r in rc["refunds"]) == 1000 and rc["items"][0]["name"] == "Paneer Tikka", (st, rc.get("total")))
check("ISOLATION: B cannot read A's receipt", Bc.call("GET", f"/api/orders/{co['id']}")[0] in (404, 402))
check("chef cannot open register", Ch.call("POST", "/api/register", {"kind": "open", "openingCash": 1})[0] == 403)
check("open shift with float 10000", A.call("POST", "/api/register", {"kind": "open", "openingCash": 10000})[0] == 200)
check("second open refused", A.call("POST", "/api/register", {"kind": "open", "openingCash": 5})[0] == 400)
A.call("POST", f"/api/orders/{to['id']}/pay", {"method": "CASH", "amount": 5000}); A.call("POST", f"/api/orders/{to['id']}/pay", {"method": "UPI", "amount": 3000})
check("cash refund during shift", A.call("POST", f"/api/orders/{co['id']}/refund", {"method": "CASH", "amount": 500, "reason": "spilled drink"})[0] == 201)
st, rg = A.call("GET", "/api/register"); check("live expected cash = 10000 + 5000 - 500 = 14500 (UPI excluded)", st == 200 and rg["open"]["expectedCash"] == 14500 and rg["open"]["byMethod"] == {"CASH": 5000, "UPI": 3000}, rg.get("open"))
st, cl = A.call("POST", "/api/register", {"kind": "close", "countedCash": 14000}); check("close: variance = counted - expected = -500", st == 200 and cl["expectedCash"] == 14500 and cl["variance"] == -500, (st, cl))
check("close with no open shift refused", A.call("POST", "/api/register", {"kind": "close", "countedCash": 1})[0] == 400)
st, rg = A.call("GET", "/api/register"); check("shift history keeps the closed shift", rg["open"] is None and rg["history"][0]["expectedCash"] == 14500 and rg["history"][0]["countedCash"] == 14000, rg)
csv = 'category,name,price,veg,description\nStarters,Samosa,45.50,yes,"Crispy, hot"\nStarters,Chicken Wings,120,no,\nMains,Paneer Tikka,210.00,yes,updated\nMains,=HYPERLINK(1),5,yes,\n'
st, im = A.call("POST", "/api/menu/import", {"csv": csv}); check("import: 3 new + 1 update", st == 200 and im == {"created": 3, "updated": 1}, (st, im))
st, m = A.call("GET", "/api/menu"); pt = [i for c in m["categories"] for i in c["items"] if i["name"] == "Paneer Tikka"][0]; check("import updated existing price to 21000", pt["price"] == 21000, pt)
st, im = A.call("POST", "/api/menu/import", {"csv": 'category,name,price\nMains,Bad,abc\nMains,Good,5\n'}); st2, m2 = A.call("GET", "/api/menu"); n2 = sum(len(c["items"]) for c in m2["categories"]); check("bad row: nothing imported, error names line 2", st == 400 and im["errors"][0]["line"] == 2 and not any(i["name"] == "Good" for c in m2["categories"] for i in c["items"]), (st, im))
check("chef cannot import menu", Ch.call("POST", "/api/menu/import", {"csv": csv})[0] == 403)
ex = A.o.open(urllib.request.Request(B + "/api/menu/export")); txt = ex.read().decode()
check("export is CSV with menu rows", ex.status == 200 and "text/csv" in ex.headers["Content-Type"] and "Samosa" in txt and "Paneer Tikka" in txt, txt[:80])
check("export neutralises formula injection", "'=HYPERLINK(1)" in txt and ",=HYPERLINK" not in txt, txt)
# suspension / lapse takes effect immediately
import subprocess
def sql(q): return subprocess.run(["psql", os.environ["DIRECT_URL"], "-tAc", q.replace("SFX", sfx)], capture_output=True, text=True).stdout.strip()
sql("UPDATE \"Subscription\" SET \"trialEndsAt\"=now()-interval '1 day' WHERE \"restaurantId\" IN (SELECT id FROM \"Restaurant\" WHERE slug LIKE 'cafe-beta-SFX%')")
check("lapsed trial: B blocked with 402", Bc.call("GET", "/api/orders")[0] == 402)
check("lapsed trial does not affect A", A.call("GET", "/api/orders")[0] == 200)
sql("UPDATE \"Restaurant\" SET status='SUSPENDED' WHERE slug LIKE 'cafe-alpha-SFX%'")
check("suspended: A blocked immediately even with valid cookie", A.call("GET", "/api/orders")[0] == 403)
check("suspended: public ordering closed", C().call("GET", f"/api/public/{slug}/menu")[0] == 404)
print(f"\n{sum(res)}/{len(res)} passed"); raise SystemExit(0 if all(res) else 1)
