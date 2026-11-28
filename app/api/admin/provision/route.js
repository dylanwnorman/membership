import {randomBytes,timingSafeEqual} from 'node:crypto';
import bcrypt from 'bcryptjs';
import {api,list,USERS} from '../../../../lib/data';
export const runtime='nodejs';
export async function POST(request){
 const secret=process.env.PROVISION_SECRET;
 const supplied=request.headers.get('authorization')||'';
 const expected='Bearer '+secret;
 if(!secret||secret.length<32||Buffer.byteLength(supplied)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(supplied),Buffer.from(expected)))return Response.json({error:'Unauthorized'},{status:401});
 try{
 const {recordId}=await request.json();
 if(typeof recordId!=='string'||!/^rec[A-Za-z0-9]{14}$/.test(recordId))return Response.json({error:'Invalid record ID'},{status:400});
 const user=await api(USERS,'/'+recordId);
 if(user.fields.Status!=='Deploy'||user.fields['Password Hash'])return Response.json({error:'Requires Deploy status and an empty Password Hash'},{status:409});
 const email=String(user.fields.Email||'').trim().toLowerCase();
 if(!email||!email.includes('@'))return Response.json({error:'Email required'},{status:400});
 const escaped=email.replace(/\\/g,'\\\\').replace(/"/g,'\\"');
 const matches=await list(USERS,{filterByFormula:'LOWER({Email})="'+escaped+'"'});
 if(matches.length!==1||matches[0].id!==recordId)return Response.json({error:'Email must be unique'},{status:409});
 const password=randomBytes(24).toString('base64url');
 const hash=await bcrypt.hash(password,12);
 await api(USERS,'/'+recordId,{method:'PATCH',body:JSON.stringify({fields:{'Password Hash':hash,Active:true}})});
 return Response.json({temporaryPassword:password},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Provisioning failed'},{status:500});}
}
