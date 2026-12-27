export type Role = 'customer' | 'partner' | 'admin';
export type Stage = 'open' | 'offered' | 'matched' | 'shopping' | 'purchased' | 'enroute' | 'delivered' | 'cancelled';
export type Item = { name: string; quantity: string };
export type ChatMessage = { id:string; sender:'customer'|'partner'; text:string; at:string };
export type Order = {
  id: string; items: Item[]; area: string; market: string; budget: number; offeredFee: number;
  counterFee: number | null; agreedFee: number | null; receiptTotal: number | null;
  receiptNote: string; stage: Stage; pin: string; createdAt: string; rating: number | null; messages?: ChatMessage[]; cashReceived?: boolean;
};
export type NewRequest = Pick<Order, 'items' | 'area' | 'market' | 'budget' | 'offeredFee'>;
export const stageLabel: Record<Stage,string> = {
  open:'Looking for a partner',offered:'Offer received',matched:'Partner matched',shopping:'Shopping in Saddar',
  purchased:'Items purchased',enroute:'On the way',delivered:'Delivered',cancelled:'Cancelled'
};
export const money = (amount:number) => 'Rs. '+new Intl.NumberFormat('en-PK').format(amount);
const positive = (v:number) => Number.isFinite(v) && v>0 && Number.isInteger(v);
export function createOrder(input:NewRequest):Order {
  const items=input.items.map(i=>({name:i.name.trim(),quantity:i.quantity.trim()})).filter(i=>i.name&&i.quantity);
  if(!items.length || items.length!==input.items.length || !input.area.trim() || !input.market.trim() || !positive(input.budget) || !positive(input.offeredFee)) throw new Error('Enter every item, quantity, area, budget and fee.');
  return {items,budget:input.budget,offeredFee:input.offeredFee,area:input.area.trim(),market:input.market.trim(),id:'SG-'+crypto.randomUUID().slice(0,8).toUpperCase(),counterFee:null,agreedFee:null,receiptTotal:null,receiptNote:'',stage:'open',pin:String(Math.floor(1000+Math.random()*9000)),createdAt:new Date().toISOString(),rating:null,messages:[],cashReceived:false};
}
export function makeOffer(order:Order,fee:number):Order {
  if(order.stage!=='open' && order.stage!=='offered') throw new Error('This request cannot receive another offer.');
  if(!positive(fee)) throw new Error('Enter a valid delivery fee.');
  return {...order,counterFee:fee,stage:'offered'};
}
export function acceptOffer(order:Order):Order {
  if(order.stage!=='offered' || !order.counterFee) throw new Error('No open offer to accept.');
  return {...order,agreedFee:order.counterFee,stage:'matched'};
}
export function advanceOrder(order:Order,action:'shop'|'receipt'|'travel'|'deliver',amount?:number,detail?:string,cashReceived=false):Order {
  if(action==='shop'&&order.stage==='matched')return {...order,stage:'shopping'};
  if(action==='receipt'&&order.stage==='shopping') {
    if(amount===undefined || !positive(amount) || amount>order.budget)throw new Error('Receipt total must be within the approved shopping budget.');
    if(!detail?.trim())throw new Error('Enter receipt reference.');
    return {...order,receiptTotal:amount,receiptNote:detail.trim(),stage:'purchased'};
  }
  if(action==='travel'&&order.stage==='purchased')return {...order,stage:'enroute'};
  if(action==='deliver'&&order.stage==='enroute') {
    if(detail!==order.pin)throw new Error('Incorrect delivery PIN.');
    if(cashReceived!==true)throw new Error('Confirm cash received before completing delivery.');
    return {...order,stage:'delivered',cashReceived:true};
  }
  throw new Error('This action is not available for the current order.');
}
export function cancelOrder(order:Order):Order {
  if(order.stage!=='open'&&order.stage!=='offered')throw new Error('A matched order needs support to cancel.');
  return {...order,stage:'cancelled'};
}
export function rateOrder(order:Order,rating:number):Order {
  if(order.stage!=='delivered'||!Number.isInteger(rating)||rating<1||rating>5)throw new Error('Only delivered orders can be rated.');
  return {...order,rating};
}

export type OrderAction =
 | {type:'offer';fee:number}
 | {type:'accept'}
 | {type:'shop'}
 | {type:'receipt';amount:number;detail:string}
 | {type:'travel'}
 | {type:'deliver';pin:string;cashReceived:boolean}
 | {type:'cancel'}
 | {type:'rate';rating:number}
 | {type:'chat';sender:'customer'|'partner';text:string};
export function sendChat(order:Order,sender:'customer'|'partner',text:string):Order{
 if(!['matched','shopping','purchased','enroute'].includes(order.stage))throw new Error('Chat is available during an accepted trip.');
 if(sender!=='customer'&&sender!=='partner')throw new Error('Invalid chat participant.');
 const value=text.trim();if(!value||value.length>500)throw new Error('Message must be 1–500 characters.');
 return {...order,messages:[...(order.messages??[]),{id:crypto.randomUUID(),sender,text:value,at:new Date().toISOString()}].slice(-100)};
}
export function applyAction(order:Order,action:OrderAction):Order {
 switch(action.type){
 case 'offer':return makeOffer(order,action.fee);
 case 'accept':return acceptOffer(order);
 case 'shop':return advanceOrder(order,'shop');
 case 'receipt':return advanceOrder(order,'receipt',action.amount,action.detail);
 case 'travel':return advanceOrder(order,'travel');
 case 'deliver':return advanceOrder(order,'deliver',undefined,action.pin,action.cashReceived);
 case 'cancel':return cancelOrder(order);
 case 'rate':return rateOrder(order,action.rating);
 case 'chat':return sendChat(order,action.sender,action.text);
 default:throw new Error('Unknown order action.');
 }
}

export type OrderUpdate = (id:string, action:OrderAction, message:string)=>void;
