'use client';
import {useState} from 'react';
export default function AstroVarsh(){
 const [order,setOrder]=useState<{id:string;checkoutUrl:string;amount:number}|null>(null);
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);
 async function start(){
  setBusy(true);setMessage('');
  try{const r=await fetch('/api/astrovarsh/test',{method:'POST'});const j=await r.json();if(!r.ok)throw Error(j.error||'Checkout unavailable');setOrder(j);sessionStorage.setItem('astrovarsh-test-id',j.id);}
  catch(e){setMessage(e instanceof Error?e.message:'Checkout unavailable');}finally{setBusy(false);}
 }
 async function download(){
  const id=order?.id||sessionStorage.getItem('astrovarsh-test-id');if(!id){setMessage('Create a test order first.');return;}
  setBusy(true);
  try{const r=await fetch('/api/astrovarsh/test?id='+encodeURIComponent(id));if(!r.ok){setMessage('Payment is not verified yet, or this session has expired.');return;}const url=URL.createObjectURL(await r.blob());const a=document.createElement('a');a.href=url;a.download='astrovarsh-test.txt';a.click();URL.revokeObjectURL(url);setMessage('Verified test file downloaded.');}catch{setMessage('Unable to check payment.');}finally{setBusy(false);}
 }
 return <main style={{background:'#180f28',color:'#f5e9d1',minHeight:'100vh',padding:'48px 24px',fontFamily:'system-ui'}}><div style={{maxWidth:900,margin:'auto'}}><header style={{letterSpacing:5,color:'#dfbd79'}}>✦ ASTROVARSH</header><h1 style={{fontSize:'clamp(36px,7vw,72px)',lineHeight:1.1,margin:'32px 0'}}>Discover your 2027.</h1><p>Traditional astrology-inspired personal reflection reports. Hindi and English products are planned, not currently available for purchase.</p><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))',gap:16,margin:'36px 0'}}>{[['2027 Personalised Report','499'],['Complete Kundali Report','999'],['Couple Compatibility Report','1499']].map(([title,price])=><section key={title} style={{border:'1px solid #725b86',borderRadius:16,padding:24}}><h2>{title}</h2><p style={{fontSize:32,color:'#dfbd79'}}>₹{price}</p><p>Coming soon</p></section>)}</div><section style={{background:'#2b1d40',padding:24,borderRadius:16}}><h2>Developer payment test</h2><p>₹1 real payment test for the owner only. No astrology report is sold here. Do not advertise this page.</p><button disabled={busy||!!order} onClick={start} style={{padding:14,background:'#dfbd79',color:'#180f28',borderRadius:8}}>Create ₹1 test order</button>{order&&<p><a href={order.checkoutUrl} target="_blank" rel="noreferrer" style={{color:'#dfbd79'}}>Open UPI checkout (₹{order.amount})</a></p>}<p><button disabled={busy} onClick={download} style={{padding:12,border:'1px solid #dfbd79',borderRadius:8}}>Check payment and download test file</button></p><p role="status">{message}</p></section><footer style={{marginTop:32}}>Astrology is a traditional belief system, not a scientifically reliable prediction method.</footer></div></main>
}
