const mongoose = require('mongoose');
const { Schema } = mongoose;

const User = mongoose.model('User', new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['candidate', 'employer'], required: true },
  company: { type: String, trim: true, maxlength: 100 },
  headline: { type: String, trim: true, maxlength: 120 },
  bio: { type: String, trim: true, maxlength: 1000 },
  phone: { type: String, trim: true, maxlength: 20 },
  location: { type: String, trim: true, maxlength: 80 },
  skills: [String],
}, { timestamps: true }));

const Job = mongoose.model('Job', new Schema({
  employer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  company: { type: String, required: true, trim: true, maxlength: 100 },
  location: { type: String, required: true, trim: true, maxlength: 80 },
  type: { type: String, enum: ['Full-time', 'Part-time', 'Internship', 'Contract', 'Remote'], default: 'Full-time' },
  salary: { type: String, trim: true, maxlength: 60 },
  description: { type: String, required: true, maxlength: 5000 },
  requirements: [String],
  featured: { type: Boolean, default: false },
}, { timestamps: true }));

const applicationSchema = new Schema({
  job: { type: Schema.Types.ObjectId, ref: 'Job', required: true },
  candidate: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  coverLetter: { type: String, maxlength: 2000 },
  resumeFile: { type: String, required: true },
  resumeName: { type: String, required: true },
  status: { type: String, enum: ['Applied', 'Reviewed', 'Shortlisted', 'Rejected'], default: 'Applied' },
}, { timestamps: true });
applicationSchema.index({ job: 1, candidate: 1 }, { unique: true });
const Application = mongoose.model('Application', applicationSchema);

module.exports = { User, Job, Application };
