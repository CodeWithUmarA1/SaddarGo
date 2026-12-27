import { useState } from 'react';
import { Store, Truck } from 'lucide-react';
import { type Order, type OrderUpdate as Update, money } from '../market/model';
import { Card, Button, OrderHeader, LineItems, Timeline } from '../components/market/MarketUI';
import { OrderChat } from '../components/market/OrderChat';

export function PartnerOrder({o,update}:{o:Order;update:Update}){const [fee,setFee]=useState(String(o.offeredFee));const [amount,setAmount]=useState(String(o.budget));const [receipt,setReceipt]=useState('Demo receipt');const [pin,setPin]=useState('');const [cash,setCash]=useState(false);return <>
 <Card><OrderHeader o={o}/><LineItems o={o}/><div className="mk-row mk-cost"><span>Item budget</span><b>{money(o.budget)}</b></div><div className="mk-row mk-cost"><span>Offered fee</span><b>{money(o.offeredFee)}</b></div>{o.agreedFee!==null&&<div className="mk-row mk-cost"><span>Agreed fee</span><b>{money(o.agreedFee)}</b></div>}</Card>
 {['open','offered'].includes(o.stage)&&<Card><h3>Send your delivery offer</h3><label>Delivery fee (PKR)<input type="number" min="1" step="1" value={fee} onChange={e=>setFee(e.target.value)}/></label><Button onClick={()=>update(o.id,{type:'offer',fee:Number(fee)},'Offer sent. Waiting for customer acceptance.')}>Send offer</Button>{o.stage==='offered'&&<p>Current offer: {money(o.counterFee||0)}. Waiting for customer acceptance.</p>}</Card>}
 {o.stage==='matched'&&<Button onClick={()=>update(o.id,{type:'shop'},'Shopping started.')}>Start shopping <Store size={18}/></Button>}
 {o.stage==='shopping'&&<Card><h3>Confirm items purchased</h3><label>Receipt total (PKR)<input type="number" min="1" step="1" value={amount} onChange={e=>setAmount(e.target.value)}/></label><label>Demo receipt reference<input value={receipt} onChange={e=>setReceipt(e.target.value)}/></label><p>Cannot exceed the customer's approved budget.</p><Button onClick={()=>update(o.id,{type:'receipt',amount:Number(amount),detail:receipt},'Receipt saved.')}>Confirm purchase</Button></Card>}
 {o.stage==='purchased'&&<Button onClick={()=>update(o.id,{type:'travel'},'On the way.')}>Start delivery <Truck size={18}/></Button>}
 {o.stage==='enroute'&&<Card><h3>Confirm handover</h3><label>Customer delivery PIN<input inputMode="numeric" maxLength={4} value={pin} onChange={e=>setPin(e.target.value)}/></label><p>Collect the actual item cost plus the agreed delivery fee in cash. SaddarGo commission: Rs. 0.</p><label className="mk-check"><input type="checkbox" checked={cash} onChange={e=>setCash(e.target.checked)}/> I received the full cash amount at handover.</label><Button disabled={!cash} onClick={()=>update(o.id,{type:'deliver',pin,cashReceived:cash},'Delivery completed. Fee added to demo earnings.')}>Complete delivery</Button></Card>}
 {['matched','shopping','purchased','enroute','delivered'].includes(o.stage)&&<OrderChat o={o} role="partner" update={update}/>}
 {o.stage!=='cancelled'&&<Card><h3>Trip progress</h3><Timeline o={o}/></Card>}
 </>}
