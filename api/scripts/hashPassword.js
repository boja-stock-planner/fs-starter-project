import bcrypt from 'bcrypt';
import { BCRYPT_COST } from '../src/modules/auth/auth.service.js';

if (!process.argv[2]) throw new Error('Sandi wajib diberikan sebagai argumen.');
console.log(await bcrypt.hash(process.argv[2], BCRYPT_COST));
