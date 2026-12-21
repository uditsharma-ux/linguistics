"""Regression journey: hero prompt is consumed once; explicit garment requirements; saved look persistence.
Usage: python3 e2e/regression.py [BASE_URL]   (default http://127.0.0.1:5173)"""
import sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5173"
PROMPT = "Dinner in Delhi, black trousers, under ₹10,000"
res = []
def check(n, c, x=""):
    res.append(bool(c)); print(("PASS " if c else "FAIL ") + n + ("" if c or not x else " | " + str(x)))
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_context(viewport={"width": 1440, "height": 900}).new_page()
    pg.goto(BASE + "/"); pg.evaluate("localStorage.clear(); sessionStorage.clear()"); pg.reload(wait_until="networkidle")
    pg.locator("#hero-prompt").fill(PROMPT); pg.locator("#hero-prompt").press("Enter")
    pg.wait_for_url("**/atelier"); pg.wait_for_selector('[role=log]'); pg.wait_for_timeout(1200)
    users = lambda: pg.locator('[role=log]').inner_text().count("Dinner in Delhi, black trousers")
    log = lambda: pg.locator('[role=log]').inner_text()
    check("hero prompt sent once", users() == 1, users())
    msgs = lambda: len(pg.evaluate("JSON.parse(localStorage.getItem('linguistics-studio-v1')).state.messages"))
    n0 = msgs()
    check("router state cleared after consumption", pg.evaluate("history.state && history.state.usr") in (None, {}), pg.evaluate("JSON.stringify(history.state)"))
    for i in range(5):
        pg.reload(wait_until="networkidle"); pg.wait_for_timeout(700)
        check(f"reload {i+1}: no duplicate (messages={msgs()})", users() == 1 and msgs() == n0)
    pg.goto(BASE + "/"); pg.go_back(); pg.wait_for_timeout(700)
    check("back navigation: no duplicate", users() == 1 and msgs() == n0)
    t = log()
    check("says black trousers are unavailable", "do not have black trousers" in t)
    check("offers closest as a proposal, not as black", "proposal, not as black trousers" in t and "Pleated Wide Trousers" in t)
    check("offers approval chips", pg.get_by_role("button", name="Keep the Pleated Wide Trousers").count() >= 1)
    look = pg.locator('section[aria-label="Your look"]').inner_text()
    check("look shows charcoal trousers, labelled as such", "Charcoal" in look or "charcoal" in look.lower())
    pg.get_by_role("button", name="Keep the Pleated Wide Trousers").first.click(); pg.wait_for_timeout(500)
    check("approving locks the piece", "Locked" in log() or pg.get_by_role("button", name="Unlock", exact=False).count() >= 1)
    # explicit exact constraint
    pg.locator('#studio-input').fill("Dinner, white shirt, under ₹12,000"); pg.keyboard.press("Enter"); pg.wait_for_timeout(700)
    check("exact match used", "using the Poplin Shirt" in log() or "Poplin Shirt" in pg.locator('section[aria-label="Your look"]').inner_text())
    # save + persist
    pg.locator('#save-name').fill("Regression look"); pg.get_by_role("button", name="Save look").click(); pg.wait_for_timeout(400)
    for _ in range(2): pg.reload(wait_until="networkidle"); pg.wait_for_timeout(600)
    check("saved look persists across reloads", "Regression look" in pg.locator('section[aria-label="Saved looks"]').inner_text())
    check("conversation still not duplicated", users() == 1)
    b.close()
print(f"{sum(res)}/{len(res)}"); sys.exit(0 if all(res) else 1)
