import {ArrowLeft,UserRound,Download,FileText} from 'lucide-react';
import Link from 'next/link';
import {member,published,list,ordered,SECTIONS} from '../../lib/data';
export const dynamic='force-dynamic';
export default async function Downloads(){
 await member();
 const [allLessons,allSections]=await Promise.all([published(),list(SECTIONS)]);
 const lessons=ordered(allLessons.filter(l=>l.fields.Published&&l.fields.Download?.[0]?.url));
 const sections=ordered(allSections.filter(s=>s.fields.Name?.trim()));
 const groups=sections.map(s=>({id:s.id,name:s.fields.Name,lessons:lessons.filter(l=>(l.fields.Section||[]).includes(s.id)||(s.fields.Lessons||[]).includes(l.id))})).filter(g=>g.lessons.length);
 const assigned=new Set(groups.flatMap(g=>g.lessons.map(l=>l.id)));
 const other=lessons.filter(l=>!assigned.has(l.id));
 if(other.length)groups.push({id:'other',name:'Other lessons',lessons:other});
 return <><header><Link href="/" className="icon-label"><ArrowLeft size={16} strokeWidth={1.8} aria-hidden="true"/>All lessons</Link><Link href="/account" className="icon-label"><UserRound size={16} strokeWidth={1.8} aria-hidden="true"/>Account</Link></header>
 <h1>Downloads</h1><p className="muted">{lessons.length} {lessons.length===1?'resource':'resources'} available</p>
 {groups.map(g=><section className="course-section" key={g.id}><div className="section-heading"><h2>{g.name}</h2><span className="muted">{g.lessons.length}</span></div>
 {g.lessons.map(l=>{const file=l.fields.Download[0];return <div className="download-row" key={l.id}><div className="download-info"><div className="resource-file"><FileText size={20} strokeWidth={1.8} aria-hidden="true"/><div><strong>{file.filename||'Download file'}</strong><Link href={'/lessons/'+l.id} className="download-lesson">{l.fields.Name||'Untitled lesson'}</Link></div></div></div><a className="download-button" href={'/api/lessons/'+l.id+'/download'} download aria-label={'Download '+(file.filename||'file')}><Download size={16} strokeWidth={1.8} aria-hidden="true"/>Download</a></div>})}</section>)}
 {!lessons.length&&<p className="muted">No downloads available yet. Resources will appear here when they are added to published lessons.</p>}</>;
}
