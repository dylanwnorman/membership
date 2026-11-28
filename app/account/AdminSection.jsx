import {ShieldCheck,Building2,Users,UserPlus} from 'lucide-react';
import {administrator,list,USERS,SHOPS} from '../../lib/data';
import {setMemberAccess,setShopAccess} from '../actions';
import MemberForm from '../admin/MemberForm';
export default async function AdminSection(){
 const admin=await administrator(),[users,allShops]=await Promise.all([list(USERS),list(SHOPS)]);
 const shops=allShops.filter(s=>s.fields.Name),shopOptions=shops.filter(s=>s.fields.Active===true).map(s=>({id:s.id,name:s.fields.Name}));
 const byId=new Map(shops.map(s=>[s.id,s]));
 return <section className="account-panel admin-panel" id="administration"><h2 className="icon-label"><ShieldCheck size={20} strokeWidth={1.8} aria-hidden="true"/>Administration</h2>
 <h3 className="icon-label"><Building2 size={16} strokeWidth={1.8} aria-hidden="true"/>Shops</h3>{shops.map(s=><div className="lesson" key={s.id}><div><strong>{s.fields.Name}</strong><div className="muted">{s.fields.Active===true?'Active':'Suspended'} · {users.filter(u=>(u.fields.Shop||[]).includes(s.id)).length} members</div></div><form action={setShopAccess}><input type="hidden" name="id" value={s.id}/><input type="hidden" name="active" value={String(s.fields.Active!==true)}/><button>{s.fields.Active===true?'Suspend shop':'Activate shop'}</button></form></div>)}
 {!shops.length&&<p>No shops yet. Add a shop in Airtable.</p>}
 <h3 className="icon-label"><UserPlus size={16} strokeWidth={1.8} aria-hidden="true"/>Add member</h3><MemberForm shops={shopOptions}/><h3 className="icon-label"><Users size={16} strokeWidth={1.8} aria-hidden="true"/>Members</h3>
 {users.map(u=>{const ids=u.fields.Shop||[],shop=ids.length===1?byId.get(ids[0]):null;const status=u.fields.Administrator?'Administrator':!u.fields.Active?'Inactive':shop?.fields.Active===true?'Active':'Shop access unavailable';return <div className="lesson" key={u.id}><div><strong>{u.fields.Name}</strong><div className="muted">{u.fields.Email}</div><div className="muted">{ids.map(id=>byId.get(id)?.fields.Name).filter(Boolean).join(', ')||'No shop assigned'}</div><small>{status}</small></div>{!u.fields.Administrator&&u.id!==admin.id&&<form action={setMemberAccess}><input type="hidden" name="id" value={u.id}/><input type="hidden" name="active" value={String(!u.fields.Active)}/><button>{u.fields.Active?'Deactivate':'Activate'}</button></form>}</div>})}</section>;
}