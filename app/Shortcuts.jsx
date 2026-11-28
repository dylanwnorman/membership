import {Download} from 'lucide-react';
import Link from 'next/link';
const shortcuts=[
 {href:'/downloads',label:'Downloads',icon:<Download size={16} strokeWidth={1.8} aria-hidden="true"/>}
];
export default function Shortcuts(){
 return <nav className="dashboard-shortcuts" aria-label="Quick links">{shortcuts.map(s=><Link className="dashboard-shortcut" key={s.href} href={s.href}>{s.icon}<span>{s.label}</span></Link>)}</nav>;
}
