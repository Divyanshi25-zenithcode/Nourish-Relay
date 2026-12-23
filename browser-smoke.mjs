import { spawn } from 'node:child_process';
import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const chrome = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profile = await mkdtemp(path.join(os.tmpdir(),'nourish-browser-test-'));
const child = spawn(chrome,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port=0','--user-data-dir=' + profile,'about:blank'], { windowsHide:true });
let socket;
try {
  const endpoint = await new Promise((resolve,reject) => {
    const timer = setTimeout(() => reject(Error('Chrome debugging endpoint timed out')),15000);
    child.stderr.on('data', b => {
      const m = b.toString().match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    });
    child.on('error',reject);
  });
  socket = new WebSocket(endpoint);
  await new Promise((resolve,reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let seq = 0, session;
  const pending = new Map(), errors = [];
  socket.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text);
    if (m.id && pending.has(m.id)) {
      const { resolve,reject } = pending.get(m.id); pending.delete(m.id);
      m.error ? reject(Error(m.error.message)) : resolve(m.result);
    }
  };
  function send(method,params = {}, target = session) {
    return new Promise((resolve,reject) => {
      const id = ++seq; pending.set(id,{resolve,reject});
      socket.send(JSON.stringify({ id,method,params,...(target ? {sessionId:target} : {}) }));
    });
  }
  const target = await send('Target.createTarget',{url:'about:blank'});
  session = (await send('Target.attachToTarget',{targetId:target.targetId,flatten:true})).sessionId;
  await send('Runtime.enable'); await send('Page.enable');
  async function evaluate(fn, arg) {
    const expression = '(' + fn.toString() + ')(' + JSON.stringify(arg ?? null) + ')';
    const result = await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
    return result.result.value;
  }
  async function wait(selector) {
    for (let i=0;i<100;i++) {
      if (await evaluate(s => !!document.querySelector(s),selector)) return;
      await new Promise(r => setTimeout(r,100));
    }
    throw Error('Missing ' + selector);
  }
  async function click(selector) {
    assert.ok(await evaluate(s => { const e=document.querySelector(s); if (!e) return false; e.click(); return true; },selector),'Cannot click ' + selector);
  }
  for (const viewport of [{width:1440,height:900,mobile:false},{width:390,height:844,mobile:true}]) {
    await send('Emulation.setDeviceMetricsOverride',{...viewport,deviceScaleFactor:1});
    await send('Page.navigate',{url:process.env.TEST_URL || 'http://127.0.0.1:5173/'});
    await wait('.journey-stage');
    assert.equal(await evaluate(() => document.querySelectorAll('.journey-stage').length),5);
    await click('[data-x-action="mode"][data-id="ngo"]'); await wait('.mode-list');
    await evaluate(() => { const r=document.querySelector('.compare-input'); r.value=75; r.dispatchEvent(new Event('input',{bubbles:true})); });
    assert.equal(await evaluate(() => document.querySelector('.compare-frame').style.getPropertyValue('--split')),'75%');
    await click('.food-card [data-x-action="preview"]'); await wait('dialog[open]');
    await click('dialog [data-x-action="close"]');
    await click('.guide-toggle'); await wait('.guide-panel:not([hidden])');
    await click('[data-x-action="guide-pickup"]'); await click('[data-x-action="guide-close"]');
    assert.ok(await evaluate(() => !!document.querySelector('.brand-mark') && !!document.querySelector('.priority-meter')));
    console.log('Passed homepage interactions at ' + viewport.width + 'px');
  }
  await click('a[href="#login"]'); await wait('[data-action="demo"][data-id="donor"]');
  await click('[data-action="demo"][data-id="donor"]'); await wait('.dashboard');
  await send('Page.navigate',{url:(process.env.TEST_URL || 'http://127.0.0.1:5173/') + '#post'}); await wait('#post-form');
  await evaluate(() => {
    const f=document.querySelector('#post-form'), set=(n,v) => { f.elements[n].value=v; };
    set('name','Smoke Test Meals'); f.querySelector('[value="Rice"]').click();
    set('description','Packed rice meals'); set('servings','35'); set('weight','14');
    const local = d => new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
    set('prepared',local(new Date(Date.now()-3600000))); set('deadline',local(new Date(Date.now()+7200000)));
    set('address','Main pickup'); set('location','Downtown'); set('storage','Chilled'); set('allergens','None listed');
    f.requestSubmit();
  });
  await wait('[data-action="publish"]'); await click('[data-action="publish"]'); await wait('.dashboard');
  const id = await evaluate(() => JSON.parse(localStorage.getItem('nourishrelay-demo-v1')).listings.find(l => l.name === 'Smoke Test Meals').id);
  await click('[data-action="logout"]'); await wait('a[href="#login"]'); await click('a[href="#login"]');
  await wait('[data-action="demo"][data-id="ngo"]'); await click('[data-action="demo"][data-id="ngo"]'); await wait('.dashboard');
  await send('Page.navigate',{url:(process.env.TEST_URL || 'http://127.0.0.1:5173/') + '#detail/' + id});
  await wait('[data-action="request"]'); await click('[data-action="request"]');
  const requestId = await evaluate(id => JSON.parse(localStorage.getItem('nourishrelay-demo-v1')).requests.find(r => r.listing === id).id,id);
  await send('Page.navigate',{url:(process.env.TEST_URL || 'http://127.0.0.1:5173/') + '#dashboard'});
  await wait('[data-action="logout"]'); await click('[data-action="logout"]'); await wait('a[href="#login"]');
  await click('a[href="#login"]'); await wait('[data-action="demo"][data-id="donor"]');
  await click('[data-action="demo"][data-id="donor"]'); await wait('.dashboard');
  await click('[data-action="tab"][data-tab="Requests"]'); await wait('[data-action="accept"]'); await click('[data-action="accept"]');
  await click('[data-action="tab"][data-tab="My listings"]'); await wait('[data-action="collect"]'); await click('[data-action="collect"]');
  assert.equal(await evaluate(id => JSON.parse(localStorage.getItem('nourishrelay-demo-v1')).requests.find(r => r.id === id).status,requestId),'Collected');
  await click('[data-action="logout"]'); await wait('a[href="#login"]'); await click('a[href="#login"]');
  await wait('[data-action="demo"][data-id="ngo"]'); await click('[data-action="demo"][data-id="ngo"]'); await wait('.dashboard');
  await click('[data-action="tab"][data-tab="Thank-you notes"]'); await wait('[data-x-action="note-compose"]');
  await click('[data-x-action="note-compose"]'); await wait('#note-form');
  await evaluate(() => document.querySelector('#note-form').requestSubmit());
  await wait('[data-x-action="note-download"]');
  assert.equal(await evaluate(() => JSON.parse(localStorage.getItem('nourishrelay-demo-v1')).notes.length),1);
  assert.deepEqual(errors,[]);
  console.log('Passed donor → NGO → collection → thank-you journey');
} finally {
  socket?.close(); child.kill();
}
