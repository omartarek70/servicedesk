import Link from 'next/link';
import SceneClient from '../components/SceneClient';
export default function Home() {
  return (
    <main className="hero">
      <SceneClient kind="service" accent="#ea580c" shift />
      <div className="hero-in">
        <div className="logo"><span className="mark">SD</span> ServiceDesk</div>
        <h1>Maintenance requests, technicians and parts in one place.</h1>
        <p>For AC, elevator, appliance and home-maintenance companies. Customers send a request, dispatchers assign a technician, technicians log parts and get the customer's signature to close.</p>
        <div className="row">
          <Link className="btn" href="/request">Request a service</Link>
          <Link className="btn ghost-dark" href="/status">Check request status</Link>
          <Link className="btn ghost-dark" href="/login">Staff sign in</Link>
        </div>
      </div>
    </main>
  );
}
