import assert from 'node:assert/strict';
const base='http://127.0.0.1/saddargo-demo/api.php?route=';
async function action(role,action,id,expected=200){const r=await fetch(base+'action',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({role,action,id})});const v=await r.json();assert.equal(r.status,expected,JSON.stringify(v));return v}
const list=async()=>{const r=await fetch(base+'orders');assert.equal(r.status,200);return (await r.json()).orders};
const out=await action('customer',{type:'create',input:{area:'QA Demo neighborhood',market:'Saddar market',budget:2000,offeredFee:250,items:[{name:'Demo rice',quantity:'2 kg'},{name:'Demo tea',quantity:'1 pack'}]}});
const id=out.orderId;assert((await list()).some(o=>o.id===id&&o.stage==='open'));
await action('partner',{type:'chat',sender:'partner',text:'Premature'},id,400);
await action('partner',{type:'offer',fee:300},id);
await action('customer',{type:'accept'},id);
await action('customer',{type:'accept'},id,400);
await action('customer',{type:'chat',sender:'customer',text:'QA: Please buy the rice and tea.'},id);
let o=(await list()).find(o=>o.id===id);assert.equal(o.messages[0].text,'QA: Please buy the rice and tea.');
await action('partner',{type:'chat',sender:'partner',text:'QA: Understood, I will bring the receipt.'},id);
o=(await list()).find(o=>o.id===id);assert.equal(o.messages.length,2);
await action('partner',{type:'shop'},id);
await action('partner',{type:'receipt',amount:2001,detail:'QA receipt'},id,400);
await action('partner',{type:'receipt',amount:1800,detail:'QA receipt'},id);
await action('partner',{type:'travel'},id);
await action('partner',{type:'deliver',pin:'0000',cashReceived:true},id,400);
await action('partner',{type:'deliver',pin:o.pin,cashReceived:false},id,400);
await action('partner',{type:'deliver',pin:o.pin,cashReceived:true},id);
await action('customer',{type:'rate',rating:5},id);
o=(await list()).find(o=>o.id===id);assert.equal(o.stage,'delivered');assert.equal(o.cashReceived,true);assert.equal(o.agreedFee,300);assert.equal(o.receiptTotal+o.agreedFee,2100);assert.equal(o.rating,5);assert.equal(o.messages.length,2);
console.log('PASS: shared XAMPP request, offer, chat in both directions, duplicate match guard, budget, PIN, cash confirmation, zero commission, rating '+id);

