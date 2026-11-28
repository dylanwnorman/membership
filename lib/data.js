import 'server-only';
import {createHmac} from 'node:crypto';
import {cookies} from 'next/headers';
import {jwtVerify,SignJWT} from 'jose';
import {redirect} from 'next/navigation';
export const SHOPS='tblgrd16xQLUOqacn';
export const USERS='tbl0AwCMM2wlJafSp',SECTIONS='tbljzqB98kkfufMqq',LESSONS='tblYJxNzH5KWIwwZV';
export function validId(id){return /^rec[A-Za-z0-9]{14}$/.test(String(id));}
export async function api(table,suffix='',options={}){
 const base=process.env.AIRTABLE_BASE_ID,token=process.env.AIRTABLE_TOKEN;
 if(!base||!token)throw Error('Missing Airtable configuration');
 const res=await fetch('https://api.airtable.com/v0/'+base+'/'+table+suffix,{...options,cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'}});
 if(!res.ok){const detail=await res.json().catch(()=>null);const type=detail?.error?.type;console.error('Airtable request failed',{table,method:options.method||'GET',status:res.status,type:typeof type==='string'&&/^[A-Z0-9_]+$/.test(type)?type:'UNKNOWN'});throw Error('Database request failed: '+res.status);}
 return res.json();
}
export async function list(table,params={}){
 let records=[],offset;
 do{const q=new URLSearchParams(params.published?{filterByFormula:'{Published}=1'}:params.email?{filterByFormula:'LOWER(TRIM({Email}))='+JSON.stringify(params.email)}:{});
 if(offset)q.set('offset',offset);const r=await api(table,'?'+q);records.push(...r.records);offset=r.offset;}while(offset);return records;
}
function key(){const s=process.env.SESSION_SECRET;if(!s||s.length<32)throw Error('Missing strong session secret');return new TextEncoder().encode(s);}
function version(hash){return createHmac('sha256',key()).update(String(hash||'')).digest('hex');}
export async function setSession(id,hash){const token=await new SignJWT({version:version(hash),backend:'airtable'}).setProtectedHeader({alg:'HS256'}).setSubject(String(id)).setIssuedAt().setExpirationTime('7d').sign(key());(await cookies()).set('membership',token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:604800});}
export async function hasMembershipAccess(user){
 if(user?.fields?.Active!==true)return false;
 if(user.fields.Administrator===true)return true;
 const ids=user.fields.Shop;
 if(!Array.isArray(ids)||ids.length!==1||!validId(ids[0]))return false;
 try{const shop=await api(SHOPS,'/'+ids[0]);return shop.fields.Active===true;}catch(e){if(e.message.endsWith('404'))return false;throw e;}
}
export async function member(){let payload;try{const token=(await cookies()).get('membership')?.value;if(token)payload=(await jwtVerify(token,key(),{algorithms:['HS256']})).payload;}catch{} if(!payload||!validId(payload.sub)||(payload.backend||'airtable')!=='airtable')redirect('/login');let user;try{user=await api(USERS,'/'+payload.sub);}catch(e){if(e.message.endsWith('404'))redirect('/login');throw e;}if(payload.version!==version(user.fields['Password Hash']))redirect('/login');if(!await hasMembershipAccess(user))redirect('/login?error=access');return user;}
export function published(){return list(LESSONS,{published:true});}
export function ordered(items){return [...items].sort((a,b)=>(a.fields.Order??0)-(b.fields.Order??0)||String(a.fields.Name).localeCompare(String(b.fields.Name)));}

export async function administrator(){const u=await member();if(u.fields.Administrator!==true)redirect('/');return u;}
