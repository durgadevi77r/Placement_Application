import { Router } from 'express';
import Drive from '../models/Drive.js';
import User from '../models/User.js';
import { authRequired, requireRole, requireApproved } from '../middleware/auth.js';
import { verifyAccess } from '../utils/jwt.js';

const router = Router();

// SSE clients registry - global for drive updates
const sseClients = new Set();
// Per-student notification clients
const studentNotificationClients = new Map(); // studentId -> Set of responses

function sendSSE(data) {
  const payload = `data: ${JSON.stringify(data)}\n\n`;
  for (const res of sseClients) {
    try { res.write(payload); } catch (e) {}
  }
}

function sendNotificationToStudent(studentId, notification) {
  const clients = studentNotificationClients.get(String(studentId));
  if (clients) {
    const payload = `data: ${JSON.stringify(notification)}\n\n`;
    for (const res of clients) {
      try { res.write(payload); } catch (e) {}
    }
  }
}

// Public SSE stream for drives
router.get('/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`event: ping\n`);
  res.write(`data: ${JSON.stringify({ ok: true })}\n\n`);

  sseClients.add(res);
  req.on('close', () => { sseClients.delete(res); });
});

// Student-specific notification stream (accepts token as query param for EventSource compatibility)
router.get('/notifications', (req, res, next) => {
  // Support both query param and header for token
  const token = req.query.token || (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null);
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  
  try {
    const decoded = verifyAccess(token);
    req.user = decoded;
    
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`data: ${JSON.stringify({ type: 'connected', message: 'Notification stream active' })}\n\n`);

    const studentId = String(req.user.id);
    if (!studentNotificationClients.has(studentId)) {
      studentNotificationClients.set(studentId, new Set());
    }
    studentNotificationClients.get(studentId).add(res);

    req.on('close', () => {
      const clients = studentNotificationClients.get(studentId);
      if (clients) {
        clients.delete(res);
        if (clients.size === 0) {
          studentNotificationClients.delete(studentId);
        }
      }
    });
  } catch (e) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
});

// Public: list all drives (no auth)
router.get('/public', async (req, res) => {
  const drives = await Drive.find().sort({ createdAt: -1 });
  res.json(drives);
});

// Admin: create drive
router.post('/', authRequired, requireRole('admin'), async (req, res) => {
  const { company, role, ctc, schedule, eligibility, notes } = req.body;
  if (!company || !role) return res.status(400).json({ error: 'Missing required fields' });
  const drive = await Drive.create({ company, role, ctc, schedule, eligibility, notes });
  // Notify listeners
  sendSSE({ type: 'drive_created', drive });
  res.status(201).json(drive);
});

// Admin: list all drives
router.get('/', authRequired, async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  if (isAdmin) {
    const drives = await Drive.find().sort({ createdAt: -1 });
    return res.json(drives);
  }
  // Student: only eligible
  const me = await User.findById(req.user.id);
  const mySkills = new Set((me.profile?.skills || []).map(s => s.name.toLowerCase()));
  const myCgpa = me.profile?.cgpa || 0;
  const drives = await Drive.find().sort({ createdAt: -1 });
  const eligible = drives.filter(d => {
    const minCgpa = d.eligibility?.minCgpa ?? 0;
    const skills = (d.eligibility?.skills || []).map(s => String(s).toLowerCase());
    const skillsOk = skills.every(s => mySkills.has(s));
    return myCgpa >= minCgpa && skillsOk;
  });
  return res.json(eligible);
});

// Student: apply
router.post('/:id/apply', authRequired, async (req, res) => {
  const drive = await Drive.findById(req.params.id);
  if (!drive) return res.status(404).json({ error: 'Drive not found' });
  const exists = drive.applicants.find(a => a.studentId.toString() === req.user.id);
  if (exists) return res.status(409).json({ error: 'Already applied' });
  drive.applicants.push({ studentId: req.user.id, status: 'Applied' });
  await drive.save();
  res.json(drive);
});

// Admin: accept application
router.patch('/:id/accept', authRequired, requireRole('admin'), async (req, res) => {
  const { studentId } = req.body;
  const drive = await Drive.findById(req.params.id);
  if (!drive) return res.status(404).json({ error: 'Drive not found' });
  const app = drive.applicants.find(a => a.studentId.toString() === String(studentId));
  if (!app) return res.status(404).json({ error: 'Application not found' });
  app.status = 'Accepted';
  app.rejectionReason = undefined; // Clear any previous rejection reason
  await drive.save();
  
  // Send notification to student
  sendNotificationToStudent(studentId, {
    type: 'application_approved',
    message: `Your application has been accepted. All the best for your drive.`,
    company: drive.company,
    role: drive.role,
    status: 'Accepted',
    driveId: drive._id
  });
  
  res.json(drive);
});

router.patch('/:id/reject', authRequired, requireRole('admin'), async (req, res) => {
  const { studentId, rejectionReason } = req.body;
  if (!rejectionReason || !rejectionReason.trim()) {
    return res.status(400).json({ error: 'Rejection reason is required' });
  }
  const drive = await Drive.findById(req.params.id);
  if (!drive) return res.status(404).json({ error: 'Drive not found' });
  const app = drive.applicants.find(a => a.studentId.toString() === String(studentId));
  if (!app) return res.status(404).json({ error: 'Application not found' });
  app.status = 'Rejected';
  app.rejectionReason = rejectionReason.trim();
  await drive.save();
  
  // Send notification to student
  sendNotificationToStudent(studentId, {
    type: 'application_rejected',
    message: `Your application has been rejected.`,
    company: drive.company,
    role: drive.role,
    status: 'Rejected',
    rejectionReason: app.rejectionReason,
    driveId: drive._id
  });
  
  res.json(drive);
});

router.patch('/:id/result', authRequired, requireRole('admin'), async (req, res) => {
  const { studentId, status } = req.body; // status: Selected
  if (status !== 'Selected') return res.status(400).json({ error: 'Invalid status' });
  const drive = await Drive.findById(req.params.id);
  if (!drive) return res.status(404).json({ error: 'Drive not found' });
  const app = drive.applicants.find(a => a.studentId.toString() === String(studentId));
  if (!app) return res.status(404).json({ error: 'Application not found' });
  app.status = status;
  await drive.save();
  
  // Send notification to student
  sendNotificationToStudent(studentId, {
    type: 'application_selected',
    message: `Excellent news! You have been selected for ${drive.company} - ${drive.role}. All the best for your placement drive!`,
    company: drive.company,
    role: drive.role,
    status: 'Selected',
    driveId: drive._id
  });
  
  res.json(drive);
});

export default router;
