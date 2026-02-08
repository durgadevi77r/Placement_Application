import bcrypt from 'bcryptjs';
import User from '../models/User.js';

export async function ensureSeedAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.warn('Admin seed skipped: ADMIN_EMAIL/ADMIN_PASSWORD not set');
    return;
  }
  const existing = await User.findOne({ email });
  if (existing) return;
  const passwordHash = await bcrypt.hash(password, 12);
  await User.create({
    email,
    passwordHash,
    role: 'admin',
    status: 'Approved',
    profile: { fullName: 'Placement Officer' }
  });
  console.log('Seeded admin account:', email);
}
