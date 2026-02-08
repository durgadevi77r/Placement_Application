import { Router } from 'express';
import User from '../models/User.js';
import { authRequired, requireRole } from '../middleware/auth.js';
import Drive from '../models/Drive.js';

const router = Router();

router.use(authRequired, requireRole('admin'));

router.get('/students', async (req, res) => {
  const { status } = req.query;
  const q = status ? { role: 'student', status } : { role: 'student' };
  const students = await User.find(q).sort({ createdAt: -1 });
  res.json(students);
});

router.patch('/students/:id/approve', async (req, res) => {
  const student = await User.findByIdAndUpdate(
    req.params.id,
    { status: 'Approved', approvalRemark: '' },
    { new: true }
  );
  if (!student) return res.status(404).json({ error: 'Not found' });
  res.json(student);
});

router.patch('/students/:id/reject', async (req, res) => {
  const { remark } = req.body;
  const student = await User.findByIdAndUpdate(
    req.params.id,
    { status: 'Rejected', approvalRemark: remark || '' },
    { new: true }
  );
  if (!student) return res.status(404).json({ error: 'Not found' });
  res.json(student);
});

// Summary cards data
router.get('/summary', async (req, res) => {
  const totalCompanies = await Drive.countDocuments();
  const drives = await Drive.find({}, { applicants: 1 });
  let totalRegistrations = 0;
  let approvedRegistrations = 0; // treat Accepted/Shortlisted/Selected as approved
  let pendingRegistrations = 0;
  for (const d of drives) {
    const apps = d.applicants || [];
    totalRegistrations += apps.length;
    for (const a of apps) {
      if (a.status === 'Applied') pendingRegistrations++;
      if (a.status === 'Accepted' || a.status === 'Shortlisted' || a.status === 'Selected') approvedRegistrations++;
    }
  }
  res.json({ totalCompanies, totalRegistrations, approvedRegistrations, pendingRegistrations });
});

// List applicants for a drive with student profile details
router.get('/drives/:id/applicants', async (req, res) => {
  const drive = await Drive.findById(req.params.id);
  if (!drive) return res.status(404).json({ error: 'Drive not found' });
  const detailed = [];
  for (const a of drive.applicants) {
    const student = await User.findById(a.studentId);
    if (!student) continue;
    detailed.push({
      studentId: student._id,
      email: student.email,
      status: a.status,
      rejectionReason: a.rejectionReason || null,
      profile: student.profile
    });
  }
  res.json({ driveId: drive._id, company: drive.company, role: drive.role, applicants: detailed });
});

export default router;
