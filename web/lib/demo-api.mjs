// ServiceDesk demo API.
// Imported by the Next.js route handler at app/api/[...path]/route.js, so the
// demo runs on the same origin as the app with no external API host.
// Seed data lives in memory per serverless instance; it resets when the
// instance is recycled, which is fine for a showcase demo.

const SECRET = 'servicedesk-demo-signing';
const DEMO_PASSWORD = 'Demo@12345';

/* ---------- helpers ---------- */
function b64(str) {
  if (typeof Buffer !== 'undefined') return Buffer.from(str, 'utf8').toString('base64url');
  return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64(str) {
  if (typeof Buffer !== 'undefined') return Buffer.from(str, 'base64url').toString('utf8');
  const s = str.replace(/-/g, '+').replace(/_/g, '/');
  return decodeURIComponent(escape(atob(s)));
}
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}
function makeToken(user) {
  const payload = b64(JSON.stringify({
    id: user.id, email: user.email, role: user.role,
    technicianId: user.technicianId ?? null,
    exp: Date.now() + 12 * 3600 * 1000
  }));
  return payload + '.' + hash(payload + SECRET);
}
function readToken(header) {
  const raw = String(header || '').replace(/^Bearer\s+/i, '').trim();
  if (!raw) return null;
  const [payload, sig] = raw.split('.');
  if (!payload || !sig || hash(payload + SECRET) !== sig) return null;
  try {
    const claims = JSON.parse(unb64(payload));
    if (!claims.exp || claims.exp < Date.now()) return null;
    return claims;
  } catch { return null; }
}
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const iso = (d) => new Date(d).toISOString();

