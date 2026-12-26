const { chromium } = require('playwright');
const B = 'http://127.0.0.1:3100';
const plate = (p, s, l) => p.evaluate(([a,b])=>{let e=document.getElementById('dp');if(!e){e=document.createElement('div');e.id='dp';e.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:2147483647;padding:16px 32px;background:rgba(14,17,16,.94);border-top:1px solid #2A302D;font:500 22px/1.25 system-ui,sans-serif;color:#E8ECE9';document.body.appendChild(e);}e.innerHTML='<span style="font-family:ui-monospace,monospace;font-size:17px;color:#FF7A1A">'+a+'</span>&nbsp;&nbsp;'+b;},[s,l]);
(async()=>{
  const b=await chromium.launch({args:['--no-sandbox','--hide-scrollbars'],executablePath:'/opt/pw-browsers/chromium'});
  const c=await b.newContext({viewport:{width:1920,height:1080},recordVideo:{dir:'/home/user/Soot/demo/out',size:{width:1920,height:1080}}});
  const p=await c.newPage();
  const r=await p.request.get(B+'/api/sites?year=2025'); const id=(await r.json()).sites[0].id;

  await p.goto(B+'/method',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(1200);
  await plate(p,'01','Soot. Where gas is burned, 2012 to 2025, from published VIIRS Nightfire summaries.'); await p.waitForTimeout(3800);
  await plate(p,'02','The method page states the limits before anyone asks.');
  await p.evaluate(()=>window.scrollBy({top:800,behavior:'smooth'})); await p.waitForTimeout(3000);
  await p.evaluate(()=>window.scrollBy({top:900,behavior:'smooth'})); await p.waitForTimeout(3000);
  await p.evaluate(()=>window.scrollBy({top:900,behavior:'smooth'})); await p.waitForTimeout(3000);

  await p.goto(B+'/site/'+encodeURIComponent(id),{waitUntil:'domcontentloaded'}); await p.waitForTimeout(1500);
  await plate(p,'03','Any site: its yearly series, drawn from the published figures, with the release named.'); await p.waitForTimeout(5500);

  await p.goto(B+'/?panel=ask',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(2500);
  await plate(p,'04','Ask answers only from the figures, and names every period it used.');
  const t=p.locator('textarea').first(); if(await t.isVisible().catch(()=>0)){await t.click();await t.type('Which site flared most in 2024?',{delay:50});}
  await p.waitForTimeout(3500);

  await p.goto(B+'/report',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(1200);
  await plate(p,'05','Residents report flares. Photos stored privately, labelled as resident reports.'); await p.waitForTimeout(4500);
  await plate(p,'06','soot-gules.vercel.app  ·  github.com/dr4ken-soul/Soot'); await p.waitForTimeout(3500);
  await c.close(); await b.close(); console.log('ok');
})();
