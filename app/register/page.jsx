import Link from 'next/link';
import {register} from '../actions';
export default async function Register({searchParams}){
 const p=await searchParams;
 return <section className="login"><h1>Create Account</h1><form action={register}>
 <label>Full name<input name="name" required maxLength={120} autoComplete="name"/></label>
 <label>Email<input name="email" type="email" required maxLength={254} autoComplete="email"/></label>
 <label>Shop code<input name="code" type="password" required maxLength={256} autoComplete="off"/></label>
 <label>Password<input name="password" type="password" minLength={12} maxLength={72} required autoComplete="new-password"/></label>
 <label>Confirm password<input name="confirm" type="password" minLength={12} maxLength={72} required autoComplete="new-password"/></label>
 {p.error&&<p role="alert">{p.error==='service'?'Registration is temporarily unavailable. Try signing in if you already created your account.':p.error==='existing'?'An account already exists for this email. Please sign in or contact your administrator.':'Unable to register. Check your details and shop code. Passwords must match and be at least 12 characters.'}</p>}
 <button>Create Account</button></form><p><Link href="/login">Back to Sign In</Link></p></section>;
}