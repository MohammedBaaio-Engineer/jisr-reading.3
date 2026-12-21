// اختبار الواجهة في متصفح حقيقي: node test/browser.cjs <1|2> [مجلد اللقطات] (الجزآن مستقلان ويمكن تشغيلهما معاً)
const { chromium } = require('playwright'), path = require('path');
const U = 'file://' + path.join(__dirname, '../dist/linux-journey.html'), PART = process.argv[2] || '1', O = process.argv[3];
let bad = 0; const ok = (n, c) => { console.log((c ? 'ok   ' : 'FAIL ') + n); if (!c) bad++; };
(async () => {
  const b = await chromium.launch(), cx = await b.newContext({ viewport: { width: 1360, height: 820 } }), p = await cx.newPage();
  p.on('pageerror', e => ok('page error ' + e.stack.slice(0, 300), false)); p.on('dialog', d => d.accept()); p.setDefaultTimeout(5000);
  const w = ms => p.waitForTimeout(ms), go = async h => { await p.evaluate(h => { location.hash = h; }, h); await w(150); }, shot = async n => O && p.screenshot({ path: `${O}/${n}.png` });
  const at = () => p.locator('.tasks .ok').count(), ty = async s => { await p.click('.win .t-scr, .win .t-over'); await p.keyboard.type(s); await w(120); }, k = async (...K) => { for (const x of K) { await p.keyboard.press(x); await w(120); } }, scr = () => p.locator('.win .t-out').innerText();
  await p.goto(U);
  if (PART === '1') {
  // 0.1 بالفأرة
  await go('#/l/0.1'); await p.click('[data-app=files]'); await p.dblclick('.f-i:has-text("Documents")'); await p.click('.w-files button:has-text("New Folder")'); await p.fill('#f-name', 'work'); await p.keyboard.press('Enter'); await w(200); ok('GUI new folder', await at() === 3);
  await p.click('.w-files button:has-text("Show hidden")'); await p.click('[data-app=settings]'); await p.click('.walls button:nth-child(2)'); await p.click('[data-app=terminal]'); await w(150); ok('lesson 0.1 tasks', await at() === 6); await shot('d-01');
  for (const f of await p.locator('.mcq').all()) await f.locator('input[value="0"]').check(); await w(200); ok('lesson 0.1 finished', await p.locator('.fin:not([hidden])').count() === 1);
  // 0.3 المقاطعات
  await go('#/l/0.3'); await ty('sleep 100\n'); await k('Control+c'); ok('ctrl+c sleep', await at() === 1); await ty('ping 192.168.1.20\n'); await w(1200); await k('Control+c'); ok('ctrl+c ping', await at() === 2);
  await ty('less /etc/passwd\n'); await shot('d-less'); await k('q'); ok('less q', await at() === 3); await ty('top\n'); await shot('d-top'); await k('q'); ok('top q', await at() === 4); await ty('echo "hello\n'); await ty('"\n'); ok('continuation', await at() === 5); await ty('cat\n'); await k('Control+d'); ok('cat ctrl+d', await at() === 6);
  // Tab والسجل والبحث
  await go('#/l/0.4'); await ty('cat /etc/hostn'); await k('Tab', 'Enter'); ok('tab completion', /cat \/etc\/hostname[\s\S]*laptop/.test(await scr())); await k('ArrowUp'); ok('history up', /hostname/.test(await p.inputValue('.win .t-in'))); await k('Control+u', 'Control+r'); await p.keyboard.type('host'); ok('ctrl+r', /hostname/.test(await p.inputValue('.win .t-in'))); await k('Control+c');
  // امتحان
  await go('#/x/s0'); for (const f of await p.locator('.mcq').all()) await f.locator('input[value="0"]').check(); await ty('whoami\n'); await ty('sleep 300\n'); await k('Control+c'); await ty('man mkdir\n'); await k('q'); await ty('echo I am ready\n'); await p.click('text=سلّم الامتحان'); await w(200); ok('exam 100%', /100%/.test(await p.innerText('.res'))); await shot('d-exam');
  await go('#/l/1.1'); ok('stage 1 unlocked', await p.locator('.ws').count() === 1); await go('#/l/5.1'); ok('stage 5 locked', await p.locator('.ws').count() === 0);
  await go('#/me'); await p.check('#openall');
  // nano و vim
  await go('#/l/2.4'); await ty('nano hello.txt\n'); await p.keyboard.type('my file'); await shot('d-nano'); await k('Control+o', 'Enter', 'Control+x'); ok('nano save', await at() === 1); await ty('cp app.conf app.conf.bak\n'); await ty('nano app.conf\n'); await p.locator('.v-ta').evaluate(t => { const i = t.value.indexOf('true'); t.setSelectionRange(i, i + 4); }); await p.keyboard.type('false'); await k('Control+x', 'y', 'Enter'); ok('nano exit prompt', await at() === 3);
  await ty('diff app.conf.bak app.conf\n'); await ty('vim app.conf\n'); await p.keyboard.type('zzQ'); await k('Escape'); await p.keyboard.type(':q!\n'); await w(150); ok('vim :q!', await at() === 5); await ty('vim note.txt\n'); await p.keyboard.type('ihello vim'); await k('Escape'); await p.keyboard.type(':wq\n'); await w(150); ok('vim :wq', await at() === 6);
  // ssh و sudo
  await go('#/l/8.3'); await ty('ssh student@web01\n'); await ty('yes\n'); await ty('linux\n'); await w(300); ok('ssh login', /student@web01/.test(await p.innerText('.win .t-ps'))); await ty('sudo whoami\n'); await ty('bad\n'); await ty('linux\n'); ok('sudo retry', /Sorry, try again[\s\S]*root/.test(await scr()));
  } else {
  await go('#/me'); await p.check('#openall');
  // متجر، مراقب، متصفح، محرر، مختبر دائم، حذف النظام
  await go('#/lab'); await p.click('[data-app=software]'); await p.click('.app:has-text("vlc") button'); await p.fill('#sw-pw', 'linux'); await p.keyboard.press('Enter'); await w(200); ok('software install', /Remove/.test(await p.innerText('.app:has-text("vlc")'))); await shot('d-soft'); await p.click('[data-app=monitor]'); await w(100); await shot('d-mon');
  await p.click('[data-app=firefox]'); await p.fill('#ff-url', 'http://localhost'); await p.click('.w-firefox >> text=Go'); await w(200); ok('firefox refuses', /Unable/.test(await p.frameLocator('.w-firefox iframe').locator('body').innerText())); await p.click('[data-app=terminal]'); await ty('echo keep > saved.txt\n'); await w(700);
  await p.reload(); await w(300); await ty('cat saved.txt\n'); ok('lab persists', /\nkeep/.test(await scr())); await p.click('text=احفظ نقطة'); await ty('sudo rm -rf /*\n'); await ty('linux\n'); await w(200); ok('wipe offers restore', await p.locator('.boom').count() === 1); await shot('d-boom'); await p.click('.boom .btn'); await w(200); await ty('cat saved.txt\n'); ok('restore works', /\nkeep/.test(await scr()));
  // باقي الصفحات
  await go('#/fix/i3'); ok('incident page', await p.locator('.goals li').count() === 2); await go('#/daily'); await p.fill('#dr', 'x'); await p.keyboard.press('Enter'); ok('drill feedback', await p.locator('.ans.no').count() === 1); await go('#/ref'); await p.fill('#rq', 'مساحة'); ok('ref search', await p.locator('.ref details').count() > 0);
  await go('#/switch'); await p.check('#ap7'); ok('verdict', /النظامين معاً/.test(await p.innerText('.verdict'))); for (let i = 0; i < 9; i++) for (const o of await p.locator('.i-o button').all()) { await o.click(); if (await p.locator('.inst .btn.pri').count()) { await p.click('.inst .btn.pri'); break; } } ok('installer finishes', /Welcome to Ubuntu/.test(await p.innerText('.inst')));
  if (O) { await p.screenshot({ path: O + '/d-switch.png', fullPage: true }); await go('#/me'); await shot('d-me'); }
  for (const [W, dark] of [[360, 1], [768, 0]]) { await p.setViewportSize({ width: W, height: 760 }); await p.emulateMedia({ colorScheme: dark ? 'dark' : 'light' }); for (const h of ['#/', '#/l/4.2', '#/x/s3', '#/fix', '#/fix/i1', '#/lab', '#/ref', '#/switch', '#/me', '#/daily']) { await go(h); const x = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (x > 0) ok(`overflow ${W} ${h} ${x}`, false); if (O && W === 360) await p.screenshot({ path: `${O}/m-${h.replace(/\W/g, '')}.png` }); } }
  ok('no overflow checked', true);
  }
  await b.close(); console.log(bad + ' failed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
