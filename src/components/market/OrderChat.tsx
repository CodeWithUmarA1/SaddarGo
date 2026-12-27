import { useState, type FormEvent } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { type Order, type OrderUpdate as Update } from '../../market/model';
import { Card } from './MarketUI';

export function OrderChat({o,role,update}:{o:Order;role:'customer'|'partner';update:Update}){
 const [message,setMessage]=useState('');
 const enabled=['matched','shopping','purchased','enroute'].includes(o.stage);
 const submit=(e:FormEvent)=>{e.preventDefault();if(!message.trim()||!enabled)return;update(o.id,{type:'chat',sender:role,text:message},'Message sent.');setMessage('')};
 return <Card className="mk-chat"><div className="mk-section-head"><h3><MessageSquare size={17}/> Order chat</h3><span>{enabled?'Active trip':'Closed'}</span></div><p>Demo conversation. Do not share real phone numbers, addresses or payment details.</p><div className="mk-messages" aria-live="polite">{(o.messages??[]).length?(o.messages??[]).map(m=><div key={m.id} className={'mk-message '+(m.sender===role?'mine':'theirs')}><small>{m.sender===role?'You':m.sender==='customer'?'Customer':'Partner'}</small><span>{m.text}</span></div>):<div className="mk-empty-chat">No messages yet. Ask about the shopping list or delivery.</div>}</div>{enabled&&<form className="mk-chat-form" onSubmit={submit}><input aria-label="Chat message" placeholder="Type a message..." maxLength={500} value={message} onChange={e=>setMessage(e.target.value)}/><button type="submit" disabled={!message.trim()} aria-label="Send chat message"><Send size={19}/></button></form>}</Card>
}
