const express = require('express');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const { User, Job, Application } = require('./models');
const { sign, requireAuth, requireRole } = require('./auth');
const { sendMail } = require('./mailer');

const router = express.Router();
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const str = (v) => (typeof v === 'string' ? v.trim() : '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fail = (status, message) => Object.assign(new Error(message), { status });
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ---------- Resume upload (PDF/DOC/DOCX, max 2 MB) ----------
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    ['.pdf', '.doc', '.docx'].includes(path.extname(file.originalname).toLowerCase())
      ? cb(null, true)
      : cb(fail(400, 'Resume must be a PDF, DOC or DOCX file.')),
});

// ---------- Auth ----------
router.post('/auth/register', wrap(async (req, res) => {
  const name = str(req.body.name), email = str(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const role = req.body.role === 'employer' ? 'employer' : 'candidate';
  const company = str(req.body.company);
  if (!name) throw fail(400, 'Please enter your name.');
  if (!EMAIL_RE.test(email)) throw fail(400, 'Please enter a valid email address.');
  if (password.length < 8) throw fail(400, 'Password must be at least 8 characters.');
  if (role === 'employer' && !company) throw fail(400, 'Please enter your company name.');
  if (await User.findOne({ email })) throw fail(409, 'An account with this email already exists.');

  const user = await User.create({ name, email, role, company, password: await bcrypt.hash(password, 12) });
  sendMail({
    to: email,
    subject: 'Welcome to Job Board',
    text: `Hi ${name},\n\nYour ${role} account is ready. ${role === 'employer' ? 'Post your first job from the dashboard.' : 'Start searching and applying for jobs.'}\n\nJob Board`,
  });
  res.status(201).json({ token: sign(user), user: { ...user.toObject(), password: undefined } });
}));

router.post('/auth/login', wrap(async (req, res) => {
  const email = str(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.password)))
    throw fail(401, 'Incorrect email or password.');
  res.json({ token: sign(user), user: { ...user.toObject(), password: undefined } });
}));

router.get('/auth/me', requireAuth, (req, res) => res.json({ user: req.user }));

router.put('/auth/me', requireAuth, wrap(async (req, res) => {
  const b = req.body;
  const fields = ['name', 'headline', 'bio', 'phone', 'location'];
  if (req.user.role === 'employer') fields.push('company');
  for (const f of fields) if (typeof b[f] === 'string') req.user[f] = b[f].trim();
  if (!req.user.name) throw fail(400, 'Name cannot be empty.');
  if (Array.isArray(b.skills)) req.user.skills = b.skills.map(str).filter(Boolean).slice(0, 20);
  await req.user.save();
  res.json({ user: req.user });
}));

