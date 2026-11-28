import 'server-only';
import {createHmac} from 'node:crypto';
import { cookies } from 'next/headers';
import { jwtVerify, SignJWT } from 'jose';
import { redirect } from 'next/navigation';
export const USERS='tbl0AwCMM2wlJafSp', SECTIONS='tbljzqB98kkfufMqq', LESSONS='tblYJxNzH5KWIwwZV';
export async function api(table, suffix='', options={}){
 const base=process.env.AIRTABLE_BASE_ID;
 const token=process.env.AIRTABLE_TOKEN;
 if(!base||!token) throw Error('Missing Airtable configuration');
 const res=await fetch('https://api.airtable.com/v0/'+base+'/'+table+suffix,{...options,cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...options.headers}});
 if(!res.ok) throw Error('Airtable request failed: '+res.status);
 return res.json();
}
export async function list(table, params={}){
 let records=[], offset;
 do {const q=new URLSearchParams(params); if(offset)q.set('offset',offset);
 const data=await api(table,'?'+q);records.push(...data.records);offset=data.offset;}while(offset);
 return records;
}
function key(){const s=process.env.SESSION_SECRET;if(!s||s.length<32)throw Error('Missing strong session secret');return new TextEncoder().encode(s);}
function version(hash){return createHmac('sha256',key()).update(String(hash||'')).digest('hex');}
export async function setSession(id,hash){const token=await new SignJWT({version:version(hash)}).setProtectedHeader({alg:'HS256'}).setSubject(id).setIssuedAt().setExpirationTime('7d').sign(key());(await cookies()).set('membership',token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:604800});}
export async function member(){let id,v;try{const token=(await cookies()).get('membership')?.value;if(token){const payload=(await jwtVerify(token,key(),{algorithms:['HS256']})).payload;id=payload.sub;v=payload.version;}}catch{} if(!id||!/^rec[a-zA-Z0-9]+$/.test(id))redirect('/login'); const user=await api(USERS,'/'+id);if(!user.fields.Active||v!==version(user.fields['Password Hash']))redirect('/login');return user;}
export function published(){return list(LESSONS,{filterByFormula:'{Published}=1'});}
export function ordered(items){return [...items].sort((a,b)=>(a.fields.Order??0)-(b.fields.Order??0)||String(a.fields.Name).localeCompare(String(b.fields.Name)));}
