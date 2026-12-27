import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Bell, CheckCircle2, ClipboardList, Home, MapPin, Package, ShoppingBasket, Truck, User, Wallet, ShieldCheck, Apple, Croissant, BookOpen, Droplets, Smartphone, PawPrint, ShoppingBag } from 'lucide-react';
import { SaddarGoLogo } from '../components/SaddarGoLogo';
import { Card, Button, Empty, OrderHeader, LineItems } from '../components/market/MarketUI';
import { RequestForm } from './RequestForm';
import { CustomerOrder } from './CustomerOrder';
import { PartnerOrder } from './PartnerOrder';
import { type Order, type NewRequest, type OrderAction, money } from '../market/model';
import { api, ApiError, cloudConfigured, type Account } from '../market/account';
import '../styles/market.css';

type Tab = 'home'|'orders'|'profile'|'new'|'requests'|'active'|'earnings';
export function DemoMarketplace({active,account,onLogout,onExpired}:{active:boolean;account:Account;onLogout:()=>void;onExpired:()=>void}){
 const [orders,setOrders]=useState<Order[]>([]);
 const [mode,setMode]=useState<'checking'|'shared'|'offline'>('checking');
 const busy=useRef(false);
 const role=account.role;
 const [tab,setTab]=useState<Tab>(role==='customer'?'home':'requests');
 const [available,setAvailable]=useState(false);
 const [notice,setNotice]=useState('');
 const [selected,setSelected]=useState<string|null>(null);
 const [category,setCategory]=useState('Grocery');
 useEffect(()=>{let live=true;const poll=async()=>{if(busy.current)return;try{const v=await api<{orders:Order[]}>('orders');if(live&&!busy.current){setMode('shared');setOrders(v.orders)}}catch(e){if(!live)return;if(e instanceof ApiError&&e.status===401){onExpired();return}setMode('offline');setOrders([])}};void poll();const timer=window.setInterval(()=>void poll(),cloudConfigured?6000:1600);return()=>{live=false;window.clearInterval(timer)}},[onExpired]);
 useEffect(()=>{if(!notice)return;const id=window.setTimeout(()=>setNotice(''),3500);return()=>window.clearTimeout(id)},[notice]);
 const go=(t:Tab)=>{setTab(t);setSelected(null);setNotice('')};
 const send=async(payload:unknown)=>{const v=await api<{orders:Order[];orderId?:string}>('action',payload);setOrders(v.orders);return v};
 const handleError=(e:unknown)=>{if(e instanceof ApiError&&e.status===401){onExpired();return}setNotice(e instanceof Error?e.message:'Request failed.')};
 const update=async(id:string,action:OrderAction,message:string)=>{if(busy.current)return;busy.current=true;try{if(mode!=='shared')throw Error('Account server is offline.');await send({id,action});setNotice(message)}catch(e){handleError(e)}finally{busy.current=false}};
 const post=async(input:NewRequest)=>{if(busy.current)return;busy.current=true;try{if(mode!=='shared')throw Error('Account server is offline.');const v=await send({action:{type:'create',input}});if(!v.orderId)throw Error('No order ID returned.');go('orders');setSelected(v.orderId);setNotice('Request posted. Partner can now send an offer.')}catch(e){handleError(e)}finally{busy.current=false}};
 const openRequest=(cat='Grocery')=>{setCategory(cat);go('new')};
 const activeOrders=orders.filter(o=>!['delivered','cancelled'].includes(o.stage));
 const openOrders=orders.filter(o=>['open','offered'].includes(o.stage));
 const matchedOrders=orders.filter(o=>['matched','shopping','purchased','enroute'].includes(o.stage));
 const delivered=orders.filter(o=>o.stage==='delivered');
 const earnings=delivered.reduce((sum,o)=>sum+(o.agreedFee||0),0);
 const nav=role==='customer'?[['home','Home',Home],['orders','Orders',Package],['profile','Profile',User]] as const:[['requests','Requests',ClipboardList],['active','Trip',Truck],['earnings','Earnings',Wallet],['profile','Profile',User]] as const;
 const detail=selected?orders.find(o=>o.id===selected):undefined;
 const headTitle=tab==='new'?'New request':detail?'Order details':tab==='home'?'SaddarGo':tab==='orders'?'Your orders':tab==='requests'?'Nearby requests':tab==='active'?'Active trips':tab==='earnings'?'Your earnings':'Profile';
 return <section className={'sg-screen-layer mk-shell '+(active?'is-active':'is-hidden-forward')} aria-label="SaddarGo demo application">
  <header className="mk-header"><div className="mk-header-main">{(tab==='new'||detail)?<button className="mk-icon" onClick={()=>detail?setSelected(null):go('home')} aria-label="Go back"><ArrowLeft size={22}/></button>:<SaddarGoLogo size={28} variant="dark"/>}<div><h1>{headTitle}</h1><small>{role==='customer'?'Customer':'Delivery partner'} · {mode==='shared'?'Signed in':mode==='offline'?'Server offline':'Connecting'}</small></div></div><button className="mk-icon" aria-label="Notifications" onClick={()=>setNotice('No new notifications')}><Bell size={21}/></button></header>
  <main className="mk-main" key={role+'-'+tab+(selected||'')}>
   {tab==='home'&&role==='customer'&&!detail&&<>
    <div className="mk-location"><MapPin size={22}/><div><small>Deliver to</small><strong>{account.area}</strong></div><span className="mk-pill">LOCAL</span></div>
    <section className="mk-hero"><span className="mk-kicker">Your neighborhood shopper</span><h2>Need anything<br/>from Saddar?</h2><p>Post your list. A nearby partner shops and brings it to your door.</p><Button onClick={()=>openRequest()}><ShoppingBasket size={19}/> Request Shopping <ArrowRight size={18}/></Button><div className="mk-hero-rings" aria-hidden="true"/></section>
    <div className="mk-section-head"><h2>Shop by category</h2><span>Start an errand</span></div><div className="mk-categories">{([{Icon:ShoppingBasket,label:'Grocery'},{Icon:Croissant,label:'Bakery'},{Icon:Apple,label:'Produce'},{Icon:BookOpen,label:'Books'},{Icon:Droplets,label:'Essentials'},{Icon:Smartphone,label:'Electronics'},{Icon:PawPrint,label:'Pet supplies'},{Icon:ShoppingBag,label:'Other'}]).map(({Icon,label})=><button key={label} onClick={()=>openRequest(label)}><span><Icon size={21} strokeWidth={1.9}/></span>{label}</button>)}</div>
    <div className="mk-section-head"><h2>Active delivery</h2><button onClick={()=>go('orders')}>View all</button></div>
    {activeOrders.length?activeOrders.slice(0,2).map(o=><Card key={o.id}><OrderHeader o={o}/><div className="mk-row mk-cost"><span>Delivery fee</span><b>{money(o.agreedFee??o.counterFee??o.offeredFee)}</b></div><Button secondary onClick={()=>{go('orders');setSelected(o.id)}}>View request <ArrowRight size={16}/></Button></Card>):<Empty text="No active delivery"/>}
    <div className="mk-note"><ShieldCheck size={20}/> Online/local test pilot only. No real purchases or deliveries.</div>
   </>}
   {tab==='new'&&role==='customer'&&<RequestForm initialArea={account.area} category={category} onCancel={()=>go('home')} onSubmit={post}/>}
   {tab==='orders'&&role==='customer'&&!detail&&<><div className="mk-section-head"><h2>Shopping requests</h2><button onClick={()=>openRequest()}>+ New</button></div>{orders.length?orders.map(o=><Card key={o.id}><OrderHeader o={o}/><div className="mk-row mk-cost"><span>Item budget</span><b>{money(o.budget)}</b></div><Button secondary onClick={()=>setSelected(o.id)}>View details <ArrowRight size={16}/></Button></Card>):<Empty text="No orders yet"/>}</>}
   {role==='customer'&&detail&&<CustomerOrder o={detail} update={update}/>}
   {role==='partner'&&tab==='requests'&&!detail&&<>
    <section className={'mk-availability '+(available?'online':'')}><div><h2>{available?'You are available':'You are offline'}</h2><p>{available?'New neighborhood requests are visible.':'Turn on availability to see nearby jobs.'}</p></div><button aria-label="Toggle availability" aria-pressed={available} className={'mk-switch '+(available?'on':'')} onClick={()=>setAvailable(v=>!v)}><span/></button></section>
    <div className="mk-section-head"><h2>Nearby shopping</h2><span>{available?openOrders.length+' request'+(openOrders.length===1?'':'s'):'Unavailable'}</span></div>
    {available?openOrders.length?openOrders.map(o=><Card key={o.id}><OrderHeader o={o}/><LineItems o={o}/><div className="mk-row mk-cost"><span>Offered fee</span><b>{money(o.offeredFee)}</b></div><Button onClick={()=>setSelected(o.id)}>View & offer <ArrowRight size={17}/></Button></Card>):<Empty text="No nearby requests"/>:<Empty text="Go online to view requests"/>}
   </>}
   {role==='partner'&&tab==='active'&&!detail&&<><div className="mk-section-head"><h2>Active trip</h2><span>{matchedOrders.length} matched</span></div>{matchedOrders.length?matchedOrders.map(o=><Card key={o.id}><OrderHeader o={o}/><div className="mk-row mk-cost"><span>Agreed fee</span><b>{money(o.agreedFee||0)}</b></div><Button onClick={()=>setSelected(o.id)}>Open trip <ArrowRight size={16}/></Button></Card>):<Empty text="No accepted trips"/>}</>}
   {role==='partner'&&detail&&<PartnerOrder o={detail} update={update}/>}
   {role==='partner'&&tab==='earnings'&&<><section className="mk-hero"><span className="mk-kicker">Completed delivery fees</span><h2>{money(earnings)}</h2><p>Full agreed delivery fees. SaddarGo commission: Rs. 0. Travel costs are not deducted.</p><span className="mk-pill">{delivered.length} completed trip(s)</span></section>{delivered.length?delivered.map(o=><Card key={o.id}><OrderHeader o={o}/><div className="mk-row mk-cost"><span>Fee earned</span><b>{money(o.agreedFee||0)}</b></div></Card>):<Empty text="No earnings yet"/>}</>}
   {tab==='profile'&&<><Card className="mk-profile"><span className="mk-avatar"><User size={34}/></span><h2>{account.name}</h2><p>{role==='partner'?'Delivery partner':'Customer'}</p></Card><Card><h3>Account details</h3><div className="mk-row"><span>Email</span><b>{account.email}</b></div><div className="mk-row"><span>Phone</span><b>{account.phone}</b></div><div className="mk-row"><span>Area</span><b>{account.area}</b></div><Button secondary onClick={onLogout}>Sign out</Button></Card></>}

  </main>
  {notice&&<div className="mk-toast" role="status"><CheckCircle2 size={18}/>{notice}</div>}
  <nav className="mk-bottom" aria-label="Navigation">{nav.map(([id,label,Icon])=><button key={id} className={tab===id?'active':''} onClick={()=>go(id)} aria-current={tab===id?'page':undefined}><Icon size={22}/><span>{label}</span></button>)}</nav>
 </section>
}
