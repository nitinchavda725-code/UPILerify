'use client';

import { FormEvent, useEffect, useState } from 'react';

type TestOrder = { id: string; checkoutUrl: string; amount: number; provider?: 'PHONEPE' | 'DIRECT_UPI' };

export default function AstroVarsh() {
  const [order, setOrder] = useState<TestOrder | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [owner, setOwner] = useState(false);
  const [ownerToken, setOwnerToken] = useState('');

  useEffect(() => {
    fetch('/api/astrovarsh/owner-session')
      .then((response) => response.json())
      .then((data) => setOwner(data.authorized === true))
      .catch(() => setMessage('Unable to check owner session.'));
  }, []);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/astrovarsh/owner-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: ownerToken }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Owner authentication failed');
      setOwner(true);
      setOwnerToken('');
      setMessage('Owner session active for one hour.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Owner authentication failed');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    try {
      await fetch('/api/astrovarsh/owner-session', { method: 'DELETE' });
      setOwner(false);
      setOrder(null);
      setMessage('Owner session ended.');
    } finally {
      setBusy(false);
    }
  }

  async function start() {
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/astrovarsh/test', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Checkout unavailable');
      setOrder(data);
      sessionStorage.setItem('astrovarsh-test-id', data.id);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Checkout unavailable');
    } finally {
      setBusy(false);
    }
  }

  async function download() {
    const id = order?.id || sessionStorage.getItem('astrovarsh-test-id');
    if (!id) {
      setMessage('Create a test order first.');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`/api/astrovarsh/test?id=${encodeURIComponent(id)}`);
      if (!response.ok) {
        setMessage('Payment is not verified yet, or this session has expired.');
        return;
      }
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'astrovarsh-test.txt';
      anchor.click();
      URL.revokeObjectURL(url);
      setMessage('Verified test file downloaded.');
    } catch {
      setMessage('Unable to check payment.');
    } finally {
      setBusy(false);
    }
  }

  return <main style={{ background: '#180f28', color: '#f5e9d1', minHeight: '100vh', padding: '48px 24px', fontFamily: 'system-ui' }}><div style={{ maxWidth: 900, margin: 'auto' }}>
    <header style={{ letterSpacing: 5, color: '#dfbd79' }}>✦ ASTROVARSH</header>
    <h1 style={{ fontSize: 'clamp(36px,7vw,72px)', lineHeight: 1.1, margin: '32px 0' }}>Discover your 2027.</h1>
    <p>Traditional astrology-inspired personal reflection reports. Hindi and English products are planned, not currently available for purchase.</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 16, margin: '36px 0' }}>{[['2027 Personalised Report', '499'], ['Complete Kundali Report', '999'], ['Couple Compatibility Report', '1499']].map(([title, price]) => <section key={title} style={{ border: '1px solid #725b86', borderRadius: 16, padding: 24 }}><h2>{title}</h2><p style={{ fontSize: 32, color: '#dfbd79' }}>₹{price}</p><p>Coming soon</p></section>)}</div>
    <section style={{ background: '#2b1d40', padding: 24, borderRadius: 16 }}>
      <h2>Developer payment test</h2>
      <p>₹1 real payment test for the owner only. PhonePe Standard Checkout is used automatically when configured; otherwise this uses direct UPI verification. No astrology report is sold here. Do not advertise this page.</p>
      {!owner ? <form onSubmit={login}><label htmlFor="owner-token">Owner access token</label><p><input id="owner-token" required type="password" autoComplete="current-password" value={ownerToken} onChange={(event) => setOwnerToken(event.target.value)} style={{ padding: 12, width: 'min(100%, 420px)' }} /></p><button disabled={busy} type="submit" style={{ padding: 12, border: '1px solid #dfbd79', borderRadius: 8 }}>Unlock owner test</button></form> : <><p>Owner session active. <button disabled={busy} onClick={logout} style={{ padding: 8, border: '1px solid #dfbd79', borderRadius: 8 }}>End session</button></p><button disabled={busy || !!order} onClick={start} style={{ padding: 14, background: '#dfbd79', color: '#180f28', borderRadius: 8 }}>Create ₹1 test order</button>{order && <p><a href={order.checkoutUrl} target="_blank" rel="noreferrer" style={{ color: '#dfbd79' }}>Open {order.provider === 'PHONEPE' ? 'PhonePe' : 'UPI'} checkout (₹{order.amount})</a></p>}<p><button disabled={busy} onClick={download} style={{ padding: 12, border: '1px solid #dfbd79', borderRadius: 8 }}>Check payment and download test file</button></p></>}
      <p role="status">{message}</p>
    </section>
    <footer style={{ marginTop: 32 }}>Astrology is a traditional belief system, not a scientifically reliable prediction method.</footer>
  </div></main>;
}
