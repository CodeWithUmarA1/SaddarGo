import fs from 'node:fs';import assert from 'node:assert/strict';
const url='http://127.0.0.1/saddargo-demo/';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function client(target) {
 const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let id=0;const pending=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [r,j]=pending.get(m.id);pending.delete(m.id);m.error?j(Error(m.error.message)):r(m.result)}};
 const cd=(method,params={})=>new Promise((r,j)=>{let i=++id;pending.set(i,[r,j]);ws.send(JSON.stringify({id:i,method,params}))});
 const ev=async expression=>{const r=await cd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 const wait=async text=>{await cd('Page.bringToFront');for(let i=0;i<40;i++){if(await ev('document.body.innerText.includes('+JSON.stringify(text)+')'))return;await delay(250)}throw Error('Missing '+text+' '+await ev('document.body.innerText.slice(0,1000)'))};
 const click=async text=>{await ev("(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==="+JSON.stringify(text)+"&&getComputedStyle(e).visibility!=='hidden'&&!e.disabled);if(!b)throw Error('button missing: '+"+JSON.stringify(text)+");b.click()})()");await delay(450)};
 const fill=async(sel,value)=>ev("(()=>{const e=document.querySelector("+JSON.stringify(sel)+");if(!e)throw Error('input missing');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,"+JSON.stringify(value)+");e.dispatchEvent(new Event('input',{bubbles:true}));})()");
 const screenshot=async name=>{const r=await cd('Page.captureScreenshot',{format:'png'});fs.writeFileSync('D:/SaddarGo/'+name+'.png',Buffer.from(r.data,'base64'))};
 await cd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await cd('Page.navigate',{url});await cd('Page.bringToFront');await delay(1800);await ev("document.querySelector('.sg-splash.is-active')?.click()");await delay(750);await wait('Get Started');await click('Get Started');await wait('Shared demo');await delay(500);
 assert(await ev('document.documentElement.scrollWidth<=innerWidth'));
 return {cd,ev,wait,click,fill,screenshot,close:()=>ws.close()};
}
const targets=await (await fetch('http://127.0.0.1:9227/json/list')).json();const target=targets.find(t=>t.type==='page'&&t.url.startsWith(url));assert(target);
const target2=await (await fetch('http://127.0.0.1:9227/json/new?'+encodeURIComponent(url),{method:'PUT'})).json();
const c=await client(target),p=await client(target2);
try{
 await p.click('Partner');await p.ev("document.querySelector('[aria-label=\"Toggle availability\"]').click()");
 await c.click('Request Shopping');await c.fill('input[aria-label="Item 1"]','UI QA Rice');await c.fill('input[aria-label="Quantity 1"]','2 kg');await c.click('Post request');await c.wait('Looking for a partner');const id=await c.ev("document.querySelector('.mk-orderhead small').textContent.trim()");
 await p.wait(id);await p.click('View & offer');await p.fill('input[type=number]','300');await p.click('Send offer');await c.wait('NEW PARTNER OFFER');await c.click('Accept offer');await c.wait('Order chat');
 await c.fill('input[aria-label="Chat message"]','UI QA: Please bring the rice.');await c.ev("document.querySelector('[aria-label=\"Send chat message\"]').click()");
 await p.wait('UI QA: Please bring the rice.');await p.fill('input[aria-label="Chat message"]','UI QA: I will bring the receipt.');await p.ev("document.querySelector('[aria-label=\"Send chat message\"]').click()");
 await c.wait('UI QA: I will bring the receipt.');await c.ev("document.querySelector('.mk-chat').scrollIntoView({block:'start'})");await delay(350);await c.screenshot('preview-shared-chat');
 const pin=await c.ev("document.querySelector('.mk-pin').textContent.trim()");
 await p.click('Start shopping');await p.fill('input[type=number]','1800');await p.click('Confirm purchase');await p.click('Start delivery');await p.fill('input[inputmode=numeric]',pin);await p.ev("document.querySelector('input[type=checkbox]').click()");await p.click('Complete delivery');
 await c.wait('Cash handover confirmed.');await c.wait('Rs. 2,100');await c.ev("document.querySelector('[aria-label=\"Rate 5 stars\"]').click()");await c.ev("document.querySelector('.mk-total').scrollIntoView({block:'center'})");await delay(350);await c.screenshot('preview-cash-summary');
 await p.click('Earnings');await p.wait('Full agreed delivery fees');
 const all=await (await fetch(url+'api.php?route=orders')).json();const o=all.orders.find(o=>'#'+o.id===id);assert.equal(o.stage,'delivered');assert.equal(o.cashReceived,true);assert.equal(o.agreedFee,300);assert.equal(o.receiptTotal,1800);assert.equal(o.messages.length,2);assert.equal(o.rating,5);
 console.log('PASS two independent browser tabs: shared request '+id+', bid, customer accept, both chat directions, cash, receipt, PIN, rating, zero commission.');
}finally{c.close();p.close()}

