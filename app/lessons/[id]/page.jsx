import Link from 'next/link';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';
import {airtableMarkdown} from '../../../lib/airtable-markdown';
import {notFound} from 'next/navigation';
import {member,api,validId,LESSONS} from '../../../lib/data';
import {toggle} from '../../actions';
export const dynamic='force-dynamic';
function videoId(value){try{if(/^[\w-]{11}$/.test(value))return value;const u=new URL(value);let id;if(u.hostname==='youtu.be')id=u.pathname.slice(1);else if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname))id=u.searchParams.get('v')||u.pathname.split('/')[2];return /^[\w-]{11}$/.test(id||'')?id:null;}catch{return null;}}
export default async function Lesson({params}){const u=await member(),{id}=await params;if(!validId(id))notFound();let lesson;try{lesson=await api(LESSONS,'/'+id);}catch(e){if(e.message.endsWith('404'))notFound();throw e;}if(!lesson.fields.Published)notFound();const f=lesson.fields,vid=videoId(f.Video||''),done=(u.fields['Completed Lessons']||[]).includes(id);return <><header><Link href="/">← All lessons</Link></header><h1>{f.Name}</h1>{vid&&<iframe title={f.Name+' video'} src={'https://www.youtube-nocookie.com/embed/'+vid} allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>}<article className="lesson-article"><Markdown skipHtml remarkPlugins={[remarkGfm,remarkBreaks]}>{airtableMarkdown(f.Article)}</Markdown></article>{f.Download?.[0]&&<div className="lesson-download"><a className="download-button" href={'/api/lessons/'+id+'/download'} download>Download file</a><span className="muted">{f.Download[0].filename}</span></div>}<form action={toggle}><input type="hidden" name="lesson" value={id}/><input type="hidden" name="complete" value={String(!done)}/><button>{done?'✓ Completed — mark incomplete':'Mark complete'}</button></form></>}