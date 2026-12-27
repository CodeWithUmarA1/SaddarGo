import type { ReactNode } from 'react';
import { CheckCircle2, MapPin, Package } from 'lucide-react';
import { type Stage, type Order, stageLabel } from '../../market/model';

export function Card({children,className=''}:{children:ReactNode;className?:string}){return <section className={'mk-card '+className}>{children}</section>}
export function Button({children,onClick,secondary=false,disabled=false,type='button'}:{children:ReactNode;onClick?:()=>void;secondary?:boolean;disabled?:boolean;type?:'button'|'submit'}){return <button className={'mk-button '+(secondary?'mk-secondary':'')} type={type} onClick={onClick} disabled={disabled}>{children}</button>}
export function Empty({text}:{text:string}){return <Card className="mk-empty"><Package size={32}/><strong>{text}</strong><p>New requests and updates will appear here.</p></Card>}
export function Tag({stage}:{stage:Stage}){return <span className={'mk-tag '+(stage==='delivered'?'mk-tag-done':'')}>{stageLabel[stage]}</span>}
export function OrderHeader({o}:{o:Order}){return <><div className="mk-row mk-orderhead"><div><small>#{o.id}</small><h3>{o.market}</h3></div><Tag stage={o.stage}/></div><div className="mk-meta"><MapPin size={14}/> {o.area} <span> · </span> {o.items.length} item{o.items.length===1?'':'s'}</div></>}
export function LineItems({o}:{o:Order}){return <div className="mk-items">{o.items.map((item,i)=><div key={i} className="mk-row"><span>{item.name}</span><b>{item.quantity}</b></div>)}</div>}
export function Timeline({o}:{o:Order}){const list:Stage[]=['open','offered','matched','shopping','purchased','enroute','delivered'];const current=list.indexOf(o.stage);return <div className="mk-timeline">{list.map((s,i)=><div key={s} className={'mk-step '+(i<=current?'done':'')}><span>{i<current?<CheckCircle2 size={16}/>:i+1}</span><small>{stageLabel[s]}</small></div>)}</div>}
