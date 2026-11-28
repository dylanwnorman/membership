import Link from 'next/link';
import {member,published,list,ordered,SECTIONS} from '../lib/data';
import {logout,toggle} from './actions';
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
 return <><header><strong>Membership</strong><nav className="member-nav"><Link href="/account">Account</Link><form action={logout}><button className="plain">Sign out</button></form></nav></header>
 <div className="lesson-dashboard-heading"><div><h1>Lessons</h1><p className="muted">{count} of {lessons.length} completed</p></div><Link href="/downloads" className="downloads-shortcut"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></svg>Downloads</Link></div>
 {groups.map(g=><section className="course-section" key={g.id}><div className="section-heading"><h2>{g.name}</h2><span className="muted">{g.lessons.filter(l=>done.has(l.id)).length}/{g.lessons.length}</span></div>
 {g.lessons.length?g.lessons.map(l=><div className="lesson" key={l.id}><Link href={'/lessons/'+l.id}>{l.fields.Name}</Link><form action={toggle}><input type="hidden" name="lesson" value={l.id}/><input type="hidden" name="complete" value={String(!done.has(l.id))}/><button className={'check '+(done.has(l.id)?'done':'')} aria-label={(done.has(l.id)?'Mark incomplete: ':'Mark complete: ')+l.fields.Name} aria-pressed={done.has(l.id)}>{done.has(l.id)?'✓':'○'}</button></form></div>):<p className="empty-section muted">No published lessons yet.</p>}</section>)}
 {!groups.length&&<p>No lessons published yet.</p>}</>;
}