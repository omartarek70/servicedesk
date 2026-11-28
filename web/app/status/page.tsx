'use client';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';

function Inner() {
  const sp = useSearchParams(); const [no, setNo] = useState(sp.get('no') ?? ''); const [r, setR] = useState<any>(null); const [err, setErr] = useState('');
  async function go(n = no) { setErr(''); setR(null); try { setR(await api('public/orders/' + encodeURIComponent(n))); } catch (e: any) { setErr(e.message); } }
  useEffect(() => { if (sp.get('no')) go(sp.get('no')!); }, []); // eslint-disable-line
  return (
    <div className="center"><Link className="small muted" href="/">&larr; Home</Link><h1 style={{ margin: 0 }}>Request status</h1>
      <form className="row" onSubmit={e => { e.preventDefault(); go(); }}><input className="input" style={{ flex: 1 }} placeholder="e.g. WO-1001" value={no} onChange={e => setNo(e.target.value)} /><button className="btn">Check</button></form>
      {err && <div className="error">{err}</div>}
      {r && <div className="card pad stack"><div className="spread"><b className="mono">{r.number}</b><span className="badge orange">{r.status}</span></div><div className="muted small">{r.category}{r.scheduledAt ? ` · visit ${new Date(r.scheduledAt).toLocaleDateString()}` : ''}</div>
        <ul className="timeline">{r.events.map((e: any, i: number) => <li key={i}><b>{e.text}</b> <span className="small muted">{new Date(e.at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></li>)}</ul></div>}
    </div>
  );
}
export default function Page() { return <Suspense><Inner /></Suspense>; }
