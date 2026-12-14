require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, Job, Application } = require('./models');

async function seedData() {
  await Promise.all([User.deleteMany({}), Job.deleteMany({}), Application.deleteMany({})]);
  const password = await bcrypt.hash('Demo@1234', 12);
  const emp = await User.create({ name: 'Demo Employer', email: 'employer@demo.com', password, role: 'employer', company: 'Kovai Tech Labs' });
  await User.create({ name: 'Demo Candidate', email: 'candidate@demo.com', password, role: 'candidate', headline: 'CSE student', skills: ['React', 'Node.js'] });

  const jobs = [
    ['Frontend Developer', 'Coimbatore', 'Full-time', '₹4–6 LPA', true, ['React', 'HTML & CSS', 'Responsive design']],
    ['Node.js Backend Developer', 'Chennai', 'Full-time', '₹5–8 LPA', true, ['Node.js', 'MongoDB', 'REST APIs']],
    ['Web Development Intern', 'Coimbatore', 'Internship', '₹10,000 / month', true, ['HTML', 'CSS', 'JavaScript basics']],
    ['Full Stack Developer', 'Bengaluru', 'Full-time', '₹8–14 LPA', true, ['React', 'Node.js', 'PostgreSQL or MongoDB']],
    ['UI/UX Designer', 'Remote', 'Remote', '₹4–7 LPA', true, ['Figma', 'Prototyping', 'User research']],
    ['Software Test Engineer', 'Hyderabad', 'Full-time', '₹3.5–5 LPA', true, ['Manual testing', 'Selenium', 'Bug reporting']],
    ['Data Entry Associate', 'Salem', 'Part-time', '₹12,000 / month', false, ['Typing speed', 'MS Excel']],
    ['Python Developer', 'Pune', 'Contract', '₹6–9 LPA', false, ['Python', 'Django or Flask', 'SQL']],
  ];
  await Job.insertMany(jobs.map(([title, location, type, salary, featured, requirements]) => ({
    employer: emp._id, title, company: emp.company, location, type, salary, featured, requirements,
    description: `${emp.company} is hiring a ${title}.\n\nYou will work with a small team, ship features every week, and learn from experienced engineers. We value clear communication and the willingness to learn.`,
  })));
  console.log('Demo data added. Employer: employer@demo.com / Demo@1234, Candidate: candidate@demo.com / Demo@1234');
}

module.exports = { seedData };

if (require.main === module) {
  mongoose.connect(process.env.MONGO_URI).then(seedData).then(() => process.exit(0)).catch((e) => { console.error(e.message); process.exit(1); });
}
