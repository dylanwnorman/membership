'use server';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { api,list,member,setSession,USERS,LESSONS } from '../lib/data';
export async function login(form){
 const email=String(form.get('email')||'').trim().toLowerCase(),password=String(form.get('password')||'');
 if(!email||email.length>254||Buffer.byteLength(password,'utf8')>72||!password)redirect('/login?error=1');
 const escaped=email.replace(/\\/g,'\\\\').replace(/"/g,'\\"');
 const users=await list(USERS,{filterByFormula:'LOWER({Email})="'+escaped+'"'});
 const u=users.length===1?users[0]:null;
 const hash=u?.fields['Password Hash'];
 const valid=await bcrypt.compare(password,typeof hash==='string'&&hash.startsWith('$2')?hash:'$2b$12$C6UzMDM.H6dfI/f/IKcEe.4L8Q9k4HHOCv0m0UKfPjBXs.WFpM8nW').catch(()=>false);
 if(!u?.fields.Active||!hash||!valid)redirect('/login?error=1');
 await setSession(u.id,hash);redirect('/');
}
export async function logout(){(await cookies()).delete('membership');redirect('/login');}
export async function toggle(form){const u=await member();const id=String(form.get('lesson')||'');if(!/^rec[a-zA-Z0-9]+$/.test(id))throw Error('Invalid lesson');const lesson=await api(LESSONS,'/'+id);if(!lesson.fields.Published)throw Error('Unavailable lesson');const completed=new Set(u.fields['Completed Lessons']||[]);if(form.get('complete')==='true')completed.add(id);else completed.delete(id);await api(USERS,'/'+u.id,{method:'PATCH',body:JSON.stringify({fields:{'Completed Lessons':[...completed]}})});revalidatePath('/');revalidatePath('/lessons/'+id);}

export async function changePassword(form){
 const u=await member();
 const old=String(form.get('current')||''),next=String(form.get('new')||''),confirm=String(form.get('confirm')||'');
 if(next!==confirm||next.length<12||Buffer.byteLength(next,'utf8')>72||Buffer.byteLength(old,'utf8')>72||next===old)redirect('/account?error=policy');
 if(!await bcrypt.compare(old,String(u.fields['Password Hash']||'')).catch(()=>false))redirect('/account?error=current');
 const hash=await bcrypt.hash(next,12);
 await api(USERS,'/'+u.id,{method:'PATCH',body:JSON.stringify({fields:{'Password Hash':hash}})});
 await setSession(u.id,hash);redirect('/account?success=1');
}
