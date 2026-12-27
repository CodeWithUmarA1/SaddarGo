import { Clock, CheckCircle2, Star } from 'lucide-react';
import { type Order, type OrderUpdate as Update, money } from '../market/model';
import { Card, Button, OrderHeader, LineItems, Timeline } from '../components/market/MarketUI';
import { OrderChat } from '../components/market/OrderChat';

export function CustomerOrder({o,update}:{o:Order;update:Update}){return <>
 <Card><OrderHeader o={o}/><LineItems o={o}/><div className="mk-row mk-cost"><span>Shopping budget</span><b>{money(o.budget)}</b></div><div className="mk-row mk-cost"><span>Offered fee</span><b>{money(o.offeredFee)}</b></div>{o.agreedFee!==null&&<div className="mk-row mk-cost"><span>Agreed delivery fee</span><b>{money(o.agreedFee)}</b></div>}</Card>
 {o.stage==='open'&&<Card><Clock size={23}/><h3>Waiting for a partner</h3><p>An available delivery partner can send you an offer. No purchase is committed.</p></Card>}
 {o.stage==='offered'&&<Card className="mk-offer"><span className="mk-kicker-dark">New partner offer</span><h2>{money(o.counterFee||0)}</h2><p>Demo partner · agreed fee will be separate from groceries.</p><Button onClick={()=>update(o.id,{type:'accept'},'Offer accepted. Partner matched.')}>Accept offer <CheckCircle2 size={18}/></Button></Card>}
 {['open','offered'].includes(o.stage)&&<Button secondary onClick={()=>update(o.id,{type:'cancel'},'Request cancelled.')}>Cancel request</Button>}
 {o.stage!=='cancelled'&&<Card><h3>Order progress</h3><Timeline o={o}/></Card>}
 {['matched','shopping','purchased','enroute'].includes(o.stage)&&<Card><h3>Delivery PIN</h3><p>Demo PIN. Share only when the shopping arrives.</p><div className="mk-pin">{o.pin}</div></Card>}
 {o.receiptTotal!==null&&<Card><h3>Payment summary</h3><div className="mk-row mk-cost"><span>Actual item cost</span><b>{money(o.receiptTotal)}</b></div><div className="mk-row mk-cost"><span>Delivery fee</span><b>{money(o.agreedFee||0)}</b></div><div className="mk-row mk-total"><span>{o.cashReceived?'Total cash paid':'Total cash due'}</span><b>{money(o.receiptTotal+(o.agreedFee||0))}</b></div><p>Receipt: {o.receiptNote}</p><p>Payment: cash on delivery to the partner. SaddarGo commission: Rs. 0. {o.cashReceived?'Cash confirmed at handover.':'Cash not yet confirmed.'}</p></Card>}
 {['matched','shopping','purchased','enroute','delivered'].includes(o.stage)&&<OrderChat o={o} role="customer" update={update}/>}
 {o.stage==='delivered'&&<Card><CheckCircle2 size={32}/><h3>Delivered successfully</h3><p>{o.cashReceived?'Cash handover confirmed.':'Delivery completed (older demo).'} Rate the demo delivery.</p><div className="mk-stars">{[1,2,3,4,5].map(n=><button aria-label={'Rate '+n+' stars'} key={n} onClick={()=>update(o.id,{type:'rate',rating:n},'Rating saved.')}><Star fill={(o.rating||0)>=n?'#efb948':'none'} color="#c28a26" size={27}/></button>)}</div></Card>}
 </>}
