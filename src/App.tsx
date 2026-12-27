import { useCallback, useEffect, useState } from 'react';
import { DemoMarketplace } from './screens/DemoMarketplace';
import { SplashScreen } from './screens/SplashScreen';
import { AuthScreen } from './screens/AuthScreen';
import { api, type Account } from './market/account';
export function App(){
 const [splash,setSplash]=useState(true),[account,setAccount]=useState<Account|null>(null),[ready,setReady]=useState(false),[checking,setChecking]=useState(true);
 const check=useCallback(async()=>{setChecking(true);try{const result=await api<{user:Account|null}>('session');setAccount(result.user);setReady(true)}catch{setAccount(null);setReady(false)}finally{setChecking(false)}},[]);
 useEffect(()=>{void check()},[check]);
 const complete=useCallback(()=>{setSplash(false)},[]);
 const logout=async()=>{try{await api('logout',{});setAccount(null)}catch{await check()}};
 return <div className="sg-viewport"><div className="sg-device-shell">
  <SplashScreen active={splash} onComplete={complete}/>
  {!splash&&(account&&ready?<DemoMarketplace key={account.id} active account={account} onLogout={()=>void logout()} onExpired={()=>{setAccount(null);void check()}}/>:<AuthScreen ready={ready} checking={checking} onRetry={()=>void check()} onSuccess={a=>setAccount(a)}/>)}
 </div></div>
}
export default App;
