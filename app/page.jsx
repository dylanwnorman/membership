import {UserRound,Check,BookOpen} from 'lucide-react';
import Link from 'next/link';
import {member,published,list,ordered,SECTIONS} from '../lib/data';
import {toggle} from './actions';
import Shortcuts from './Shortcuts';
export const dynamic='force-dynamic';
export default async function Home(){
 const user=await member();
 const [allLessons,allSections]=await Promise.all([published(),list(SECTIONS)]);
 const lessons=ordered(allLessons.filter(l=>l.fields.Name?.trim()));
 const sections=ordered(allSections.filter(s=>s.fields.Name?.trim()));
 const done=new Set(user.fields['Completed Lessons']||[]);
 const groups=sections.map(s=>({id:s.id,name:s.fields.Name,lessons:lessons.filter(l=>(l.fields.Section||[]).includes(s.id)||(s.fields.Lessons||[]).includes(l.id))}));
 const assigned=new Set(groups.flatMap(g=>g.lessons.map(l=>l.id)));
 const other=lessons.filter(l=>!assigned.has(l.id));
 if(other.length)groups.push({id:'other',name:'Other lessons',lessons:other});
 const count=lessons.filter(l=>done.has(l.id)).length;
 return <><header><strong>Membership</strong><nav className="member-nav" aria-label="Account"><Link className="account-shortcut" href="/account"><UserRound size={16} strokeWidth={1.8} aria-hidden="true"/>Account</Link></nav></header>
 <Shortcuts/>
 <h1>Lessons</h1><p className="muted">{count} of {lessons.length} completed</p>
 {groups.map(g=><section className="course-section" key={g.id}><div className="section-heading"><h2>{g.name}</h2><span className="muted">{g.lessons.filter(l=>done.has(l.id)).length}/{g.lessons.length}</span></div>
 {g.lessons.length?g.lessons.map(l=><div className="lesson" key={l.id}><Link href={'/lessons/'+l.id} className="icon-label"><BookOpen size={16} strokeWidth={1.8} aria-hidden="true"/><span>{l.fields.Name}</span></Link><form action={toggle}><input type="hidden" name="lesson" value={l.id}/><input type="hidden" name="complete" value={String(!done.has(l.id))}/><button className={'check '+(done.has(l.id)?'done':'')} aria-label={(done.has(l.id)?'Mark incomplete: ':'Mark complete: ')+l.fields.Name} aria-pressed={done.has(l.id)}>{done.has(l.id)?<Check size={18} strokeWidth={1.8} aria-hidden="true"/>:null}</button></form></div>):<p className="empty-section muted">No published lessons yet.</p>}</section>)}
 {!groups.length&&<p>No lessons published yet.</p>}</>;
}