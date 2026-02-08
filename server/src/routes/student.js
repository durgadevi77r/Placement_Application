import { Router } from 'express';
import User from '../models/User.js';
import { authRequired } from '../middleware/auth.js';
import multer from 'multer';
import path from 'path';
import Drive from '../models/Drive.js';

const router = Router();

router.use(authRequired);

router.get('/me', async (req, res) => {
  const me = await User.findById(req.user.id);
  res.json({
    id: me._id,
    email: me.email,
    status: me.status,
    profile: me.profile
  });
});

router.patch('/me', async (req, res) => {
  const allowed = ['fullName', 'department', 'cgpa', 'skills', 'registerNumber', 'resumeUrl'];
  const updates = req.body || {};
  const set = {};
  for (const key of allowed) {
    if (updates[key] !== undefined) set[`profile.${key}`] = updates[key];
  }
  const me = await User.findByIdAndUpdate(req.user.id, { $set: set }, { new: true });
  res.json({ profile: me.profile });
});

router.get('/readiness', async (req, res) => {
  const me = await User.findById(req.user.id);
  const skills = me.profile?.skills || [];
  if (!skills.length) return res.json({ score: 0, level: 'Low', strengths: [], weaknesses: [] });
  const levels = skills.map(s => s.level);
  const score = levels.reduce((a, b) => a + b, 0) / levels.length;
  const level = score >= 7.5 ? 'High' : score >= 5 ? 'Medium' : 'Low';
  const strengths = skills.filter(s => s.level >= 7).map(s => s.name);
  const weaknesses = skills.filter(s => s.level <= 4).map(s => s.name);
  res.json({ score: Number(score.toFixed(2)), level, strengths, weaknesses });
});

// Resume upload (PDF only)
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads');
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const name = `resume_${req.user.id}_${Date.now()}${ext}`;
    cb(null, name);
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') cb(null, true);
  else cb(new Error('Only PDF allowed'));
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

router.post('/me/resume', upload.single('resume'), async (req, res) => {
  const resumeUrl = `/uploads/${req.file.filename}`;
  const me = await User.findByIdAndUpdate(req.user.id, { $set: { 'profile.resumeUrl': resumeUrl } }, { new: true });
  res.json({ resumeUrl: me.profile.resumeUrl });
});

// List my applications with status
router.get('/applications', async (req, res) => {
  const drives = await Drive.find({ 'applicants.studentId': req.user.id });
  const out = drives.map(d => {
    const app = d.applicants.find(a => a.studentId.toString() === req.user.id);
    return { 
      driveId: d._id, 
      company: d.company, 
      role: d.role, 
      status: app?.status || 'Applied',
      rejectionReason: app?.rejectionReason || null
    };
  });
  res.json(out);
});

export default router;
