import './globals.css';
import type { ReactNode } from 'react';
import ThemeToggle from '../components/ThemeToggle';
const themeInit = `try{var t=localStorage.getItem('theme');document.documentElement.dataset.theme=(t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light'}catch(e){}`;
export const metadata = { title: 'ServiceDesk', description: 'Maintenance and service management' };
export default function Root({ children }: { children: ReactNode }) {
  return (<html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeInit }} /></head><body>{children}<ThemeToggle /></body></html>);
}
