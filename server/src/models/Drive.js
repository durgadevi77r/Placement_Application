import mongoose from 'mongoose';

const EligibilitySchema = new mongoose.Schema(
  {
    minCgpa: { type: Number, min: 0, max: 10, default: 0 },
    skills: [{ type: String }],
    departments: [{ type: String }]
  },
  { _id: false }
);

const ApplicationSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['Applied', 'Accepted', 'Shortlisted', 'Selected', 'Rejected'], default: 'Applied' },
    rejectionReason: { type: String }
  },
  { _id: false }
);

const DriveSchema = new mongoose.Schema(
  {
    company: { type: String, required: true },
    role: { type: String, required: true },
    ctc: { type: String },
    schedule: { type: Date },
    eligibility: EligibilitySchema,
    notes: { type: String },
    applicants: [ApplicationSchema]
  },
  { timestamps: true }
);

export default mongoose.model('Drive', DriveSchema);
