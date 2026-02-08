import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { signAccessToken, signRefreshToken, verifyRefresh } from '../utils/jwt.js';

const router = Router();

router.post('/signup-student', async (req, res) => {
  try {
    const { fullName, email, password } = req.body;
    if (!fullName || !email || !password)
      return res.status(400).json({ error: 'Missing required fields' });

    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ error: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, 12);
    const student = await User.create({
      email,
      passwordHash,
      role: 'student',
      status: 'Pending',
      profile: { fullName, skills: [] }
    });

    return res.status(201).json({ message: 'Signup successful. Await approval.', id: student._id });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    const payload = { id: user._id.toString(), role: user.role };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);
    return res.json({ accessToken, refreshToken, role: user.role, status: user.status });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
});

router.post('/refresh', (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ error: 'Missing refresh token' });
    const decoded = verifyRefresh(refreshToken);
    const accessToken = signAccessToken({ id: decoded.id, role: decoded.role });
    return res.json({ accessToken });
  } catch (e) {
    return res.status(401).json({ error: 'Invalid refresh token' });
  }
});

export default router;
