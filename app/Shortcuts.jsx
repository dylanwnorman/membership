import Link from 'next/link';
const shortcuts=[
 {href:'/downloads',label:'Downloads',icon:<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></svg>}
];
export default function Shortcuts(){
 return <nav className="dashboard-shortcuts" aria-label="Shortcuts">{shortcuts.map(s=><Link className="dashboard-shortcut" key={s.href} href={s.href}>{s.icon}<span>{s.label}</span></Link>)}</nav>;
}
