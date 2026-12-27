import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const base=process.env.SADDARGO_TEST_URL||'http://localhost/saddargo-auth-test/api.php';
const suffix=randomUUID().slice(0,12);
const password='LocalQA-'+randomUUID();
const clients=[];
function browser(){
 let cookie='';
 return async(route,payload,expected=200)=>{
  const r=await fetch(base+'?route='+route,{method:payload===undefined?'GET':'POST',headers:{...(cookie?{Cookie:cookie}:{}),...(payload===undefined?{}:{'Content-Type':'application/json'})},body:payload===undefined?undefined:JSON.stringify(payload)});
  const sc=r.headers.getSetCookie().at(-1);if(sc)cookie=sc.split(';')[0];
  const v=await r.json();assert.equal(r.status,expected,JSON.stringify(v));return v;
 };
}
async function register(role,n){
 const b=browser(),email='qa-'+suffix+'-'+n+'@example.test';
 const result=await b('register',{name:'Fictional QA '+n,email,phone:'03000000000',area:'Test area',password,role},201);
 clients.push({id:result.user.id,email});assert.equal(result.user.role,role);return {b,email,user:result.user};
}
const anon=browser();
try{
 await anon('orders',undefined,401);await anon('action',{role:'customer',action:{type:'create',input:{}}},401);
 const c1=await register('customer',1),c2=await register('customer',2),p1=await register('partner',3),p2=await register('partner',4);
 assert.equal((await c1.b('session')).user.id,c1.user.id);
 assert.equal((await c2.b('orders')).orders.length,0);
 const result=await c1.b('action',{action:{type:'create',input:{items:[{name:'QA rice',quantity:'1 kg'}],area:'Test area',market:'Test market',budget:900,offeredFee:200}}});
 const id=result.orderId;console.log('QA order ID:',id);
 assert.ok(!(await c2.b('orders')).orders.some(o=>o.id===id));
 await c2.b('action',{id,action:{type:'cancel'}},403);
 await c1.b('action',{id,role:'partner',action:{type:'offer',fee:300}},403);
 const visible=(await p1.b('orders')).orders.find(o=>o.id===id);
 assert.ok(visible);assert.equal(visible.pin,'');
 await p1.b('action',{id,action:{type:'offer',fee:220}});
 await p2.b('action',{id,action:{type:'offer',fee:250}},403);
 await c1.b('action',{id,action:{type:'accept'}});
 await p2.b('action',{id,action:{type:'shop'}},403);
 const o=(await c1.b('orders')).orders.find(o=>o.id===id);
 assert.match(o.pin,/^\d{4}$/);assert.equal((await p1.b('orders')).orders.find(o=>o.id===id).pin,'');
 await p1.b('action',{id,action:{type:'shop'}});
 await c1.b('action',{id,action:{type:'chat',sender:'partner',text:'QA hello'}});
 assert.equal((await p1.b('orders')).orders.find(o=>o.id===id).messages[0].sender,'customer');
 await p1.b('action',{id,action:{type:'receipt',amount:800,detail:'QA receipt'}});
 await p1.b('action',{id,action:{type:'travel'}});
 await p1.b('action',{id,action:{type:'deliver',pin:o.pin,cashReceived:false}},400);
 await p1.b('action',{id,action:{type:'deliver',pin:o.pin,cashReceived:true}});
 await c1.b('action',{id,action:{type:'rate',rating:5}});
 await c1.b('logout',{});await c1.b('orders',undefined,401);
 await c1.b('login',{email:c1.email,password:'wrong'},401);
 await c1.b('login',{email:c1.email,password});assert.equal((await c1.b('session')).user.id,c1.user.id);
 console.log('PASS: registration, login, logout, private orders, locked roles, partner matching, private PIN, chat, cash, rating.');
}finally{console.log('QA-only account IDs:',clients.map(c=>c.id).join(','));}
