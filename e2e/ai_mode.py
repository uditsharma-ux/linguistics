import os
import json,re
from playwright.sync_api import sync_playwright
S="/tmp/linguistics-e2e"; os.makedirs(S,exist_ok=True)
BASE="http://127.0.0.1:4173"
res=[]
def check(n,c,x=""): res.append(c); print(("PASS " if c else "FAIL ")+n+(" "+str(x)[:300] if not c else ""))
mode={"outfit":"valid"}
def price(c): m=re.search(r"₹([\d,]+)",c["specifications"]); return int(m.group(1).replace(",","")) if m else 0
def handler(route):
    url=route.request.url; act=url.rsplit("/",1)[1]
    J=lambda code,obj: route.fulfill(status=code,content_type="application/json",body=json.dumps(obj))
    if act=="status": return J(200,{"ai":True})
    if act=="analyze":
        return J(200,{"context":{"occasion":"evening","mood":"minimal","bodyType":None,"season":None,"formality":"smart-casual","colorPreferences":["noir"],"constraints":["under ₹9,000"],"summary":"Evening · Minimal"}})
    if act=="outfit":
        body=route.request.post_data_json
        if mode["outfit"]=="error": return J(500,{"error":{"code":"api_error","message":"boom","retryable":True}})
        w=body["wardrobe"]
        if mode["outfit"]=="invalid":
            g=[{"id":"g-does-not-exist","type":"Top","name":"Phantom","specifications":"","why":"x"}]
        else:
            pick=[min([c for c in w if c["type"]==t],key=price) for t in ("Top","Bottom","Footwear")]
            for c in pick: c["why"]="Chosen by the mock model for "+c["name"]
            g=pick
        return J(200,{"outfit":{"id":"o1","category":"Evening","title":"Mock Claude Look","description":"A calm evening outfit.","garments":g,"rationale":"Mock rationale: everything stays in the noir palette."}})
    return J(404,{})
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={"width":1440,"height":900}); pg=c.new_page()
    pg.route("**/api/styling/*",handler)
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(BASE+"/atelier"); pg.evaluate("localStorage.clear()"); pg.reload(wait_until="networkidle"); pg.wait_for_timeout(700)
    check("banner says Claude connected","Claude helps interpret" in pg.locator('[data-testid=mode-status]').text_content())
    def say(t): pg.fill('#studio-input',t); pg.keyboard.press("Enter"); pg.wait_for_timeout(900)
    say("Dinner on Saturday, under ₹10,000")
    log=pg.locator('[role=log]').inner_text(); look=pg.locator('section[aria-label="Your look"]').inner_text()
    check("chat badge Claude-assisted","Claude-assisted" in log,log[-200:])
    check("look badge + Claude title + per-piece why","Claude-assisted" in look and "Mock Claude Look" in look and "Claude: Chosen by the mock model" in look,look[:300])
    pg.screenshot(path=f"{S}/ai-1-claude-look.png")
    mode["outfit"]="invalid"; say("Dinner on Saturday, under ₹9,000")
    log=pg.locator('[role=log]').inner_text()
    check("invalid Claude pick rejected, falls back to rules","rejected" in log and "Showing the rule-based look instead" in log,log[-300:])
    check("fallback look is Rule-based",pg.locator('section[aria-label="Your look"]').inner_text().startswith("Rule-based"))
    mode["outfit"]="error"; say("Dinner on Saturday, under ₹9,500")
    check("API error falls back honestly","could not help just now" in pg.locator('[role=log]').inner_text())
    mode["outfit"]="valid"; say("something for a gallery opening")
    log=pg.locator('[role=log]').inner_text()
    check("unknown phrasing interpreted via Claude analyze","Claude-assisted" in log.split("something for a gallery opening")[-1],log[-300:])
    pg.screenshot(path=f"{S}/ai-2-fallbacks.png")
    # edit stays rule-based
    say("make it cheaper"); pg.wait_for_timeout(1500); tail=pg.locator("[role=log]").inner_text().split("make it cheaper\n")[-1]; check("edits are labelled Rule-based even in AI mode","Rule-based" in tail, tail)
    check("no page errors",not errs,errs)
    b.close()
print(sum(res),"/",len(res))
