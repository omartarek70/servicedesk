'use client';
import { useEffect, useState } from 'react';
import Shell from '@/components/Shell';
import { api } from '@/lib/api';

function Bars({ rows, k }: { rows: any[]; k: string }) {
  const max = Math.max(1, ...rows.map(r => r.count));
  return <>{rows.map(r => <div className="hbar" key={r[k]}><span className="small">{r[k]}</span><div className="track"><div className="fill" style={{ width: `${(r.count / max) * 100}%` }} /></div><b className="small">{r.count}</b></div>)}</>;
}

function Inner() {
  const [d, setD] = useState<any>(null);
  useEffect(() => { api('dashboard').then(setD); }, []);
  if (!d) return <div className="card pad muted">Loading...</div>;
  return (<>
    <div className="page-head"><div><h1>Dashboard</h1><p className="muted small" style={{ margin: '4px 0 0' }}>Service operations at a glance</p></div></div>
    <section className="kpis">
      <div className="card pad kpi"><span className="kpi-label">Open requests</span><div className="kpi-value">{d.open}</div><span className="small muted">{d.urgentOpen} urgent in the pipeline</span></div>
      <div className="card pad kpi"><span className="kpi-label">In progress</span><div className="kpi-value">{d.inProgress + d.assigned}</div><span className="small muted">{d.assigned} assigned, {d.inProgress} started</span></div>
      <div className="card pad kpi"><span className="kpi-label">Awaiting signature</span><div className="kpi-value">{d.awaitingSignature}</div><span className="small muted">work done, not closed</span></div>
      <div className="card pad kpi"><span className="kpi-label">{d.revenue === null ? 'Closed jobs' : 'Revenue (closed)'}</span><div className="kpi-value">{d.revenue === null ? d.closed : Math.round(d.revenue).toLocaleString()}{d.revenue !== null && <span className="small muted"> EGP</span>}</div><span className="small muted">avg resolution {d.avgResolutionHours} h</span></div>
    </section>
    <section className="two">
      <div className="card pad"><h3 style={{ margin: 0 }}>By status</h3><Bars rows={d.byStatus} k="status" /></div>
      <div className="card pad"><h3 style={{ margin: 0 }}>By category</h3><Bars rows={d.byCategory} k="category" /></div>
    </section>
    {d.lowStock && <div className="card pad"><h3 style={{ margin: '0 0 8px' }}>Low stock parts</h3>
      {d.lowStock.length === 0 ? <span className="muted">Nothing below reorder level.</span> : d.lowStock.map((p: any) => <div key={p.id} className="spread" style={{ padding: '6px 0' }}><span>{p.name}</span><span className="badge red">{p.stock} left (reorder at {p.reorderLevel})</span></div>)}</div>}
  </>);
}
export default function Page() { return <Shell>{() => <Inner />}</Shell>; }
