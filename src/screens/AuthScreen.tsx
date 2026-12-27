import { useState, type FormEvent } from 'react';
import { ArrowRight, LockKeyhole, ShoppingBasket, Bike } from 'lucide-react';
import { SaddarGoLogo } from '../components/SaddarGoLogo';
import { api, cloudConfigured, type Account } from '../market/account';
import '../styles/auth.css';
export function AuthScreen({ready,checking,onRetry,onSuccess}:{ready:boolean;checking:boolean;onRetry:()=>void;onSuccess:(a:Account)=>void}){
 const [register,setRegister]=useState(false),[name,setName]=useState(''),[email,setEmail]=useState(''),[phone,setPhone]=useState(cloudConfigured?'00000000000':''),[area,setArea]=useState(''),[password,setPassword]=useState(''),[role,setRole]=useState<'customer'|'partner'>('customer'),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const submit=async(e:FormEvent)=>{e.preventDefault();if(!ready||busy)return;setBusy(true);setError('');try{const result=await api<{user:Account}>(register?'register':'login',register?{name,email,phone,area,password,role}:{email,password});setPassword('');onSuccess(result.user)}catch(e){setError(e instanceof Error?e.message:'Could not sign in.')}finally{setBusy(false)}};
 return <section className="sg-screen-layer is-active sg-auth"><div className="sg-auth-inner">
  <div className="sg-auth-brand"><SaddarGoLogo size={40} variant="dark"/><span>SaddarGo</span><small>YOUR NEIGHBORHOOD, CONNECTED</small></div>
  <div className="sg-auth-heading"><span className="sg-auth-tag"><LockKeyhole size={14}/> Account access</span><h1>{register?'Create your account':'Welcome back'}</h1><p>{register?'Join your community as a customer or delivery partner.':'Sign in to start shopping or delivering.'}</p></div>
  {!ready&&<div className="sg-auth-alert" role="status">{checking?'Connecting to account server…':'The account server is offline. This static preview does not collect account data.'}<button type="button" onClick={onRetry} disabled={checking}>Retry connection</button></div>}
  {ready&&<p className="sg-auth-test">{cloudConfigured?'Online test pilot. Use a unique example.test email, all-zero phone and fictional details. No real deliveries.':'Private test version. Use fictional account details only.'}</p>}
  <form onSubmit={submit} className="sg-auth-form">
   {register&&<><div className="sg-auth-roles" aria-label="Choose account type"><button type="button" aria-pressed={role==='customer'} className={role==='customer'?'selected':''} onClick={()=>setRole('customer')}><ShoppingBasket size={21}/>Customer</button><button type="button" aria-pressed={role==='partner'} className={role==='partner'?'selected':''} onClick={()=>setRole('partner')}><Bike size={21}/>Delivery partner</button></div><label>Full name<input required maxLength={80} autoComplete="name" value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></label></>}
   <label>Email address<input type="email" autoComplete="email" required maxLength={190} value={email} onChange={e=>setEmail(e.target.value)} placeholder={cloudConfigured?"yourname@example.test":"name@example.com"}/></label>
   {register&&<><label>Phone number<input type="tel" autoComplete="tel" required pattern="\+?[0-9]{7,15}" maxLength={16} value={phone} onChange={e=>setPhone(e.target.value)} placeholder={cloudConfigured?"00000000000":"+923001234567"}/></label><label>Neighborhood / area<input required maxLength={100} value={area} onChange={e=>setArea(e.target.value)} placeholder="Your local area"/></label></>}
   <label>Password<input type="password" required minLength={register?12:1} maxLength={128} autoComplete={register?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder={register?'At least 12 characters':'Enter your password'}/></label>
   {error&&<div role="alert" className="sg-auth-alert">{error}</div>}
   <button className="sg-auth-submit" type="submit" disabled={!ready||busy}>{busy?'Please wait…':register?'Create account':'Sign in'} <ArrowRight size={19}/></button>
  </form>
  <p className="sg-auth-toggle">{register?'Already have an account?':'New to SaddarGo?'} <button type="button" onClick={()=>{setRegister(v=>!v);setPassword('');setError('')}}>{register?'Sign in':'Create account'}</button></p>
 </div></section>
}
