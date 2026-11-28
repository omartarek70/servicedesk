import './globals.css';
import type { ReactNode } from 'react';
export const metadata = { title: 'ServiceDesk', description: 'Maintenance and service management' };
export default function Root({ children }: { children: ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
