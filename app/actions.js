'use server';
import bcrypt from 'bcryptjs';
import {randomBytes} from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { api,list,member,setSession,validId,administrator,hasMembershipAccess,USERS,LESSONS,SHOPS } from '../lib/data';
export async function login(form){
 const email=String(form.get('email')||'').trim().toLowerCase(),password=String(form.get('password')||'');
 if(!email||email.length>254||Buffer.byteLength(password,'utf8')>72||!password)redirect('/login?error=1');
 const users=await list(USERS,{email});
 const u=users.length===1?users[0]:null;
 const hash=u?.fields['Password Hash'];
 const valid=await bcrypt.compare(password,typeof hash==='string'&&hash.startsWith('$2')?hash:'$2b$12$C6UzMDM.H6dfI/f/IKcEe.4L8Q9k4HHOCv0m0UKfPjBXs.WFpM8nW').catch(()=>false);
 if(!u||!hash||!valid)redirect('/login?error=1');
 if(!await hasMembershipAccess(u))redirect('/login?error=access');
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
export async function register(form){
 const {name,email,valid}=identity(form),password=String(form.get('password')||''),confirm=String(form.get('confirm')||''),code=String(form.get('code')||'');
 if(!code.trim()||code.length>256||!valid||password!==confirm||password.length<12||Buffer.byteLength(password,'utf8')>72)redirect('/register?error=1');
 let shops,existing;
 try{shops=(await list(SHOPS)).filter(s=>s.fields.Code===code);if(shops.length===1)existing=await list(USERS,{email});}catch{redirect('/register?error=service');}
 if(shops.length!==1||shops[0].fields.Active!==true)redirect('/register?error=1');
 if(existing.length)redirect('/register?error=existing');
 let created,hash;
 try{hash=await bcrypt.hash(password,12);
 created=await api(USERS,'',{method:'POST',body:JSON.stringify({fields:{Name:name,Email:email,Active:true,Administrator:false,Shop:[shops[0].id],'Password Hash':hash}})});
 if(!validId(created.id)||created.fields?.Active!==true)throw Error('Account creation incomplete');
 if(!await hasMembershipAccess(created))throw Error('Membership unavailable');
 await setSession(created.id,hash);
 }catch{redirect('/register?error=service');}
 redirect('/');
}
export async function createMember(previous,form){
 await administrator();
 const {name,email,valid}=identity(form);
 if(!valid)return {error:'Enter a valid name and email.'};
 const shopId=String(form.get('shop')||'');
 if(!validId(shopId))return {error:'Select a shop.'};
 const shops=await list(SHOPS);if(!shops.some(s=>s.id===shopId&&s.fields.Name&&s.fields.Active===true))return {error:'Select an active shop.'};
 if((await list(USERS,{email})).length)return {error:'An account already uses this email.'};
 const password=randomBytes(24).toString('base64url'),hash=await bcrypt.hash(password,12);
 await api(USERS,'',{method:'POST',body:JSON.stringify({fields:{Name:name,Email:email,Active:form.get('active')==='on',Administrator:false,Shop:[shopId],'Password Hash':hash}})});
 revalidatePath('/account');return {email,password};
}
export async function setMemberAccess(form){
 const admin=await administrator(),id=String(form.get('id')||'');if(!validId(id)||id===admin.id)throw Error('Invalid member');
 const target=await api(USERS,'/'+id);if(target.fields.Administrator)throw Error('Manage administrator access in Airtable');
 await api(USERS,'/'+id,{method:'PATCH',body:JSON.stringify({fields:{Active:form.get('active')==='true'}})});revalidatePath('/account');
}

export async function setShopAccess(form){
 await administrator();
 const id=String(form.get('id')||'');if(!validId(id))throw Error('Invalid shop');
 const shop=await api(SHOPS,'/'+id);if(!shop.fields.Name)throw Error('Invalid shop');
 await api(SHOPS,'/'+id,{method:'PATCH',body:JSON.stringify({fields:{Active:form.get('active')==='true'}})});
 revalidatePath('/account');
}

export async function updateProfile(form){
 const u=await member(),{name,email,valid}=identity(form);
 const current=String(form.get('current')||'');
 if(!valid)redirect('/account?profileError=invalid');
 if(!current||Buffer.byteLength(current,'utf8')>72||!await bcrypt.compare(current,String(u.fields['Password Hash']||'')).catch(()=>false))redirect('/account?profileError=current');
 let matches;
 try{matches=await list(USERS,{email});}catch{redirect('/account?profileError=service');}
 if(matches.some(m=>m.id!==u.id))redirect('/account?profileError=duplicate');
 try{await api(USERS,'/'+u.id,{method:'PATCH',body:JSON.stringify({fields:{Name:name,Email:email}})});}catch{redirect('/account?profileError=service');}
 revalidatePath('/account');revalidatePath('/');
 redirect('/account?profileSuccess=1');
}