/* ---------- seed ---------- */
function seed() {
  const now = Date.now();
  const rnd = rng(11);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const int = (a, b) => a + Math.floor(rnd() * (b - a));

  const technicians = [
    { id: 1, name: 'Ahmed Fathy', skill: 'AC', phone: '+20 100 777 0101', active: true },
    { id: 2, name: 'Samir Gaber', skill: 'Elevator', phone: '+20 101 777 0102', active: true },
    { id: 3, name: 'Mostafa Reda', skill: 'Appliance', phone: '+20 102 777 0103', active: true },
    { id: 4, name: 'Ali Hamdy', skill: 'Home', phone: '+20 106 777 0104', active: true }
  ];
  const customers = [
    { id: 1, name: 'Hotel Nile View', phone: '+20 2 555 1001', address: 'Corniche, Minya' },
    { id: 2, name: 'Dr. Mona Clinic', phone: '+20 100 555 1002', address: 'Mallawi St 14, Minya' },
    { id: 3, name: 'Al Salam Tower', phone: '+20 100 555 1003', address: 'El Gomhoria 55, Assiut' },
    { id: 4, name: 'Ibrahim Villa', phone: '+20 111 555 1004', address: 'New Minya, Block 7' },
    { id: 5, name: 'Sunrise School', phone: '+20 122 555 1005', address: 'Abu Hilal, Minya' },
    { id: 6, name: 'Fresh Mart', phone: '+20 128 555 1006', address: 'Port Said St 9, Minya' }
  ];
  const parts = [
    { id: 1, sku: 'AC-CAP-35', name: 'AC capacitor 35uF', stock: 24, unitPrice: 180, reorderLevel: 5 },
    { id: 2, sku: 'AC-GAS-R32', name: 'R32 gas refill (kg)', stock: 12, unitPrice: 650, reorderLevel: 5 },
    { id: 3, sku: 'EL-BTN-02', name: 'Elevator call button', stock: 8, unitPrice: 420, reorderLevel: 5 },
    { id: 4, sku: 'EL-DOOR-RL', name: 'Elevator door roller', stock: 3, unitPrice: 900, reorderLevel: 4 },
    { id: 5, sku: 'AP-PUMP-W', name: 'Washing machine pump', stock: 9, unitPrice: 540, reorderLevel: 5 },
    { id: 6, sku: 'AP-THERM', name: 'Fridge thermostat', stock: 2, unitPrice: 310, reorderLevel: 4 },
    { id: 7, sku: 'HM-TAP-01', name: 'Mixer tap', stock: 15, unitPrice: 360, reorderLevel: 5 }
  ];
  const users = [
    { id: 1, email: 'admin@servicedesk.demo', fullName: 'Dina Salah (Admin)', role: 'Admin', technicianId: null },
    { id: 2, email: 'dispatcher@servicedesk.demo', fullName: 'Omar Hegazy (Dispatcher)', role: 'Dispatcher', technicianId: null },
    { id: 3, email: 'tech@servicedesk.demo', fullName: 'Ahmed Fathy (Technician)', role: 'Technician', technicianId: 1 }
  ];

  const cats = ['AC', 'Elevator', 'Appliance', 'Home'];
  const issues = {
    AC: ['Split unit not cooling', 'Water leaking from indoor unit', 'Compressor noise'],
    Elevator: ['Door does not close fully', 'Call button not responding', 'Jerk when stopping at 4th floor'],
    Appliance: ['Washing machine will not drain', 'Fridge not freezing', 'Oven thermostat fault'],
    Home: ['Kitchen tap leaking', 'Socket sparks', 'Water heater not heating']
  };
  const statuses = ['Closed', 'Closed', 'Closed', 'Completed', 'InProgress', 'InProgress', 'Assigned', 'Open', 'Open'];
  const priorities = ['Low', 'Normal', 'High', 'Urgent'];

  const orders = [];
  for (let i = 0; i < 28; i++) {
    const category = pick(cats);
    const status = statuses[i % statuses.length];
    const createdAt = now - int(0, 20) * 86400000 - int(0, 10) * 3600000;
    const customer = pick(customers);
    const order = {
      id: i + 1,
      number: 'WO-' + (1001 + i),
      customerId: customer.id,
      category,
      description: pick(issues[category]),
      priority: priorities[int(0, 4)],
      status,
      technicianId: null,
      scheduledAt: null,
      laborCost: 0,
      signedBy: null,
      signatureData: null,
      createdAt,
      closedAt: null,
      parts: [],
      events: [{ text: 'Request received', by: 'system', at: createdAt }]
    };
    if (status !== 'Open') {
      const tech = technicians.find((t) => t.skill === category);
      order.technicianId = tech.id;
      order.scheduledAt = createdAt + 86400000;
      order.events.push({ text: `Assigned to ${tech.name}`, by: 'system', at: createdAt + 2 * 3600000 });
    }
    if (['InProgress', 'Completed', 'Closed'].includes(status)) {
      order.events.push({ text: 'Work started', by: 'system', at: createdAt + 86400000 });
    }
    if (status === 'Completed' || status === 'Closed') {
      order.laborCost = int(2, 8) * 100;
      const part = pick(parts);
      order.parts.push({ partId: part.id, qty: int(1, 3), unitPrice: part.unitPrice });
      order.events.push({ text: 'Work completed', by: 'system', at: createdAt + 86400000 + 3 * 3600000 });
    }
    if (status === 'Closed') {
      order.signedBy = 'Customer representative';
      order.closedAt = createdAt + 86400000 + 4 * 3600000;
      order.events.push({ text: 'Customer signed, order closed', by: 'system', at: order.closedAt });
    }
    orders.push(order);
  }

  return { technicians, customers, parts, users, orders, seq: { order: 29, customer: 7, part: 8 } };
}

let db = seed();

/* ---------- mapping ---------- */
function partOf(id) { return db.parts.find((p) => p.id === id); }
function customerOf(id) { return db.customers.find((c) => c.id === id); }
function technicianOf(id) { return db.technicians.find((t) => t.id === id); }
function orderOf(id) { return db.orders.find((o) => o.id === id); }

function orderDto(o) {
  const customer = customerOf(o.customerId);
  const tech = o.technicianId ? technicianOf(o.technicianId) : null;
  const lines = o.parts.map((p) => {
    const part = partOf(p.partId);
    return {
      partId: p.partId, name: part ? part.name : '', sku: part ? part.sku : '',
      qty: p.qty, unitPrice: p.unitPrice, total: p.qty * p.unitPrice
    };
  });
  const partsCost = lines.reduce((s, l) => s + l.total, 0);
  return {
    id: o.id, number: o.number,
    customer: customer ? customer.name : '', customerPhone: customer ? customer.phone : '', address: customer ? customer.address : '',
    category: o.category, description: o.description, priority: o.priority, status: o.status,
    technicianId: o.technicianId ?? null, technician: tech ? tech.name : null,
    scheduledAt: o.scheduledAt ? iso(o.scheduledAt) : null,
    laborCost: o.laborCost, partsCost, total: o.laborCost + partsCost,
    signedBy: o.signedBy, hasSignature: !!o.signatureData,
    createdAt: iso(o.createdAt), closedAt: o.closedAt ? iso(o.closedAt) : null,
    parts: lines,
    events: o.events.slice().sort((a, b) => a.at - b.at).map((e) => ({ text: e.text, by: e.by, at: iso(e.at) }))
  };
}
function userDto(u) { return { id: u.id, email: u.email, fullName: u.fullName, role: u.role, technicianId: u.technicianId ?? null }; }

