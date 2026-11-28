'use client';
import { useCallback, useEffect, useState } from 'react';
import Shell from '@/components/Shell';
import Signature from '@/components/Signature';
import { api, type User } from '@/lib/api';

const STATUSES = ['Open', 'Assigned', 'InProgress', 'Completed', 'Closed', 'Cancelled'];
const cls = (s: string) => ({ Open: 'amber', Assigned: 'blue', InProgress: 'orange', Completed: 'blue', Closed: 'green', Cancelled: '' } as Record<string, string>)[s] ?? '';
const pcls = (p: string) => p === 'Urgent' ? 'red' : p === 'High' ? 'amber' : '';
const egp = (n: number) => `${Math.round(n).toLocaleString()} EGP`;

function Detail({ id, user, techs, parts, onClose, onChange }: { id: number; user: User; techs: any[]; parts: any[]; onClose: () => void; onChange: () => void }) {
  const [o, setO] = useState<any>(null); const [err, setErr] = useState('');
  const [tech, setTech] = useState(''); const [part, setPart] = useState(''); const [qty, setQty] = useState(1);
  const [labor, setLabor] = useState(300); const [signer, setSigner] = useState(''); const [sig, setSig] = useState('');
  const load = useCallback(() => api('orders/' + id).then(setO), [id]);
  useEffect(() => { load(); }, [load]);
  async function act(path: string, body?: unknown) { setErr(''); try { setO(await api(`orders/${id}/${path}`, { method: 'POST', body: body ?? {} })); onChange(); } catch (e: any) { setErr(e.message); } }
  if (!o) return null;
  const staff = user.role !== 'Technician';
  return (
    <div className="modal-bg" onClick={onClose}><div className="modal" onClick={e => e.stopPropagation()}>
      <header><div><b className="mono">{o.number}</b> <span className={`badge ${cls(o.status)}`}>{o.status}</span> <span className={`badge ${pcls(o.priority)}`}>{o.priority}</span>
        <div className="small muted">{o.customer} &middot; {o.customerPhone} &middot; {o.address}</div></div></header>
      <div className="body">
        <div><b>{o.category}</b>: {o.description}</div>
        {err && <div className="error">{err}</div>}
        {staff && ['Open', 'Assigned'].includes(o.status) && <div className="row">
          <select className="input" style={{ flex: 1 }} value={tech} onChange={e => setTech(e.target.value)}><option value="">Technician</option>{techs.map(t => <option key={t.id} value={t.id}>{t.name} ({t.skill}, {t.openJobs} open)</option>)}</select>
          <button className="btn small" disabled={!tech} onClick={() => act('assign', { technicianId: +tech })}>Assign</button>
          <button className="btn ghost small" onClick={() => act('cancel')}>Cancel order</button></div>}
        {o.technician && <div className="small muted">Technician: <b>{o.technician}</b></div>}
        {o.status === 'Assigned' && <button className="btn" onClick={() => act('start')}>Start work</button>}
        {o.status === 'InProgress' && <>
          <div className="row"><select className="input" style={{ flex: 1 }} value={part} onChange={e => setPart(e.target.value)}><option value="">Add a spare part</option>{parts.map(p => <option key={p.id} value={p.id}>{p.name} ({p.stock} in stock, {p.unitPrice} EGP)</option>)}</select>
            <input className="input" style={{ width: 70 }} type="number" min={1} value={qty} onChange={e => setQty(+e.target.value)} />
            <button className="btn small" disabled={!part} onClick={() => act('parts', { partId: +part, qty })}>Add</button></div>
          <div className="row"><div className="field" style={{ flex: 1 }}><label>Labor cost (EGP)</label><input className="input" type="number" value={labor} onChange={e => setLabor(+e.target.value)} /></div>
            <button className="btn" onClick={() => act('complete', { laborCost: labor })}>Mark work completed</button></div></>}
        {o.parts.length > 0 && <table className="grid"><thead><tr><th>Part</th><th>Qty</th><th>Total</th></tr></thead><tbody>{o.parts.map((p: any) => <tr key={p.partId}><td>{p.name}</td><td>{p.qty}</td><td>{egp(p.total)}</td></tr>)}</tbody></table>}
        {(o.laborCost > 0 || o.parts.length > 0) && <div className="spread"><span className="muted">Labor {egp(o.laborCost)} + parts {egp(o.partsCost)}</span><b>Total {egp(o.total)}</b></div>}
        {o.status === 'Completed' && <div className="stack"><b>Customer sign-off</b>
          <div className="field"><label>Customer name</label><input className="input" value={signer} onChange={e => setSigner(e.target.value)} /></div>
          <Signature onChange={setSig} />
          <button className="btn" onClick={() => act('close', { signedBy: signer, signatureData: sig })}>Sign and close order</button></div>}
        {o.status === 'Closed' && <div className="ok">Closed. Signed by {o.signedBy}.</div>}
        <ul className="timeline">{o.events.map((e: any, i: number) => <li key={i}><b>{e.text}</b> <span className="small muted">{new Date(e.at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></li>)}</ul>
      </div>
      <footer><button className="btn ghost" onClick={onClose}>Close</button></footer>
    </div></div>
  );
}

function Inner({ user }: { user: User }) {
  const [rows, setRows] = useState<any[]>([]); const [status, setStatus] = useState(''); const [q, setQ] = useState('');
  const [sel, setSel] = useState<number | null>(null); const [techs, setTechs] = useState<any[]>([]); const [parts, setParts] = useState<any[]>([]);
  const load = useCallback(() => api<any[]>(`orders?status=${status}&q=${encodeURIComponent(q)}`).then(setRows), [status, q]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { api<any[]>('resources/parts').then(setParts); if (user.role !== 'Technician') api<any[]>('resources/technicians').then(setTechs); }, [user.role, sel]);
  return (<>
    <div className="page-head"><div><h1>Work orders</h1><p className="muted small" style={{ margin: '4px 0 0' }}>{rows.length} shown{user.role === 'Technician' ? ' (your jobs)' : ''}</p></div></div>
    <div className="row" style={{ marginBottom: 14 }}>
      <input className="input" style={{ maxWidth: 260 }} placeholder="Search number, customer, issue" value={q} onChange={e => setQ(e.target.value)} />
      <select className="input" style={{ maxWidth: 180 }} value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
    </div>
    <div className="card table-wrap"><table className="grid"><thead><tr><th>Order</th><th>Customer</th><th>Issue</th><th>Priority</th><th>Technician</th><th>Status</th><th /></tr></thead>
      <tbody>{rows.map(o => <tr key={o.id}><td className="mono">{o.number}</td><td>{o.customer}</td><td><b>{o.category}</b> <span className="muted">{o.description}</span></td>
        <td><span className={`badge ${pcls(o.priority)}`}>{o.priority}</span></td><td>{o.technician ?? <span className="muted">Unassigned</span>}</td>
        <td><span className={`badge ${cls(o.status)}`}>{o.status}</span></td><td><button className="btn ghost small" onClick={() => setSel(o.id)}>Open</button></td></tr>)}
        {rows.length === 0 && <tr><td colSpan={7} className="muted">No work orders match.</td></tr>}</tbody></table></div>
    {sel && <Detail id={sel} user={user} techs={techs} parts={parts} onClose={() => setSel(null)} onChange={load} />}
  </>);
}
export default function Page() { return <Shell>{u => <Inner user={u} />}</Shell>; }
