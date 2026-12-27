import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { ApiError, type Account } from './account-types';
const url=(import.meta.env.VITE_SUPABASE_URL||'').trim();
const key=(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||'').trim();
export const cloudConfigured=Boolean(url&&key);
let client:SupabaseClient|null=null;
function getCloud(){if(!cloudConfigured)throw new ApiError('Online account server not configured.',503);return client??=createClient(url,key,{auth:{autoRefreshToken:true,persistSession:true,detectSessionInUrl:true}});}
function fail(error:{message:string;status?:number;code?:string}|null):never{throw new ApiError(error?.message||'Online request failed.',error?.status??(error?.code==='42501'?403:400))}
async function profile():Promise<Account>{const {data,error}=await getCloud().rpc('sg_get_profile');if(error)fail(error);return data as Account;}
async function rpc<T>(name:string,payload?:unknown):Promise<T>{
 const {data:{session}}=await getCloud().auth.getSession();if(!session)throw new ApiError('Sign in to continue.',401);
 const {data,error}=await getCloud().rpc(name,payload===undefined?undefined:{payload});
 if(error)fail(error);if(data?.error)throw new ApiError(data.error,400);return data as T;
}
type AuthInput={name?:string;email:string;phone?:string;area?:string;password:string;role?:'customer'|'partner'};
export async function cloudApi<T>(route:string,payload?:unknown):Promise<T>{
 const c=getCloud();
 if(route==='session'){
  const {data:{session},error}=await c.auth.getSession();if(error)fail(error);
  if(!session)return {user:null} as T;
  const user=await profile();return {user} as T;
 }
 if(route==='register'){
  const v=payload as AuthInput;
  if(!/^[a-z0-9._+-]+@example\.test$/i.test(v.email)||!/^0{7,15}$/.test(v.phone||''))throw new ApiError('Use a fictional @example.test email and an all-zero phone number for the online pilot.',400);
  const {data,error}=await c.auth.signUp({email:v.email,password:v.password,options:{data:{name:v.name,phone:v.phone,area:v.area,role:v.role},emailRedirectTo:window.location.origin+window.location.pathname}});
  if(error)fail(error);
  if(!data.session)throw new ApiError('Check your email to confirm your account, then sign in.',202);
  return {user:await profile()} as T;
 }
 if(route==='login'){
  const v=payload as AuthInput;const {error}=await c.auth.signInWithPassword({email:v.email,password:v.password});
  if(error)fail(error);return {user:await profile()} as T;
 }
 if(route==='logout'){const {error}=await c.auth.signOut({scope:'local'});if(error)fail(error);return {user:null} as T;}
 if(route==='orders')return rpc<T>('sg_orders');
 if(route==='action')return rpc<T>('sg_action',payload);
 throw new ApiError('Unknown route.',404);
}
