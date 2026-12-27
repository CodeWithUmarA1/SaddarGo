import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
const port=9288, url='http://127.0.0.1/saddargo-demo/';
const dir='D:/SaddarGo-auth-ui-profile-'+randomUUID().slice(0,8);
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port='+port,'--user-data-dir='+dir,url],{windowsHide:true,stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ws;
try{
 let target;for(let i=0;i<30;i++){try{const t=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();target=t.find(t=>t.type==='page'&&t.url.startsWith(url));if(target)break}catch{}await sleep(250)}assert(target,'Chrome debug target not ready');
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let id=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const[r,j]=pending.get(m.id);pending.delete(m.id);m.error?j(Error(m.error.message)):r(m.result)}};
 const cd=(method,params={})=>new Promise((r,j)=>{let n=++id;pending.set(n,[r,j]);ws.send(JSON.stringify({id:n,method,params}))});
 const ev=async expression=>{const r=await cd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value};
 const wait=async text=>{for(let i=0;i<60;i++){if(await ev('document.body.innerText.includes('+JSON.stringify(text)+')'))return;await sleep(200)}throw Error('Missing '+text)};
 const click=async text=>{await ev("(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==="+JSON.stringify(text)+"&&!e.disabled);if(!b)throw Error('missing button');b.click()})()")};
 const fill=async(sel,v)=>ev("(()=>{const e=document.querySelector("+JSON.stringify(sel)+");Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,"+JSON.stringify(v)+");e.dispatchEvent(new Event('input',{bubbles:true}));})()");
 await cd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await cd('Page.navigate',{url});await wait('Welcome back');assert.equal(await ev('document.querySelector(".mk-shell")===null'),true);assert(await ev('document.documentElement.scrollWidth<=innerWidth'));
 await click('Create account');await wait('Create your account');
 const email='qa-ui-'+randomUUID().slice(0,12)+'@example.test';const pw='LocalQA-'+randomUUID();
 await fill('input[autocomplete="name"]','Fictional UI Test');await fill('input[type="email"]',email);await fill('input[type="tel"]','03000000000');await fill('input[placeholder="Your local area"]','Test Area');await fill('input[type="password"]',pw);
 assert(await ev('document.querySelector("form").checkValidity()'),'Registration form valid');
 await click('Create account');await wait('Need anything');assert(await ev('document.querySelector(".sg-auth")===null'));assert(await ev('document.querySelector(".mk-role-switch")===null'));
 const session=await ev("fetch('api.php?route=session').then(r=>r.json())");console.log('Fictional UI account ID:',session.user.id);
 await click('Profile');await wait('Fictional UI Test');await click('Sign out');await wait('Welcome back');assert(await ev('document.querySelector(".mk-shell")===null'));
 await fill('input[type="email"]',email);await fill('input[type="password"]',pw);await click('Sign in');await wait('Need anything');
 await click('Profile');await click('Sign out');await wait('Welcome back');
 console.log('PASS: mobile sign-in gate, register, profile, logout, login, no role switch.');
}finally{ws?.close();chrome.kill();}
