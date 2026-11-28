import bcrypt from 'bcryptjs';
import {createInterface} from 'node:readline';
import {randomBytes} from 'node:crypto';
const password=randomBytes(18).toString('base64url');
console.log('Temporary password:',password);
console.log('Password Hash:',await bcrypt.hash(password,12));
