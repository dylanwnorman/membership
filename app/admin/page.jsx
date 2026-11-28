import Link from 'next/link';
import {administrator,list,USERS} from '../../lib/data';
import {setMemberAccess} from '../actions';
import MemberForm from './MemberForm';
export const dynamic='force-dynamic';
export default async function Admin(){const admin=await administrator(),users=await list(USERS);return <><header><Link href="/">← All lessons</Link></header><h1>Administration</h1><h2>Add member</h2><MemberForm/><h2>Members</h2>{users.map(u=><div className="lesson" key={u.id}><div><strong>{u.fields.Name}</strong><div className="muted">{u.fields.Email}</div><small>{u.fields.Administrator?'Administrator':u.fields.Active?'Active':'Inactive / awaiting approval'}</small></div>{!u.fields.Administrator&&u.id!==admin.id&&<form action={setMemberAccess}><input type="hidden" name="id" value={u.id}/><input type="hidden" name="active" value={String(!u.fields.Active)}/><button>{u.fields.Active?'Deactivate':'Approve / activate'}</button></form>}</div>)}</>}