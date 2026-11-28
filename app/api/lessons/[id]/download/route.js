import {member,api,validId,LESSONS} from '../../../../../lib/data';
export const runtime='nodejs';
export const dynamic='force-dynamic';

function allowed(value){
 const u=new URL(value);
 const h=u.hostname.toLowerCase();
 if(u.protocol!=='https:'||u.username||u.password||u.port||!(h==='airtableusercontent.com'||h.endsWith('.airtableusercontent.com')||h==='dl.airtable.com'))throw new Error('Unexpected attachment host');
 return u;
}
function fail(message,status){return new Response(message,{status,headers:{'Cache-Control':'private, no-store','Content-Type':'text/plain; charset=utf-8'}});}
export async function GET(request,{params}){
 await member();
 const {id}=await params;
 if(!validId(id))return fail('File not found.',404);
 let lesson;
 try{lesson=await api(LESSONS,'/'+id);}catch(e){if(e.message.endsWith('404'))return fail('File not found.',404);return fail('Download temporarily unavailable.',502);}
 const file=lesson.fields.Download?.[0];
 if(!lesson.fields.Published||!file?.url)return fail('File not found.',404);
 try{
  let url=allowed(file.url),upstream;
  for(let i=0;i<4;i++){
   upstream=await fetch(url,{cache:'no-store',redirect:'manual'});
   if(![301,302,303,307,308].includes(upstream.status))break;
   const location=upstream.headers.get('location');await upstream.body?.cancel();
   if(!location)return fail('Download temporarily unavailable.',502);
   url=allowed(new URL(location,url));
  }
  if(!upstream?.ok||!upstream.body)return fail('Download temporarily unavailable.',502);
  const name=String(file.filename||'download').replace(/[\x00-\x1f\x7f/\\]/g,'_');
  const ascii=name.replace(/[^\x20-\x7e]|["\\]/g,'_')||'download';
  const utf8=encodeURIComponent(name).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
  return new Response(upstream.body,{headers:{'Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="'+ascii+'"; filename*=UTF-8\'\''+utf8,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
 }catch{return fail('Download temporarily unavailable.',502);}
}