// ---------- Jobs ----------
router.get('/jobs', wrap(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = 10;
  const filter = {};
  const q = str(req.query.q), location = str(req.query.location), type = str(req.query.type);
  if (q) {
    const rx = new RegExp(esc(q), 'i');
    filter.$or = [{ title: rx }, { company: rx }, { description: rx }, { requirements: rx }];
  }
  if (location) filter.location = new RegExp(esc(location), 'i');
  if (type) filter.type = type;
  const [jobs, total] = await Promise.all([
    Job.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select('-description'),
    Job.countDocuments(filter),
  ]);
  res.json({ jobs, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}));

router.get('/jobs/featured', wrap(async (req, res) => {
  const jobs = await Job.find({ featured: true }).sort({ createdAt: -1 }).limit(6).select('-description');
  res.json({ jobs });
}));

router.get('/jobs/mine', requireAuth, requireRole('employer'), wrap(async (req, res) => {
  const jobs = await Job.find({ employer: req.user._id }).sort({ createdAt: -1 }).lean();
  const counts = await Application.aggregate([
    { $match: { job: { $in: jobs.map((j) => j._id) } } },
    { $group: { _id: '$job', n: { $sum: 1 } } },
  ]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json({ jobs: jobs.map((j) => ({ ...j, applicants: map[String(j._id)] || 0 })) });
}));

router.get('/jobs/:id', wrap(async (req, res) => {
  const job = await Job.findById(req.params.id).catch(() => null);
  if (!job) throw fail(404, 'This job could not be found.');
  res.json({ job });
}));

const jobFields = (b) => ({
  title: str(b.title), location: str(b.location), salary: str(b.salary), description: str(b.description),
  type: ['Full-time', 'Part-time', 'Internship', 'Contract', 'Remote'].includes(b.type) ? b.type : 'Full-time',
  requirements: Array.isArray(b.requirements) ? b.requirements.map(str).filter(Boolean).slice(0, 15) : [],
});
const checkJob = (j) => {
  if (!j.title || !j.location || !j.description) throw fail(400, 'Title, location and description are required.');
};

router.post('/jobs', requireAuth, requireRole('employer'), wrap(async (req, res) => {
  const data = jobFields(req.body);
  checkJob(data);
  const job = await Job.create({ ...data, employer: req.user._id, company: req.user.company || req.user.name });
  res.status(201).json({ job });
}));

router.put('/jobs/:id', requireAuth, requireRole('employer'), wrap(async (req, res) => {
  const job = await Job.findOne({ _id: req.params.id, employer: req.user._id });
  if (!job) throw fail(404, 'Job not found.');
  const data = jobFields(req.body);
  checkJob(data);
  Object.assign(job, data);
  await job.save();
  res.json({ job });
}));

router.delete('/jobs/:id', requireAuth, requireRole('employer'), wrap(async (req, res) => {
  const job = await Job.findOneAndDelete({ _id: req.params.id, employer: req.user._id });
  if (!job) throw fail(404, 'Job not found.');
  const apps = await Application.find({ job: job._id });
  apps.forEach((a) => fs.unlink(path.join(UPLOAD_DIR, a.resumeFile), () => {}));
  await Application.deleteMany({ job: job._id });
  res.json({ ok: true });
}));

// ---------- Applications ----------
router.post('/jobs/:id/apply', requireAuth, requireRole('candidate'), upload.single('resume'), wrap(async (req, res) => {
  const discard = () => req.file && fs.unlink(req.file.path, () => {});
  try {
    if (!req.file) throw fail(400, 'Please attach your resume.');
    const job = await Job.findById(req.params.id).populate('employer', 'email name').catch(() => null);
    if (!job) throw fail(404, 'This job could not be found.');
    const app = await Application.create({
      job: job._id, candidate: req.user._id, coverLetter: str(req.body.coverLetter).slice(0, 2000),
      resumeFile: req.file.filename, resumeName: req.file.originalname.slice(0, 100),
    }).catch((e) => { throw e.code === 11000 ? fail(409, 'You have already applied for this job.') : e; });

    sendMail({
      to: req.user.email,
      subject: `Application received: ${job.title} at ${job.company}`,
      text: `Hi ${req.user.name},\n\nYour application for ${job.title} at ${job.company} was submitted. You will get an email when the employer updates its status.\n\nJob Board`,
    });
    if (job.employer?.email) sendMail({
      to: job.employer.email,
      subject: `New applicant for ${job.title}`,
      text: `${req.user.name} (${req.user.email}) applied for ${job.title}. Open your dashboard to review the resume.\n\nJob Board`,
    });
    res.status(201).json({ application: app });
  } catch (e) { discard(); throw e; }
}));

router.get('/applications/mine', requireAuth, requireRole('candidate'), wrap(async (req, res) => {
  const applications = await Application.find({ candidate: req.user._id })
    .sort({ createdAt: -1 }).populate('job', 'title company location type');
  res.json({ applications });
}));

router.get('/jobs/:id/applications', requireAuth, requireRole('employer'), wrap(async (req, res) => {
  const job = await Job.findOne({ _id: req.params.id, employer: req.user._id });
  if (!job) throw fail(404, 'Job not found.');
  const applications = await Application.find({ job: job._id })
    .sort({ createdAt: -1 }).populate('candidate', 'name email phone headline skills location');
  res.json({ applications });
}));

router.patch('/applications/:id/status', requireAuth, requireRole('employer'), wrap(async (req, res) => {
  const status = req.body.status;
  if (!['Reviewed', 'Shortlisted', 'Rejected'].includes(status)) throw fail(400, 'Invalid status.');
  const app = await Application.findById(req.params.id).populate('job').populate('candidate', 'name email');
  if (!app || String(app.job.employer) !== String(req.user._id)) throw fail(404, 'Application not found.');
  app.status = status;
  await app.save();
  sendMail({
    to: app.candidate.email,
    subject: `Update on your application: ${app.job.title}`,
    text: `Hi ${app.candidate.name},\n\nYour application for ${app.job.title} at ${app.job.company} is now: ${status}.\n\nJob Board`,
  });
  res.json({ application: app });
}));

// Resume files are private: only the applicant and the job's employer can download them.
router.get('/applications/:id/resume', requireAuth, wrap(async (req, res) => {
  const app = await Application.findById(req.params.id).populate('job', 'employer').catch(() => null);
  if (!app) throw fail(404, 'Resume not found.');
  const allowed = String(app.candidate) === String(req.user._id) || String(app.job.employer) === String(req.user._id);
  if (!allowed) throw fail(403, 'You cannot view this resume.');
  res.download(path.join(UPLOAD_DIR, app.resumeFile), app.resumeName);
}));

module.exports = router;
