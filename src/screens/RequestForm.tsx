import { useState, type FormEvent } from 'react';
import { ArrowRight, Plus, X } from 'lucide-react';
import { type Item, createOrder, money } from '../market/model';
import { Card, Button } from '../components/market/MarketUI';

export function RequestForm({initialArea,category,onSubmit,onCancel}:{initialArea:string;category:string;onSubmit:(v:Parameters<typeof createOrder>[0])=>void;onCancel:()=>void}){
 const [items,setItems]=useState<Item[]>([{name:'',quantity:''}]);const [area,setArea]=useState(initialArea);const [market,setMarket]=useState('Saddar market');const [budget,setBudget]=useState('2000');const [fee,setFee]=useState('250');
 const edit=(i:number,key:keyof Item,value:string)=>setItems(prev=>prev.map((item,n)=>n===i?{...item,[key]:value}:item));
 const submit=(e:FormEvent)=>{e.preventDefault();onSubmit({items,area,market,budget:Number(budget),offeredFee:Number(fee)})};
 return <form onSubmit={submit} className="mk-form"><div className="mk-intro"><span className="mk-kicker-dark">{category}</span><h2>What do you need?</h2><p>Build your shopping list and offer a delivery fee.</p></div>
  <Card><div className="mk-section-head"><h3>Shopping list</h3><button type="button" onClick={()=>setItems(p=>[...p,{name:'',quantity:''}])}><Plus size={15}/> Add item</button></div>{items.map((it,i)=><div className="mk-item-input" key={i}><input aria-label={'Item '+(i+1)} placeholder="e.g. Rice" required value={it.name} onChange={e=>edit(i,'name',e.target.value)}/><input aria-label={'Quantity '+(i+1)} placeholder="2 kg" required value={it.quantity} onChange={e=>edit(i,'quantity',e.target.value)}/><button type="button" aria-label={'Remove item '+(i+1)} disabled={items.length===1} onClick={()=>setItems(p=>p.filter((_,n)=>n!==i))}><X size={18}/></button></div>)}</Card>
  <Card><label>Market<input value={market} required onChange={e=>setMarket(e.target.value)}/></label><label>Delivery area (fictional only)<input value={area} required onChange={e=>setArea(e.target.value)}/></label><label>Maximum shopping budget (PKR)<input type="number" min="1" step="1" required value={budget} onChange={e=>setBudget(e.target.value)}/></label><label>Offered delivery fee (PKR)<input type="number" min="1" step="1" required value={fee} onChange={e=>setFee(e.target.value)}/></label></Card>
  <Card><h3>Order estimate</h3><div className="mk-row mk-cost"><span>Budget + offered fee (maximum)</span><b>{money((Number(budget)||0)+(Number(fee)||0))}</b></div><p>Actual grocery cost will use the receipt. Partner can negotiate the delivery fee.</p></Card>
  <Button type="submit">Post request <ArrowRight size={18}/></Button><Button secondary onClick={onCancel}>Cancel</Button>
 </form>
}
