export type Account = {id:number;name:string;email:string;phone:string;area:string;role:'customer'|'partner'};
export const endpoint=(route:string)=>{const base=(import.meta.env.VITE_API_BASE||'').replace(/\/$/,'');return base?base+'/api.php?route='+route:new URL('api.php?route='+route,document.baseURI).href};
export class ApiError extends Error{status:number;constructor(message:string,status:number){super(message);this.status=status;}}
export async function api<T>(route:string,payload?:unknown):Promise<T>{
 const r=await fetch(endpoint(route),{method:payload===undefined?'GET':'POST',credentials:'include',cache:'no-store',headers:payload===undefined?undefined:{'Content-Type':'application/json'},body:payload===undefined?undefined:JSON.stringify(payload),signal:AbortSignal.timeout(8000)});
 if(!r.headers.get('content-type')?.includes('application/json'))throw new ApiError('Account server is not connected. Use the XAMPP test version.',503);
 const data=await r.json();if(!r.ok)throw new ApiError(data.error||'Request failed.',r.status);return data as T;
}
