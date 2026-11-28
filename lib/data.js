import 'server-only';
import {createHmac} from 'node:crypto';
import {cookies} from 'next/headers';
import {jwtVerify,SignJWT} from 'jose';
import {redirect} from 'next/navigation';
export const USERS='1349276',SECTIONS='1349274',LESSONS='1349275';
const legacy={ [USERS]:'tbl0AwCMM2wlJafSp',[SECTIONS]:'tbljzqB98kkfufMqq',[LESSONS]:'tblYJxNzH5KWIwwZV'};
function enabled(){return process.env.MEMBERSHIP_BACKEND==='baserow';}
export function validId(id){return enabled()?/^[1-9][0-9]*$/.test(String(id)):/^rec[A-Za-z0-9]{14}$/.test(String(id));}
function normalize(row){const {id,order,...fields}=row;for(const k of ['Section','Lessons','Users','Completed Lessons'])if(Array.isArray(fields[k]))fields[k]=fields[k].map(x=>String(x.id??x));if(fields.Status&&typeof fields.Status==='object')fields.Status=fields.Status.value;return {id:String(id),fields};}
export async function api(table,suffix='',options={}){
 const baserow=enabled(),token=baserow?process.env.BASEROW_TOKEN:process.env.AIRTABLE_TOKEN;
 if(!token)throw Error('Missing database configuration');
 let url,body=options.body;
 if(baserow){
  const base=(process.env.BASEROW_API_URL||'https://api.baserow.io').replace(/\/$/,'');
  const row=suffix.startsWith('/')?suffix.slice(1):'';
  if(!validId(row))throw Error('Invalid row ID');
  url=base+'/api/database/rows/table/'+table+'/'+row+'/?user_field_names=true';
  if(body){const fields=JSON.parse(body).fields;for(const k of ['Section','Completed Lessons'])if(Array.isArray(fields[k]))fields[k]=fields[k].map(Number);body=JSON.stringify(fields);}
 }else{if(!process.env.AIRTABLE_BASE_ID)throw Error('Missing Airtable configuration');url='https://api.airtable.com/v0/'+process.env.AIRTABLE_BASE_ID+'/'+legacy[table]+suffix;}
 const res=await fetch(url,{...options,body,cache:'no-store',headers:{Authorization:(baserow?'Token ':'Bearer ')+token,'Content-Type':'application/json'}});
 if(!res.ok)throw Error('Database request failed: '+res.status);
 const result=await res.json();return baserow?normalize(result):result;
}
export async function list(table,params={}){
 let records=[];
 if(!enabled()){let offset;do{const q=new URLSearchParams(params.published?{filterByFormula:'{Published}=1'}:params.email?{filterByFormula:'LOWER({Email})='+JSON.stringify(params.email)}:{});if(offset)q.set('offset',offset);const r=await api(table,'?'+q);records.push(...r.records);offset=r.offset;}while(offset);return records;}
 const token=process.env.BASEROW_TOKEN;if(!token)throw Error('Missing Baserow token');
 const base=(process.env.BASEROW_API_URL||'https://api.baserow.io').replace(/\/$/,'');let page=1;
 do{const q=new URLSearchParams({user_field_names:'true',size:'200',page:String(page)});
 if(params.email)q.set('filter__field_12668540__equal',params.email);
 if(params.published)q.set('filter__field_12668536__boolean','true');
 const res=await fetch(base+'/api/database/rows/table/'+table+'/?'+q,{cache:'no-store',headers:{Authorization:'Token '+token}});
 if(!res.ok)throw Error('Database request failed: '+res.status);
 const r=await res.json();records.push(...r.results.map(normalize));if(!r.next)break;page++;
 }while(true);
 return records.filter(r=>(!params.email||String(r.fields.Email||'').trim().toLowerCase()===params.email)&&(!params.published||r.fields.Published===true));
}
function key(){const s=process.env.SESSION_SECRET;if(!s||s.length<32)throw Error('Missing strong session secret');return new TextEncoder().encode(s);}
function version(hash){return createHmac('sha256',key()).update(String(hash||'')).digest('hex');}
export async function setSession(id,hash){const token=await new SignJWT({version:version(hash),backend:enabled()?'baserow':'airtable'}).setProtectedHeader({alg:'HS256'}).setSubject(String(id)).setIssuedAt().setExpirationTime('7d').sign(key());(await cookies()).set('membership',token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:604800});}
export async function member(){let payload;try{const token=(await cookies()).get('membership')?.value;if(token)payload=(await jwtVerify(token,key(),{algorithms:['HS256']})).payload;}catch{} if(!payload||!validId(payload.sub)||(payload.backend||'airtable')!==(enabled()?'baserow':'airtable'))redirect('/login');let user;try{user=await api(USERS,'/'+payload.sub);}catch(e){if(e.message.endsWith('404'))redirect('/login');throw e;}if(!user.fields.Active||payload.version!==version(user.fields['Password Hash']))redirect('/login');return user;}
export function published(){return list(LESSONS,{published:true});}
export function ordered(items){return [...items].sort((a,b)=>(a.fields.Order??0)-(b.fields.Order??0)||String(a.fields.Name).localeCompare(String(b.fields.Name)));}
