import sys, io, struct, zlib
from playwright.sync_api import sync_playwright
S="/tmp/linguistics-e2e"
import os; os.makedirs(S,exist_ok=True)
BASE="http://127.0.0.1:4173"
mobile = len(sys.argv)>1 and sys.argv[1]=="m"
W,H=(390,844) if mobile else (1440,900)
results=[]
def check(name,cond,extra=""):
    results.append((name,bool(cond))); print(("PASS " if cond else "FAIL ")+name+(" "+str(extra) if extra and not cond else ""))
def png(path):
    w=h=64
    raw=b''.join(b'\x00'+bytes([40,60,160]*w) for _ in range(h))
    def ch(t,d): c=struct.pack('>I',len(d))+t+d; return c+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    open(path,'wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+ch(b'IDAT',zlib.compress(raw))+ch(b'IEND',b''))
png(S+"/own.png")
def total(pg):
    t=pg.locator('section[aria-label="Your look"]').inner_text()
    import re
    m=re.search(r"₹([\d,]+) of ₹([\d,]+)",t); return (int(m.group(1).replace(',','')),int(m.group(2).replace(',',''))) if m else None
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={"width":W,"height":H}); pg=c.new_page()
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("console",lambda m: errs.append(m.text) if m.type=="error" else None)
    pg.goto(BASE+"/atelier"); pg.evaluate("localStorage.clear()"); pg.reload(wait_until="networkidle"); pg.wait_for_timeout(600)
    def tab(n):
        if mobile: pg.get_by_role("button",name=n,exact=True).click(); pg.wait_for_timeout(250)
    check("Interactive demo pill visible", pg.get_by_text("Interactive demo",exact=True).is_visible()); check("mode shows rule-based, no AI","rule-based engine, not an AI model" in pg.locator('[data-testid=mode-status]').text_content())
    tab("Look"); check("sample label before editing","sample profile" in pg.locator('section[aria-label="Your look"]').inner_text())
    pg.screenshot(path=f"{S}/01-initial.png")
    tab("Stylist")
    def say(t):
        pg.locator('#studio-input').fill(t); pg.keyboard.press("Enter"); pg.wait_for_timeout(500)
    say("Dinner on Saturday, under ₹10,000")
    log=pg.locator('[role=log]').inner_text()
    check("assistant replied with Rule-based badge","Rule-based" in log and "I understood" in log, log[-200:])
    pg.screenshot(path=f"{S}/02-chat.png")
    tab("Look"); tt=total(pg); check("look within ₹10,000",tt and tt[1]==10000 and tt[0]<=10000,tt)
    title1=pg.locator('[data-testid=look-title]').inner_text()
    tab("Stylist"); say("under ₹4,000"); tab("Look"); tt=total(pg); check("budget 4000 respected",tt and tt[1]==4000 and tt[0]<=4000,tt)
    tab("Stylist"); say("under ₹2,000"); tab("Look")
    txt=pg.locator('section[aria-label="Your look"]').inner_text()
    check("empty state explains minimum","3,397" in txt, txt[:200]); pg.screenshot(path=f"{S}/03-empty.png")
    pg.get_by_role("region",name="Your look").get_by_role("button",name="Raise budget to").click(); pg.wait_for_timeout(300)
    tt=total(pg); check("raise budget recovers a look",tt is not None,tt)
    tab("Stylist"); say("make it cheaper"); tab("Look"); t2=total(pg); check("cheaper edit keeps budget",t2 and t2[0]<=t2[1],t2)
    tab("Stylist"); say("lock the top"); tab("Look")
    check("a piece shows Locked", pg.get_by_role("button",name="Unlock",exact=False).count()>=1)
    tab("Stylist"); say("swap the shoes"); tab("Look"); check("locked top still present",pg.get_by_role("button",name="Unlock",exact=False).count()>=1)
    pg.get_by_role("button",name="Alternatives").first.click(); pg.wait_for_timeout(300)
    alts=pg.locator('button:has-text("Look score")'); check("alternatives listed with deltas",alts.count()>=1)
    pg.screenshot(path=f"{S}/04-alts.png")
    if alts.count(): alts.first.click(); pg.wait_for_timeout(300)
    pg.locator('details summary').first.click(); pg.wait_for_timeout(200)
    check("why-this-look shows factor points","points" in pg.locator('details').first.inner_text())
    pg.locator('details').first.scroll_into_view_if_needed(); pg.screenshot(path=f"{S}/05-why.png")
    pg.locator('#save-name').fill("Dinner plan"); pg.get_by_role("button",name="Save look").click(); pg.wait_for_timeout(300)
    check("save confirms","Saved “Dinner plan”" in pg.locator('section[aria-label="Your look"]').inner_text())
    # DNA edit shows diff
    tab("Style DNA")
    pg.get_by_role("button",name="Burgundy").first.click(); pg.wait_for_timeout(300)
    d=pg.locator('[data-testid=dna-diff]').inner_text(); check("DNA edit shows what changed","What changed" in d or "No visible" in d or len(d)>0,d)
    pg.get_by_role("button",name="Weekend",exact=True).click(); pg.wait_for_timeout(300)
    d2=pg.locator('[data-testid=dna-diff]').inner_text(); check("second DNA edit gives a diff",len(d2)>0,d2); pg.screenshot(path=f"{S}/06-dna.png")
    pg.locator('#dna-budget').fill("3000"); pg.wait_for_timeout(300)
    tab("Look"); check("DNA budget 3000 -> empty state",("3,397" in pg.locator('section[aria-label="Your look"]').inner_text()) or total(pg)[0]<=3000)
    pg.locator('#dna-budget').fill("12000") if not mobile else (tab("Style DNA"), pg.locator('#dna-budget').fill("12000"))
    # own piece
    tab("Saved")
    check("saved look listed","Dinner plan" in pg.locator('section[aria-label="Saved looks"]').inner_text())
    pg.set_input_files('#own-file',S+"/own.png"); pg.wait_for_selector('#own-name',timeout=5000)
    pg.fill('#own-name',"Blue shirt"); pg.select_option('#own-slot','top'); pg.select_option('#own-tone','indigo')
    pg.get_by_role("button",name="Add to my clothes").click(); pg.wait_for_timeout(400)
    check("owned piece added","Blue shirt" in pg.locator('section[aria-label="Saved looks"]').inner_text()); pg.screenshot(path=f"{S}/07-saved.png")
    pg.set_input_files('#own-file',{"name":"x.gif","mimeType":"image/gif","buffer":b"GIF89a"}); pg.wait_for_timeout(300)
    check("bad file type rejected with message",pg.get_by_role("alert").filter(has_text="JPG, PNG or WebP").count()==1)
    # compare
    pg.get_by_role("button",name="Compare with current").first.click(); pg.wait_for_timeout(300)
    check("compare dialog opens",pg.get_by_role("dialog",name="Compare looks").count()==1); pg.screenshot(path=f"{S}/08-compare.png")
    pg.keyboard.press("Tab"); pg.get_by_role("button",name="Close").click(); pg.wait_for_timeout(200)
    # persistence
    pg.reload(wait_until="networkidle"); pg.wait_for_timeout(600)
    tab("Saved"); st=pg.locator('section[aria-label="Saved looks"]').inner_text()
    check("persists saved look + own piece after reload","Dinner plan" in st and "Blue shirt" in st)
    tab("Style DNA"); check("DNA persisted (no sample label)","Only what you chose" in pg.locator('section[aria-label="Style DNA"]').inner_text())
    # delete saved
    tab("Saved"); pg.get_by_role("button",name="Delete Dinner plan").click(); pg.get_by_role("button",name="Confirm delete").click(); pg.wait_for_timeout(300)
    check("delete removes saved look","Nothing saved yet" in pg.locator('section[aria-label="Saved looks"]').inner_text())
    # not understood
    tab("Stylist"); say("asdfgh qwerty"); check("unrecognised input is honest","did not recognise" in pg.locator('[role=log]').inner_text())
    # keyboard: tab order reaches input
    pg.screenshot(path=f"{S}/09-end.png")
    # broken images on current visible view
    tab("Look"); pg.wait_for_timeout(500)
    bad=pg.evaluate("()=>[...document.images].filter(i=>i.offsetParent&&i.complete&&i.naturalWidth===0).map(i=>i.src)")
    check("no broken visible images",not bad,bad)
    check("no console/page errors",not errs,errs[:3])
    b.close()
f=[n for n,ok in results if not ok]; print(f"\n{len(results)-len(f)}/{len(results)} passed", f)
