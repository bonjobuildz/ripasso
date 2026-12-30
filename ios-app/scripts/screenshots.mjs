// Renders App Store screenshots from www/ with demo progress.
// Needs puppeteer (npm i --no-save puppeteer) and a static server on www/:
//   npx http-server www -p 8124 -s &  then  node scripts/screenshots.mjs http://127.0.0.1:8124/
// Writes raw captures to store/screenshots/raw/; scripts/frame.py adds captions.
import puppeteer from 'puppeteer';
import fs from 'node:fs';
const url = process.argv[2] || 'http://127.0.0.1:8124/';
const out = new URL('../store/screenshots/raw/', import.meta.url).pathname;
fs.mkdirSync(out, { recursive:true });
const sizes = [ ['6.9', 440, 956], ['6.3', 402, 874] ];

const seed = () => {
  const now = Date.now(), DAY = 86400000;
  const fsrs = {}, log = [];
  DECK.forEach((c, i) => {
    if(c.section === '6' || (c.section === '5' && i % 3)) return;           // later sections partly unstarted
    const st = c.section === '1' ? 25 : c.section === '2' ? (i % 4 ? 12 : 3) : (i % 3 ? 5 : 1.4);
    fsrs[c.id] = { difficulty:5, stability:st, due:new Date(now + (i % 6 === 0 ? -DAY : 4*DAY)).toISOString(),
      last_reviewed:new Date(now - (i % 12)*DAY).toISOString(), lapses: (c.id === 'R-311' || c.id === 'R-512') ? 4 : 0 };
    for(let k=0;k<3;k++) log.push([c.id, (c.id === 'R-311' || c.id === 'R-512' || c.id === 'R-413') && k === 2 ? 1 : (i % 5 ? 3 : 4), now - (i % 12 + k*3)*DAY, k === 0 ? 1 : 0]);
  });
  localStorage.setItem('ripasso_fsrs_v2', JSON.stringify(fsrs));
  localStorage.setItem('ripasso_log_v1', JSON.stringify(log));
  localStorage.setItem('ripasso_stats_v1', JSON.stringify({ totalReviews:log.length, totalLapses:3, streak:12, lastActiveDate:new Date().toISOString() }));
  localStorage.setItem('ripasso_progress_v1', JSON.stringify({ version:1, xp:1840, legacyReviews:0, trackingSince:new Date(now - 40*DAY).toISOString(), lastClearDay:null }));
  localStorage.setItem('ripasso_sections_v1', JSON.stringify(['1','2','3','4','5','6']));
  localStorage.setItem('ripasso_direction_v1', 'IT');
};
const wait = ms => new Promise(r => setTimeout(r, ms));

const browser = await puppeteer.launch({ args:['--no-sandbox'] });
for(const [name, w, h] of sizes){
  const p = await browser.newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(String(e)));
  await p.setViewport({ width:w, height:h, deviceScaleFactor:3, isMobile:true, hasTouch:true });
  await p.goto(url, { waitUntil:'networkidle0' });
  await p.evaluate(seed);
  await p.reload({ waitUntil:'networkidle0' });
  // Put a nice card on top of the queue
  await p.evaluate(() => { const id = 'R-410'; queue = [id, ...queue.filter(x => x !== id)]; sessionTotal = queue.length; qi = 0; renderCard(); });
  await wait(500);
  await p.screenshot({ path:`${out}${name}-1-card.png` });
  await p.evaluate(() => reveal()); await wait(700);
  await p.screenshot({ path:`${out}${name}-2-reveal.png` });
  await p.evaluate(() => openHelp()); await wait(400);
  await p.screenshot({ path:`${out}${name}-4-help.png` });
  await p.evaluate(() => closeHelp()); await wait(300);
  await p.evaluate(() => setTab('dash')); await wait(500);
  await p.screenshot({ path:`${out}${name}-3-dashboard.png` });
  await p.evaluate(() => { Object.values(fsrsState).forEach(f => { if(f.due) f.due = new Date(Date.now() + 2*86400000).toISOString(); }); setTab('review'); queue = []; qi = 0; sessionReviews = 1; progress.lastClearDay = null; renderCard(); }); await wait(500);
  await p.screenshot({ path:`${out}${name}-5-done.png` });
  console.log(name, 'errors:', JSON.stringify(errors));
  await p.close();
}
await browser.close();