/* ---------- handler ---------- */
export function handle(req) {
  const method = (req.method || 'GET').toUpperCase();
  const query = req.query || {};
  const body = req.body || {};
  const path = ('/' + String(req.path || '').replace(/^\/+/, '')).replace(/\/+$/, '') || '/';
  const claims = readToken(req.auth);
  const me = claims ? db.users.find((u) => u.id === claims.id) : null;
  const seg = path.split('/').filter(Boolean);
  const route = seg.slice(1).join('/');
  const id = seg[2] ? parseInt(seg[2], 10) : null;
  const need = (roles) => {
    if (!me) return { status: 401, body: { message: 'Unauthorized' } };
    if (roles && !roles.includes(me.role)) return { status: 403, body: { message: 'Not allowed for your role.' } };
    return null;
  };
  const mine = (o) => me.role !== 'Technician' || o.technicianId === me.technicianId;
  const forbidden = { status: 403, body: { message: 'Not allowed for your role.' } };

  /* auth */
  if (route === 'auth/login' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const user = db.users.find((u) => u.email === email);
    if (!user || String(body.password || '') !== DEMO_PASSWORD) return { status: 401, body: { message: 'Wrong email or password.' } };
    return { status: 200, body: { token: makeToken(user), user: userDto(user) } };
  }
  if (route === 'health') return { status: 200, body: { status: 'ok', service: 'servicedesk-demo-api', time: iso(Date.now()) } };

  /* public */
  if (seg[1] === 'public') {
    if (route === 'public/requests' && method === 'POST') {
      const cats = ['AC', 'Elevator', 'Appliance', 'Home'];
      const name = String(body.name || '').trim();
      const phone = String(body.phone || '').trim();
      const description = String(body.description || '').trim();
      if (!name || !phone || description.length < 5) return { status: 400, body: { message: 'Name, phone and a short description are required.' } };
      if (!cats.includes(body.category)) return { status: 400, body: { message: 'Unknown category.' } };
      const customer = { id: db.seq.customer++, name, phone, address: String(body.address || '').trim() };
      db.customers.push(customer);
      const priority = ['Low', 'Normal', 'High', 'Urgent'].find((p) => p.toLowerCase() === String(body.priority || '').toLowerCase()) || 'Normal';
      const order = {
        id: db.seq.order++, number: 'WO-' + (Math.max(...db.orders.map((o) => o.id)) + 1001),
        customerId: customer.id, category: body.category, description, priority, status: 'Open',
        technicianId: null, scheduledAt: null, laborCost: 0, signedBy: null, signatureData: null,
        createdAt: Date.now(), closedAt: null, parts: [],
        events: [{ text: 'Request received', by: 'customer', at: Date.now() }]
      };
      db.orders.push(order);
      return { status: 200, body: { number: order.number, status: order.status } };
    }
    if (seg[2] === 'orders' && seg[3] && method === 'GET') {
      const number = decodeURIComponent(seg[3]).trim().toUpperCase();
      const o = db.orders.find((x) => x.number === number);
      if (!o) return { status: 404, body: { message: 'Request number not found.' } };
      return {
        status: 200,
        body: {
          number: o.number, category: o.category, status: o.status,
          scheduledAt: o.scheduledAt ? iso(o.scheduledAt) : null,
          events: o.events.slice().sort((a, b) => a.at - b.at).map((e) => ({ text: e.text, at: iso(e.at) }))
        }
      };
    }
  }

  /* orders */
  if (seg[1] === 'orders') {
    const bad = need(); if (bad) return bad;

    if (method === 'GET' && !id) {
      let list = db.orders;
      if (me.role === 'Technician') list = list.filter((o) => o.technicianId === me.technicianId);
      if (query.status) list = list.filter((o) => o.status.toLowerCase() === String(query.status).toLowerCase());
      if (query.q) {
        const q = String(query.q).trim().toLowerCase();
        list = list.filter((o) => {
          const c = customerOf(o.customerId);
          return o.number.toLowerCase().includes(q) || (c && c.name.toLowerCase().includes(q)) || o.description.toLowerCase().includes(q);
        });
      }
      return { status: 200, body: list.slice().sort((a, b) => b.createdAt - a.createdAt).map(orderDto) };
    }

    if (method === 'GET' && seg[3] === 'signature' && id) {
      const o = orderOf(id);
      if (!o) return { status: 404, body: { message: 'Not found' } };
      if (!mine(o)) return forbidden;
      return o.signatureData ? { status: 200, body: { data: o.signatureData } } : { status: 404, body: { message: 'Not found' } };
    }

    if (method === 'GET' && id) {
      const o = orderOf(id);
      if (!o) return { status: 404, body: { message: 'Not found' } };
      if (!mine(o)) return forbidden;
      return { status: 200, body: orderDto(o) };
    }

    const action = seg[3];
    if (method === 'POST' && id && action) {
      const o = orderOf(id);
      if (!o) return { status: 404, body: { message: 'Not found' } };
      const who = me.fullName;

      if (action === 'assign') {
        const roleBad = need(['Admin', 'Dispatcher']); if (roleBad) return roleBad;
        if (!['Open', 'Assigned'].includes(o.status)) return { status: 400, body: { message: `Cannot assign an order that is ${o.status}.` } };
        const tech = technicianOf(Number(body.technicianId));
        if (!tech || !tech.active) return { status: 400, body: { message: 'Technician not available.' } };
        o.technicianId = tech.id;
        o.status = 'Assigned';
        o.scheduledAt = body.scheduledAt ? new Date(body.scheduledAt).getTime() : Date.now() + 86400000;
        o.events.push({
          text: `Assigned to ${tech.name}` + (tech.skill !== o.category ? ` (skill ${tech.skill}, job ${o.category})` : ''),
          by: who, at: Date.now()
        });
        return { status: 200, body: orderDto(o) };
      }
      if (action === 'cancel') {
        const roleBad = need(['Admin', 'Dispatcher']); if (roleBad) return roleBad;
        if (!['Open', 'Assigned'].includes(o.status)) return { status: 400, body: { message: 'Only open or assigned orders can be cancelled.' } };
        o.status = 'Cancelled';
        o.events.push({ text: 'Cancelled', by: who, at: Date.now() });
        return { status: 200, body: orderDto(o) };
      }
      if (action === 'start') {
        if (!mine(o)) return forbidden;
        if (o.status !== 'Assigned') return { status: 400, body: { message: 'Only assigned orders can be started.' } };
        o.status = 'InProgress';
        o.events.push({ text: 'Work started', by: who, at: Date.now() });
        return { status: 200, body: orderDto(o) };
      }
      if (action === 'parts') {
        if (!mine(o)) return forbidden;
        if (o.status !== 'InProgress') return { status: 400, body: { message: 'Parts can only be added while the work is in progress.' } };
        const qty = Number(body.qty);
        if (!(qty > 0)) return { status: 400, body: { message: 'Quantity must be positive.' } };
        const part = partOf(Number(body.partId));
        if (!part) return { status: 400, body: { message: 'Unknown part.' } };
        if (part.stock < qty) return { status: 400, body: { message: `Only ${part.stock} of ${part.name} in stock.` } };
        part.stock -= qty;
        const line = o.parts.find((p) => p.partId === part.id);
        if (line) line.qty += qty; else o.parts.push({ partId: part.id, qty, unitPrice: part.unitPrice });
        o.events.push({ text: `Used ${qty} x ${part.name}`, by: who, at: Date.now() });
        return { status: 200, body: orderDto(o) };
      }
      if (action === 'complete') {
        if (!mine(o)) return forbidden;
        if (o.status !== 'InProgress') return { status: 400, body: { message: 'Only in-progress orders can be completed.' } };
        const labor = Number(body.laborCost) || 0;
        if (labor < 0) return { status: 400, body: { message: 'Labor cost cannot be negative.' } };
        o.laborCost = labor;
        o.status = 'Completed';
        o.events.push({ text: 'Work completed' + (body.note ? `: ${body.note}` : ''), by: who, at: Date.now() });
        return { status: 200, body: orderDto(o) };
      }
      if (action === 'close') {
        if (!mine(o)) return forbidden;
        if (o.status !== 'Completed') return { status: 400, body: { message: 'Only completed orders can be closed.' } };
        const signedBy = String(body.signedBy || '').trim();
        const sig = String(body.signatureData || '');
        if (!signedBy || !sig || !sig.startsWith('data:image/') || sig.length > 200000) {
          return { status: 400, body: { message: 'Customer name and a signature are required to close the order.' } };
        }
        o.signedBy = signedBy;
        o.signatureData = sig;
        o.status = 'Closed';
        o.closedAt = Date.now();
        o.events.push({ text: `Signed by ${signedBy}, order closed`, by: who, at: Date.now() });
        return { status: 200, body: orderDto(o) };
      }
    }
  }

  /* resources */
  if (seg[1] === 'resources') {
    const bad = need(); if (bad) return bad;
    if (seg[2] === 'technicians' && method === 'GET') {
      if (me.role === 'Technician') return forbidden;
      const open = {};
      for (const o of db.orders) {
        if (o.status === 'Assigned' || o.status === 'InProgress') open[o.technicianId] = (open[o.technicianId] || 0) + 1;
      }
      return {
        status: 200,
        body: db.technicians.slice().sort((a, b) => a.id - b.id)
          .map((t) => ({ id: t.id, name: t.name, skill: t.skill, phone: t.phone, active: t.active, openJobs: open[t.id] || 0 }))
      };
    }
    if (seg[2] === 'parts' && method === 'GET' && !seg[3]) {
      return { status: 200, body: db.parts.slice().sort((a, b) => (a.name < b.name ? -1 : 1)) };
    }
    if (seg[2] === 'parts' && seg[4] === 'restock' && method === 'POST') {
      const roleBad = need(['Admin']); if (roleBad) return roleBad;
      const part = partOf(parseInt(seg[3], 10));
      if (!part) return { status: 404, body: { message: 'Not found' } };
      const qty = Number(body.qty);
      if (!(qty > 0)) return { status: 400, body: { message: 'Quantity must be positive.' } };
      part.stock += qty;
      return { status: 200, body: part };
    }
  }

  /* dashboard */
  if (route === 'dashboard' && method === 'GET') {
    const bad = need(); if (bad) return bad;
    let list = db.orders;
    if (me.role === 'Technician') list = list.filter((o) => o.technicianId === me.technicianId);
    const closed = list.filter((o) => o.status === 'Closed');
    const total = (o) => o.laborCost + o.parts.reduce((s, p) => s + p.qty * p.unitPrice, 0);
    const isTech = me.role === 'Technician';
    const avg = closed.length === 0 ? 0 : Math.round((10 * closed.reduce((s, o) => s + ((o.closedAt || o.createdAt) - o.createdAt) / 3600000, 0)) / closed.length) / 10;
    return {
      status: 200,
      body: {
        open: list.filter((o) => o.status === 'Open').length,
        assigned: list.filter((o) => o.status === 'Assigned').length,
        inProgress: list.filter((o) => o.status === 'InProgress').length,
        awaitingSignature: list.filter((o) => o.status === 'Completed').length,
        closed: closed.length,
        revenue: isTech ? null : closed.reduce((s, o) => s + total(o), 0),
        avgResolutionHours: avg,
        urgentOpen: list.filter((o) => o.priority === 'Urgent' && ['Open', 'Assigned', 'InProgress'].includes(o.status)).length,
        byStatus: ['Open', 'Assigned', 'InProgress', 'Completed', 'Closed', 'Cancelled'].map((s) => ({ status: s, count: list.filter((o) => o.status === s).length })),
        byCategory: ['AC', 'Elevator', 'Appliance', 'Home'].map((c) => ({ category: c, count: list.filter((o) => o.category === c).length })),
        lowStock: isTech ? null : db.parts.filter((p) => p.stock <= p.reorderLevel).map((p) => ({ id: p.id, name: p.name, stock: p.stock, reorderLevel: p.reorderLevel }))
      }
    };
  }

  return { status: 404, body: { message: `No demo route for ${method} ${path}` } };
}

export default { handle };
