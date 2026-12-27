import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Bell, CheckCircle2, ClipboardList, Home, MapPin, Package, ShoppingBasket, Truck, User, Wallet, ShieldCheck, Apple, Croissant, BookOpen, Droplets, Smartphone, PawPrint, ShoppingBag } from 'lucide-react';
import { SaddarGoLogo } from '../components/SaddarGoLogo';
import { Card, Button, Empty, OrderHeader, LineItems } from '../components/market/MarketUI';
import { RequestForm } from './RequestForm';
import { CustomerOrder } from './CustomerOrder';
import { PartnerOrder } from './PartnerOrder';
import { type Role, type Order, type NewRequest, type OrderAction, createOrder, applyAction, money } from '../market/model';
import '../styles/market.css';

type Tab = 'home'|'orders'|'profile'|'new'|'requests'|'active'|'earnings'|'overview';
const KEY='saddargo-market-demo-v1';
const readOrders=():Order[]=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(v)?v:[]}catch{return []}};

export function DemoMarketplace({active,resetSignal,onBackToWelcome,onReplaySplash}:{active:boolean;resetSignal:number;onBackToWelcome:()=>void;onReplaySplash:()=>void}){
 const [orders,setOrders]=useState<Order[]>(readOrders);
 const [mode,setMode]=useState<'checking'|'local'|'shared'>('checking');
 const busy=useRef(false);
 const modeRef=useRef<'checking'|'local'|'shared'>('checking');
 const api=(import.meta.env.VITE_API_BASE || '').replace(/\/$/,'');
 const endpoint=(route:string)=>api?api+'/api.php?route='+route:new URL('api.php?route='+route,document.baseURI).href;
 useEffect(()=>{let live=true; const poll=async()=>{if(busy.current)return;try{const r=await fetch(endpoint('orders'),{cache:'no-store',signal:AbortSignal.timeout(4000)});if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Error('No shared server');const v=await r.json();if(!Array.isArray(v.orders))throw Error('Invalid data');if(live&&!busy.current){modeRef.current='shared';setMode('shared');setOrders(v.orders)}}catch{if(live&&modeRef.current==='checking'){modeRef.current='local';setMode('local')}}};void poll();const timer=window.setInterval(()=>void poll(),1600);return()=>{live=false;window.clearInterval(timer)}},[api]);
 const [role,setRole]=useState<Role>('customer');
 const [tab,setTab]=useState<Tab>('home');
 const [available,setAvailable]=useState(false);
 const [notice,setNotice]=useState('');
 const [selected,setSelected]=useState<string|null>(null);
 const [category,setCategory]=useState('Grocery');
 useEffect(()=>{setRole('customer');setTab('home');setSelected(null)},[resetSignal]);
 useEffect(()=>{if(mode!=='local')return;try{localStorage.setItem(KEY,JSON.stringify(orders))}catch{setNotice('Could not save locally. Keep this tab open.')}},[orders,mode]);
 useEffect(()=>{if(!notice)return;const id=window.setTimeout(()=>setNotice(''),3500);return()=>window.clearTimeout(id)},[notice]);
 const go=(t:Tab)=>{setTab(t);setSelected(null);setNotice('')};
 const changeRole=(r:Role)=>{setRole(r);go(r==='customer'?'home':r==='partner'?'requests':'overview')};
 const send=async(payload:unknown)=>{const r=await fetch(endpoint('action'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(6000)});if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Shared server not reachable.');const v=await r.json();if(!r.ok)throw Error(v.error||'Request failed.');if(!Array.isArray(v.orders))throw Error('Invalid server response.');setOrders(v.orders);return v as {orders:Order[];orderId?:string}};
 const update=async(id:string,action:OrderAction,message:string)=>{if(busy.current)return;busy.current=true;try{if(mode==='checking')throw Error('Please wait for the connection.');if(mode==='shared')await send({id,action,role});else{const old=orders.find(o=>o.id===id);if(!old)throw Error('Order not found.');const next=applyAction(old,action);setOrders(prev=>prev.map(o=>o.id===id?next:o))}setNotice(message)}catch(e){setNotice(e instanceof Error?e.message:'Action could not be completed.')}finally{busy.current=false}};
 const post=async(input:NewRequest)=>{if(busy.current)return;busy.current=true;try{if(mode==='checking')throw Error('Please wait for the connection.');let id:string;if(mode==='shared'){const v=await send({role:'customer',action:{type:'create',input}});if(!v.orderId)throw Error('No order ID returned.');id=v.orderId}else{const o=createOrder(input);id=o.id;setOrders(prev=>[o,...prev])}go('orders');setSelected(id);setNotice('Request posted. Partner can now send an offer.')}catch(e){setNotice(e instanceof Error?e.message:'Could not post request.')}finally{busy.current=false}};
 const openRequest=(cat='Grocery')=>{setCategory(cat);go('new')};
 const activeOrders=orders.filter(o=>!['delivered','cancelled'].includes(o.stage));
 const openOrders=orders.filter(o=>['open','offered'].includes(o.stage));
 const matchedOrders=orders.filter(o=>['matched','shopping','purchased','enroute'].includes(o.stage));
 const delivered=orders.filter(o=>o.stage==='delivered');
 const earnings=delivered.reduce((sum,o)=>sum+(o.agreedFee||0),0);
 const nav=role==='customer'?[['home','Home',Home],['orders','Orders',Package],['profile','Profile',User]] as const:role==='partner'?[['requests','Requests',ClipboardList],['active','Trip',Truck],['earnings','Earnings',Wallet],['profile','Profile',User]] as const:[['overview','Overview',ShieldCheck],['profile','Profile',User]] as const;
 const detail=selected?orders.find(o=>o.id===selected):undefined;
 const headTitle=tab==='new'?'New request':detail?'Order details':tab==='home'?'SaddarGo':tab==='orders'?'Your orders':tab==='requests'?'Nearby requests':tab==='active'?'Active trips':tab==='earnings'?'Your earnings':tab==='overview'?'Admin overview':'Profile';
 return <section className={'sg-screen-layer mk-shell '+(active?'is-active':'is-hidden-forward')} aria-label="SaddarGo demo application">
  <header className="mk-header"><div className="mk-header-main">{(tab==='new'||detail)?<button className="mk-icon" onClick={()=>detail?setSelected(null):go('home')} aria-label="Go back"><ArrowLeft size={22}/></button>:<SaddarGoLogo size={28} variant="dark"/>}<div><h1>{headTitle}</h1><small>{role==='customer'?'Customer':role==='partner'?'Delivery partner':'Admin'} · {mode==='shared'?'Shared demo':mode==='local'?'Local demo':'Connecting'}</small></div></div><button className="mk-icon" aria-label="Notifications" onClick={()=>setNotice('No new demo notifications')}><Bell size={21}/></button></header>
  <div className="mk-role-switch" aria-label="Demo role switch"><button className={role==='customer'?'active':''} onClick={()=>changeRole('customer')}>Customer</button><button className={role==='partner'?'active':''} onClick={()=>changeRole('partner')}>Partner</button><button className={role==='admin'?'active':''} onClick={()=>changeRole('admin')}>Admin</button></div>
  <main className="mk-main" key={role+'-'+tab+(selected||'')}>
   {tab==='home'&&role==='customer'&&!detail&&<>
    <div className="mk-location"><MapPin size={22}/><div><small>Deliver to</small><strong>Demo neighborhood</strong></div><span className="mk-pill">LOCAL</span></div>
    <section className="mk-hero"><span className="mk-kicker">Your neighborhood shopper</span><h2>Need anything<br/>from Saddar?</h2><p>Post your list. A nearby partner shops and brings it to your door.</p><Button onClick={()=>openRequest()}><ShoppingBasket size={19}/> Request Shopping <ArrowRight size={18}/></Button><div className="mk-hero-rings" aria-hidden="true"/></section>
    <div className="mk-section-head"><h2>Shop by category</h2><span>Start an errand</span></div><div className="mk-categories">{([{Icon:ShoppingBasket,label:'Grocery'},{Icon:Croissant,label:'Bakery'},{Icon:Apple,label:'Produce'},{Icon:BookOpen,label:'Books'},{Icon:Droplets,label:'Essentials'},{Icon:Smartphone,label:'Electronics'},{Icon:PawPrint,label:'Pet supplies'},{Icon:ShoppingBag,label:'Other'}]).map(({Icon,label})=><button key={label} onClick={()=>openRequest(label)}><span><Icon size={21} strokeWidth={1.9}/></span>{label}</button>)}</div>
    <div className="mk-section-head"><h2>Active delivery</h2><button onClick={()=>go('orders')}>View all</button></div>
    {activeOrders.length?activeOrders.slice(0,2).map(o=><Card key={o.id}><OrderHeader o={o}/><div className="mk-row mk-cost"><span>Delivery fee</span><b>{money(o.agreedFee??o.counterFee??o.offeredFee)}</b></div><Button secondary onClick={()=>{go('orders');setSelected(o.id)}}>View request <ArrowRight size={16}/></Button></Card>):<Empty text="No active delivery"/>}
    <div className="mk-note"><ShieldCheck size={20}/> Demo mode. No real purchase or delivery takes place.</div>
   </>}
   {tab==='new'&&role==='customer'&&<RequestForm category={category} onCancel={()=>go('home')} onSubmit={post}/>}
   {tab==='orders'&&role==='customer'&&!detail&&<><div className="mk-section-head"><h2>Shopping requests</h2><button onClick={()=>openRequest()}>+ New</button></div>{orders.length?orders.map(o=><Card key={o.id}><OrderHeader o={o}/><div className="mk-row mk-cost"><span>Item budget</span><b>{money(o.budget)}</b></div><Button secondary onClick={()=>setSelected(o.id)}>View details <ArrowRight size={16}/></Button></Card>):<Empty text="No orders yet"/>}</>}
   {role==='customer'&&detail&&<CustomerOrder o={detail} update={update}/>}
   {role==='partner'&&tab==='requests'&&!detail&&<>
    <section className={'mk-availability '+(available?'online':'')}><div><h2>{available?'You are available':'You are offline'}</h2><p>{available?'New neighborhood requests are visible.':'Turn on availability to see demo jobs.'}</p></div><button aria-label="Toggle availability" aria-pressed={available} className={'mk-switch '+(available?'on':'')} onClick={()=>setAvailable(v=>!v)}><span/></button></section>
    <div className="mk-section-head"><h2>Nearby shopping</h2><span>{available?openOrders.length+' request'+(openOrders.length===1?'':'s'):'Unavailable'}</span></div>
    {available?openOrders.length?openOrders.map(o=><Card key={o.id}><OrderHeader o={o}/><LineItems o={o}/><div className="mk-row mk-cost"><span>Offered fee</span><b>{money(o.offeredFee)}</b></div><Button onClick={()=>setSelected(o.id)}>View & offer <ArrowRight size={17}/></Button></Card>):<Empty text="No nearby requests"/>:<Empty text="Go online to view requests"/>}
   </>}
   {role==='partner'&&tab==='active'&&!detail&&<><div className="mk-section-head"><h2>Active trip</h2><span>{matchedOrders.length} matched</span></div>{matchedOrders.length?matchedOrders.map(o=><Card key={o.id}><OrderHeader o={o}/><div className="mk-row mk-cost"><span>Agreed fee</span><b>{money(o.agreedFee||0)}</b></div><Button onClick={()=>setSelected(o.id)}>Open trip <ArrowRight size={16}/></Button></Card>):<Empty text="No accepted trips"/>}</>}
   {role==='partner'&&detail&&<PartnerOrder o={detail} update={update}/>}
   {role==='partner'&&tab==='earnings'&&<><section className="mk-hero"><span className="mk-kicker">Completed delivery fees</span><h2>{money(earnings)}</h2><p>Full agreed delivery fees. SaddarGo commission: Rs. 0. Travel costs are not deducted.</p><span className="mk-pill">{delivered.length} completed trip(s)</span></section>{delivered.length?delivered.map(o=><Card key={o.id}><OrderHeader o={o}/><div className="mk-row mk-cost"><span>Fee earned</span><b>{money(o.agreedFee||0)}</b></div></Card>):<Empty text="No earnings yet"/>}</>}
   {role==='admin'&&tab==='overview'&&<><div className="mk-note"><ShieldCheck size={21}/> Demo admin. No real accounts, identity checks or access control.</div><div className="mk-stats"><Card><small>Requests</small><h2>{orders.length}</h2></Card><Card><small>Open / offered</small><h2>{openOrders.length}</h2></Card><Card><small>Matched</small><h2>{matchedOrders.length}</h2></Card><Card><small>Completed</small><h2>{delivered.length}</h2></Card></div><div className="mk-section-head"><h2>All requests</h2></div>{orders.length?orders.map(o=><Card key={o.id}><OrderHeader o={o}/><div className="mk-row mk-cost"><span>Agreed fee</span><b>{o.agreedFee?money(o.agreedFee):'Pending'}</b></div></Card>):<Empty text="No requests"/>}</>}
   {tab==='profile'&&<><Card className="mk-profile"><span className="mk-avatar"><User size={34}/></span><h2>{role==='partner'?'Demo Partner':role==='admin'?'Demo Admin':'Demo Customer'}</h2><p>Prototype account · no personal information</p></Card><Card><h3>Demo settings</h3><p>{mode==='shared'?'Use another device on the same trusted Wi-Fi to test shared requests and chat. This is a fictional-data demo, not a secure account.':'Switch roles at the top to test the same order in this browser. Orders are saved locally on this device.'}</p><Button secondary onClick={onBackToWelcome}>View welcome screen</Button><Button secondary onClick={onReplaySplash}>Replay splash intro</Button></Card></>}
  </main>
  {notice&&<div className="mk-toast" role="status"><CheckCircle2 size={18}/>{notice}</div>}
  <nav className="mk-bottom" aria-label="Navigation">{nav.map(([id,label,Icon])=><button key={id} className={tab===id?'active':''} onClick={()=>go(id)} aria-current={tab===id?'page':undefined}><Icon size={22}/><span>{label}</span></button>)}</nav>
 </section>
}
