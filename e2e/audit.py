import json,sys,os
from playwright.sync_api import sync_playwright
S="/tmp/linguistics-e2e"; os.makedirs(S,exist_ok=True)
AXE=open("/home/claude/linguistics/node_modules/axe-core/axe.min.js").read()
BASE="http://127.0.0.1:4173"
WIDTHS=[320,375,390,430,768,1440]
JS_SMALL="""()=>{const out=[];document.querySelectorAll('a,button,input,select,summary,label[for],[role=button]').forEach(e=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);if(!r.width||cs.visibility==='hidden'||cs.display==='none')return;
 if(e.classList.contains('sr-only')||e.closest('.sr-only'))return; if(e.type==='range'){ if(r.height<44) out.push(['range',Math.round(r.width),Math.round(r.height)]);return}
 if(r.height<43.5||r.width<43.5){ // inline text links inside paragraphs exempt only if not button
  out.push([(e.innerText||e.getAttribute('aria-label')||e.tagName).slice(0,30),Math.round(r.width),Math.round(r.height)])}});return out}"""
JS_IMG="""()=>[...document.images].filter(i=>i.complete&&i.naturalWidth===0 || (!i.complete)).map(i=>i.src)"""
res={}
with sync_playwright() as p:
    b=p.chromium.launch()
    for w in WIDTHS:
        c=b.new_context(viewport={"width":w,"height":844 if w<700 else 900})
        pg=c.new_page(); errs=[]
        pg.on("console",lambda m: errs.append(m.text) if m.type in("error","warning") else None)
        pg.on("pageerror",lambda e: errs.append(str(e)))
        for route in ["/","/atelier"]:
            pg.goto(BASE+route,wait_until="networkidle"); pg.wait_for_timeout(900)
            if route=="/":
                # scroll through to trigger lazy images
                h=pg.evaluate("document.documentElement.scrollHeight")
                for y in range(0,h,500): pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(120)
                pg.wait_for_timeout(600); pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(300)
            key=f"{w}{route}"
            ov=pg.evaluate("()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]")
            small=pg.evaluate(JS_SMALL); bad=pg.evaluate(JS_IMG)
            pg.add_script_tag(content=AXE)
            ax=pg.evaluate("async()=>{const r=await axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa','best-practice']});return r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,ex:v.nodes.slice(0,3).map(n=>n.target.join(' ')+' :: '+(n.any[0]?.message||n.all[0]?.message||'').slice(0,140))}))}")
            res[key]={"overflow":ov,"small":small[:12],"nsmall":len(small),"badimg":bad,"axe":ax,"errs":errs[:4]}
            pg.screenshot(path=f"{S}/{w}-{'home' if route=='/' else 'studio'}.png")
        c.close()
    b.close()
for k,v in res.items():
    print(k,"overflow",v["overflow"],"small",v["nsmall"],"badimg",len(v["badimg"]),"axe",[(a['id'],a['n']) for a in v['axe']],"errs",v["errs"])
json.dump(res,open(S+"/audit.json","w"),indent=1)
