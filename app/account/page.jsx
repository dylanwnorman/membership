import {ArrowLeft,LogOut,UserRound,LockKeyhole,Save} from 'lucide-react';
import Link from 'next/link';
import {member,api,validId,SHOPS} from '../../lib/data';
import {changePassword,updateProfile,logout} from '../actions';
import AdminSection from './AdminSection';
export const dynamic='force-dynamic';
export default async function Account({searchParams}){
 const user=await member(),p=await searchParams,f=user.fields;
 const shopIds=Array.isArray(f.Shop)?f.Shop.filter(validId):[];
 const shops=await Promise.all(shopIds.map(async id=>{try{return await api(SHOPS,'/'+id);}catch(e){if(e.message.endsWith('404'))return null;throw e;}}));
 const shopName=shops.map(s=>s?.fields.Name).filter(Boolean).join(', ')||'No shop assigned';
 const profileErrors={invalid:'Enter a valid name and email address.',current:'Current password is incorrect.',duplicate:'This email address is already in use.',service:'Unable to save your profile. Please try again.'};
 return <><header><Link href="/" className="icon-label"><ArrowLeft size={16} strokeWidth={1.8} aria-hidden="true"/>All lessons</Link><form action={logout}><button className="plain icon-label"><LogOut size={16} strokeWidth={1.8} aria-hidden="true"/>Sign out</button></form></header><h1>Account</h1>
 <section className="account-panel"><h2 className="icon-label"><UserRound size={20} strokeWidth={1.8} aria-hidden="true"/>Profile</h2><dl className="profile-details"><dt>Shop</dt><dd>{shopName}</dd><dt>Role</dt><dd>{f.Administrator===true?'Administrator':'Member'}</dd><dt>Membership</dt><dd>Active</dd></dl>
 <form className="account-form" action={updateProfile}><label>Full name<input name="name" defaultValue={f.Name||''} required maxLength={120} autoComplete="name"/></label><label>Email<input name="email" type="email" defaultValue={f.Email||''} required maxLength={254} autoComplete="email"/></label><label>Current password<input name="current" type="password" autoComplete="current-password" required maxLength={72}/></label><p className="muted">Confirm your current password to save profile changes. Your email is your sign-in address.</p>{p.profileError&&<p role="alert">{profileErrors[p.profileError]||profileErrors.service}</p>}{p.profileSuccess&&<p role="status">Profile updated successfully.</p>}<button className="icon-label"><Save size={16} strokeWidth={1.8} aria-hidden="true"/>Save profile</button></form></section>
 <section className="account-panel"><h2 className="icon-label"><LockKeyhole size={20} strokeWidth={1.8} aria-hidden="true"/>Change password</h2><form className="account-form" action={changePassword}><label>Current password<input name="current" type="password" autoComplete="current-password" required maxLength={72}/></label><label>New password<input name="new" type="password" autoComplete="new-password" required minLength={12} maxLength={72}/></label><label>Confirm new password<input name="confirm" type="password" autoComplete="new-password" required minLength={12} maxLength={72}/></label><p className="muted">Use at least 12 characters, no more than 72 UTF-8 bytes, and a different password.</p>{p.error&&<p role="alert">{p.error==='current'?'Current password is incorrect.':'Passwords must match and meet the requirements.'}</p>}{p.success&&<p role="status">Password updated successfully.</p>}<button className="icon-label"><LockKeyhole size={16} strokeWidth={1.8} aria-hidden="true"/>Update password</button></form></section>
 {f.Administrator===true&&<AdminSection/>}</>;
}
