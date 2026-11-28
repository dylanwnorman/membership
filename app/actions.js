'use server';
import bcrypt from 'bcryptjs';
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { api,list,member,setSession,validId,administrator,USERS,LESSONS } from '../lib/data';
export async function login(form){
 const email=String(form.get('email')||'').trim().toLowerCase(),password=String(form.get('password')||'');
 if(!email||email.length>254||Buffer.byteLength(password,'utf8')>72||!password)redirect('/login?error=1');
 const users=await list(USERS,{email});
 const u=users.length===1?users[0]:null;
 const hash=u?.fields['Password Hash'];
 const valid=await bcrypt.compare(password,typeof hash==='string'&&hash.startsWith('$2')?hash:'$2b$12$C6UzMDM.H6dfI/f/IKcEe.4L8Q9k4HHOCv0m0UKfPjBXs.WFpM8nW').catch(()=>false);
 if(!u?.fields.Active||!hash||!valid)redirect('/login?error=1');
 await setSession(u.id,hash);redirect('/');
}
export async function logout(){(await cookies()).delete('membership');redirect('/login');}
export async function toggle(form){const u=await member();const id=String(form.get('lesson')||'');if(!validId(id))throw Error('Invalid lesson');const lesson=await api(LESSONS,'/'+id);if(!lesson.fields.Published)throw Error('Unavailable lesson');const completed=new Set(u.fields['Completed Lessons']||[]);if(form.get('complete')==='true')completed.add(id);else completed.delete(id);await api(USERS,'/'+u.id,{method:'PATCH',body:JSON.stringify({fields:{'Completed Lessons':[...completed]}})});revalidatePath('/');revalidatePath('/lessons/'+id);}

export async function changePassword(form){
 const u=await member();
 const old=String(form.get('current')||''),next=String(form.get('new')||''),confirm=String(form.get('confirm')||'');
 if(next!==confirm||next.length<12||Buffer.byteLength(next,'utf8')>72||Buffer.byteLength(old,'utf8')>72||next===old)redirect('/account?error=policy');
 if(!await bcrypt.compare(old,String(u.fields['Password Hash']||'')).catch(()=>false))redirect('/account?error=current');
 const hash=await bcrypt.hash(next,12);
 await api(USERS,'/'+u.id,{method:'PATCH',body:JSON.stringify({fields:{'Password Hash':hash}})});
 await setSession(u.id,hash);redirect('/account?success=1');
}

function identity(form){const name=String(form.get('name')||'').trim(),email=String(form.get('email')||'').trim().toLowerCase();return {name,email,valid:name.length>0&&name.length<=120&&email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)};}
function same(a,b){return timingSafeEqual(createHash('sha256').update(a).digest(),createHash('sha256').update(b).digest());}
export async function register(form){
 const {name,email,valid}=identity(form),password=String(form.get('password')||''),confirm=String(form.get('confirm')||''),code=String(form.get('code')||''),secret=process.env.COMPANY_CODE;
 if(!secret||secret.length<16||code.length>256||!same(code,secret)||!valid||password!==confirm||password.length<12||Buffer.byteLength(password,'utf8')>72)redirect('/register?error=1');
 if((await list(USERS,{email})).length)redirect('/register?submitted=1');
 const hash=await bcrypt.hash(password,12);
 await api(USERS,'',{method:'POST',body:JSON.stringify({fields:{Name:name,Email:email,Active:false,Administrator:false,'Password Hash':hash}})});
 redirect('/register?submitted=1');
}
export async function createMember(previous,form){
 await administrator();
 const {name,email,valid}=identity(form);
 if(!valid)return {error:'Enter a valid name and email.'};
 if((await list(USERS,{email})).length)return {error:'An account already uses this email.'};
 const password=randomBytes(24).toString('base64url'),hash=await bcrypt.hash(password,12);
 await api(USERS,'',{method:'POST',body:JSON.stringify({fields:{Name:name,Email:email,Active:form.get('active')==='on',Administrator:false,'Password Hash':hash}})});
 revalidatePath('/admin');return {email,password};
}
export async function setMemberAccess(form){
 const admin=await administrator(),id=String(form.get('id')||'');if(!validId(id)||id===admin.id)throw Error('Invalid member');
 const target=await api(USERS,'/'+id);if(target.fields.Administrator)throw Error('Manage administrator access in Airtable');
 await api(USERS,'/'+id,{method:'PATCH',body:JSON.stringify({fields:{Active:form.get('active')==='true'}})});revalidatePath('/admin');
}
