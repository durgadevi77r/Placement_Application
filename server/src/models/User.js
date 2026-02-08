import mongoose from 'mongoose';

const SkillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    level: { type: Number, min: 1, max: 10, required: true }
  },
  { _id: false }
);

const ProfileSchema = new mongoose.Schema(
  {
    fullName: String,
    registerNumber: String,
    department: String,
    cgpa: { type: Number, min: 0, max: 10 },
    skills: [SkillSchema],
    resumeUrl: String
  },
  { _id: false }
);

const UserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['student', 'admin'], required: true },
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
    approvalRemark: String,
    profile: ProfileSchema
  },
  { timestamps: true }
);

export default mongoose.model('User', UserSchema);
