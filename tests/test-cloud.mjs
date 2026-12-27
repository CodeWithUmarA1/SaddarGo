import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
const url=process.env.VITE_SUPABASE_URL,key=process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
assert(url&&key&&key.startsWith('sb_publishable_'));
const client=()=>createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const ids=[],suffix=randomUUID().slice(0,12),pw='QA-'+randomUUID();
const must=({data,error})=>{if(error)throw Error(error.message);if(data?.error)throw Error(data.error);return data};
const rpc=async(c,name,params)=>must(await c.rpc(name,params));
async function reg(role,n){const c=client(),email='qa-'+suffix+'-'+n+'@example.test';const r=must(await c.auth.signUp({email,password:pw,options:{data:{role,name:'Fictional QA '+n,phone:'00000000000',area:'Test area'}}}));assert(r.session,'Signup must return test session');ids.push(r.user.id);const p=await rpc(c,'sg_get_profile');assert.equal(p.role,role);return {c,email,profile:p}}
try{
 const anon=client();assert((await anon.rpc('sg_orders')).error,'Anonymous orders must be denied');
 const c1=await reg('customer',1),c2=await reg('customer',2),p1=await reg('partner',3),p2=await reg('partner',4);
 const act=(c,id,action)=>rpc(c,'sg_action',{payload:{id,action}});
 const res=await act(c1.c,null,{type:'create',input:{items:[{name:'QA rice',quantity:'1 kg'}],area:'Test area',market:'Test market',budget:1000,offeredFee:200}});const id=res.orderId;console.log('QA order:',id);
 assert(!(await rpc(c2.c,'sg_orders')).orders.some(o=>o.id===id));assert((await c2.c.rpc('sg_action',{payload:{id,action:{type:'cancel'}}})).error);
 const open=(await rpc(p1.c,'sg_orders')).orders.find(o=>o.id===id);assert(open);assert.equal(open.pin,'');
 await act(p1.c,id,{type:'offer',fee:220});assert((await p2.c.rpc('sg_action',{payload:{id,action:{type:'offer',fee:250}}})).error);
 await act(c1.c,id,{type:'accept'});assert((await p2.c.rpc('sg_action',{payload:{id,action:{type:'shop'}}})).error);
 const o=(await rpc(c1.c,'sg_orders')).orders.find(o=>o.id===id);assert.match(o.pin,/^\d{4}$/);assert.equal((await rpc(p1.c,'sg_orders')).orders.find(o=>o.id===id).pin,'');
 await act(p1.c,id,{type:'shop'});await act(c1.c,id,{type:'chat',text:'QA hello',sender:'partner'});assert.equal((await rpc(p1.c,'sg_orders')).orders.find(o=>o.id===id).messages[0].sender,'customer');
 await act(p1.c,id,{type:'receipt',amount:800,detail:'QA receipt'});await act(p1.c,id,{type:'travel'});
 assert((await p1.c.rpc('sg_action',{payload:{id,action:{type:'deliver',pin:o.pin,cashReceived:false}}})).error);
 const wrong=must(await p1.c.rpc('sg_orders'));assert(wrong.orders.length);
 await act(p1.c,id,{type:'deliver',pin:o.pin,cashReceived:true});await act(c1.c,id,{type:'rate',rating:5});
 must(await c1.c.auth.signOut({scope:'local'}));assert((await c1.c.rpc('sg_orders')).error);must(await c1.c.auth.signInWithPassword({email:c1.email,password:pw}));assert.equal((await rpc(c1.c,'sg_get_profile')).id,c1.profile.id);
 console.log('PASS: HTTPS cloud signup, login, role isolation, order, partner/PIN, chat, cash and rating.');
}finally{console.log('QA-only user IDs:',ids.join(','));}
