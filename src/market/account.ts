import { ApiError, type Account } from './account-types';
import { cloudApi, cloudConfigured } from './cloud';
export { ApiError, type Account, cloudConfigured };
export const endpoint=(route:string)=>{const base=(import.meta.env.VITE_API_BASE||'').replace(/\/$/,'');return base?base+'/api.php?route='+route:new URL('api.php?route='+route,document.baseURI).href};
export async function api<T>(route:string,payload?:unknown):Promise<T>{
 if(cloudConfigured)return cloudApi<T>(route,payload);
 const r=await fetch(endpoint(route),{method:payload===undefined?'GET':'POST',credentials:'include',cache:'no-store',headers:payload===undefined?undefined:{'Content-Type':'application/json'},body:payload===undefined?undefined:JSON.stringify(payload),signal:AbortSignal.timeout(8000)});
 if(!r.headers.get('content-type')?.includes('application/json'))throw new ApiError('Account server is not connected. Use the XAMPP test version.',503);
 const data=await r.json();if(!r.ok)throw new ApiError(data.error||'Request failed.',r.status);return data as T;
}
