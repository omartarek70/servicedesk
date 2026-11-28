'use client';
import { useCallback, useEffect, useState } from 'react';
import Shell from '@/components/Shell';
import { api, type User } from '@/lib/api';

function Inner({ user }: { user: User }) {
  const [parts, setParts] = useState<any[]>([]); const [err, setErr] = useState('');
  const load = useCallback(() => api<any[]>('resources/parts').then(setParts), []);
  useEffect(() => { load(); }, [load]);
  async function restock(id: number) { setErr(''); try { await api(`resources/parts/${id}/restock`, { body: { qty: 10 } }); load(); } catch (e: any) { setErr(e.message); } }
  return (<>
    <div className="page-head"><div><h1>Spare parts</h1><p className="muted small" style={{ margin: '4px 0 0' }}>Stock is deducted when a technician uses a part on a job</p></div></div>
    {err && <div className="error" style={{ marginBottom: 12 }}>{err}</div>}
    <div className="card table-wrap"><table className="grid"><thead><tr><th>SKU</th><th>Part</th><th>Unit price</th><th>Stock</th><th /></tr></thead>
      <tbody>{parts.map(p => <tr key={p.id}><td className="mono">{p.sku}</td><td>{p.name}</td><td>{p.unitPrice} EGP</td>
        <td><span className={`badge ${p.stock <= p.reorderLevel ? 'red' : 'green'}`}>{p.stock}{p.stock <= p.reorderLevel ? ' low' : ''}</span></td>
        <td>{user.role === 'Admin' && <button className="btn ghost small" onClick={() => restock(p.id)}>+10 stock</button>}</td></tr>)}</tbody></table></div>
  </>);
}
export default function Page() { return <Shell>{u => <Inner user={u} />}</Shell>; }
