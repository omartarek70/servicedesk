'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';

export default function Request() {
  const [f, setF] = useState({ name: '', phone: '', address: '', category: 'AC', description: '', priority: 'Normal' });
  const [err, setErr] = useState(''); const [num, setNum] = useState('');
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try { const r = await api<{ number: string }>('public/requests', { body: f }); setNum(r.number); } catch (x: any) { setErr(x.message); }
  }
  if (num) return (<div className="center"><div className="card pad stack"><h2 style={{ margin: 0 }}>Request received</h2><div className="ok">Your request number is <b className="mono">{num}</b>. Keep it to check the status.</div><Link className="btn" href={`/status?no=${num}`}>Check status</Link></div></div>);
  return (
    <div className="center"><Link className="small muted" href="/">&larr; Home</Link><h1 style={{ margin: 0 }}>Request a service</h1>
      <form className="card pad stack" onSubmit={submit}>
        <div className="field"><label>Your name</label><input className="input" value={f.name} onChange={set('name')} /></div>
        <div className="field"><label>Phone</label><input className="input" value={f.phone} onChange={set('phone')} /></div>
        <div className="field"><label>Address</label><input className="input" value={f.address} onChange={set('address')} /></div>
        <div className="row"><div className="field" style={{ flex: 1 }}><label>Service</label><select className="input" value={f.category} onChange={set('category')}><option>AC</option><option>Elevator</option><option>Appliance</option><option>Home</option></select></div>
          <div className="field" style={{ flex: 1 }}><label>Priority</label><select className="input" value={f.priority} onChange={set('priority')}><option>Low</option><option>Normal</option><option>High</option><option>Urgent</option></select></div></div>
        <div className="field"><label>What is wrong?</label><textarea className="input" rows={3} value={f.description} onChange={set('description')} /></div>
        {err && <div className="error">{err}</div>}<button className="btn">Send request</button>
      </form></div>
  );
}
