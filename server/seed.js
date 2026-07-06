require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('./models/User');
const WorkerProfile = require('./models/WorkerProfile');
const EmployerProfile = require('./models/EmployerProfile');
const Job = require('./models/Job');
const Application = require('./models/Application');
const SavedJob = require('./models/SavedJob');
const Review = require('./models/Review');
const Notification = require('./models/Notification');
const Message = require('./models/Message');

const connectDB = require('./config/db');

// ── Demo Users ────────────────────────────────────────────
const workers = [
  { name: 'Ravi Kumar',    email: 'ravi@worker.com',    phone: '9876543210', password: 'password123', role: 'worker' },
  { name: 'Suresh Babu',   email: 'suresh@worker.com',  phone: '9876543211', password: 'password123', role: 'worker' },
  { name: 'Anita Devi',    email: 'anita@worker.com',   phone: '9876543212', password: 'password123', role: 'worker' },
  { name: 'Mohan Lal',     email: 'mohan@worker.com',   phone: '9876543213', password: 'password123', role: 'worker' },
  { name: 'Priya Singh',   email: 'priya@worker.com',   phone: '9876543214', password: 'password123', role: 'worker' },
];

const employers = [
  { name: 'Rajesh Sharma',  email: 'rajesh@employer.com',  phone: '9123456780', password: 'password123', role: 'employer' },
  { name: 'Meena Patel',    email: 'meena@employer.com',   phone: '9123456781', password: 'password123', role: 'employer' },
  { name: 'Vikram Nair',    email: 'vikram@employer.com',  phone: '9123456782', password: 'password123', role: 'employer' },
];

// ── Worker Profiles ───────────────────────────────────────
const workerProfiles = [
  {
    skills: ['Plumbing', 'Pipe Fitting', 'Drainage'],
    location: 'Mumbai',
    availability: 'Available Today',
    expectedWage: 700,
    experience: '5 years of plumbing experience in residential and commercial buildings.',
    bio: 'Experienced plumber with expertise in pipe fitting and drainage systems.',
    verified: true,
  },
  {
    skills: ['Carpentry', 'Furniture Making', 'Wood Work'],
    location: 'Delhi',
    availability: 'Available Tomorrow',
    expectedWage: 800,
    experience: '7 years of carpentry work including furniture making and interior woodwork.',
    bio: 'Skilled carpenter specializing in custom furniture and interior woodwork.',
    verified: true,
  },
  {
    skills: ['Painting', 'Wall Texture', 'Waterproofing'],
    location: 'Bangalore',
    availability: 'Available Today',
    expectedWage: 600,
    experience: '4 years of painting experience including wall textures and waterproofing.',
    bio: 'Professional painter with expertise in decorative finishes and waterproofing.',
    verified: false,
  },
  {
    skills: ['Electrical Work', 'Wiring', 'Panel Installation'],
    location: 'Chennai',
    availability: 'Available Today',
    expectedWage: 900,
    experience: '6 years of electrical work in residential and industrial settings.',
    bio: 'Certified electrician with experience in wiring and panel installations.',
    verified: true,
  },
  {
    skills: ['Cleaning', 'Housekeeping', 'Deep Cleaning'],
    location: 'Hyderabad',
    availability: 'Not Available',
    expectedWage: 400,
    experience: '3 years of professional cleaning and housekeeping services.',
    bio: 'Reliable and thorough cleaning professional for homes and offices.',
    verified: false,
  },
];

// ── Employer Profiles ─────────────────────────────────────
const employerProfiles = [
  {
    companyName: 'Sharma Constructions Pvt Ltd',
    contactNumber: '9123456780',
    location: 'Mumbai',
    companyDescription: 'Leading construction company in Mumbai with 20+ years of experience in residential and commercial projects.',
  },
  {
    companyName: 'Patel Home Interiors',
    contactNumber: '9123456781',
    location: 'Delhi',
    companyDescription: 'Premium home interior design and renovation company serving Delhi NCR since 2005.',
  },
  {
    companyName: 'Nair Facilities Management',
    contactNumber: '9123456782',
    location: 'Bangalore',
    companyDescription: 'Professional facilities management company providing maintenance and repair services across Bangalore.',
  },
];

// ── Jobs ──────────────────────────────────────────────────
const jobsData = [
  {
    jobTitle: 'Plumber Needed for Apartment Complex',
    description: 'We need an experienced plumber to fix leaking pipes and install new drainage systems in a 50-unit apartment complex. Work involves pipe fitting, drainage repair, and bathroom fixture installation.',
    requiredSkills: ['Plumbing', 'Pipe Fitting', 'Drainage'],
    category: 'Plumbing',
    location: 'Mumbai',
    wage: 800,
    workDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    workersNeeded: 2,
    status: 'open',
  },
  {
    jobTitle: 'Carpenter for Office Renovation',
    description: 'Looking for a skilled carpenter to build custom office furniture including desks, cabinets, and partition walls. Must have experience with modern office interiors.',
    requiredSkills: ['Carpentry', 'Furniture Making', 'Wood Work'],
    category: 'Carpentry',
    location: 'Delhi',
    wage: 900,
    workDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    workersNeeded: 1,
    status: 'open',
  },
  {
    jobTitle: 'House Painting - 3BHK Flat',
    description: 'Need a professional painter to paint a 3BHK flat including walls, ceilings, and doors. Must have experience with emulsion paint and wall putty application.',
    requiredSkills: ['Painting', 'Wall Texture'],
    category: 'Painting',
    location: 'Bangalore',
    wage: 650,
    workDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
    workersNeeded: 2,
    status: 'open',
  },
  {
    jobTitle: 'Electrician for New Building Wiring',
    description: 'Require a certified electrician for complete electrical wiring of a new 4-floor commercial building. Work includes panel installation, wiring, and safety checks.',
    requiredSkills: ['Electrical Work', 'Wiring', 'Panel Installation'],
    category: 'Electrical',
    location: 'Chennai',
    wage: 1000,
    workDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
    workersNeeded: 3,
    status: 'open',
  },
  {
    jobTitle: 'Office Deep Cleaning Service',
    description: 'Looking for cleaning staff for a one-day deep cleaning of a 5000 sq ft office space. Includes carpet cleaning, window washing, and sanitization.',
    requiredSkills: ['Cleaning', 'Deep Cleaning'],
    category: 'Cleaning',
    location: 'Hyderabad',
    wage: 500,
    workDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
    workersNeeded: 4,
    status: 'open',
  },
  {
    jobTitle: 'Construction Workers for Foundation Work',
    description: 'Need strong and experienced construction workers for foundation digging and concrete laying for a new residential project.',
    requiredSkills: ['Construction', 'Concrete Work'],
    category: 'Construction',
    location: 'Mumbai',
    wage: 750,
    workDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    workersNeeded: 5,
    status: 'open',
  },
  {
    jobTitle: 'Waterproofing Work - Terrace',
    description: 'Need an experienced worker for terrace waterproofing of a residential building. Must know chemical waterproofing and membrane application.',
    requiredSkills: ['Waterproofing', 'Painting'],
    category: 'Construction',
    location: 'Bangalore',
    wage: 700,
    workDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    workersNeeded: 2,
    status: 'open',
  },
  {
    jobTitle: 'Driver Needed for Material Transport',
    description: 'Looking for a driver with LMV license to transport construction materials between warehouse and site. Must know Delhi NCR routes well.',
    requiredSkills: ['Driving', 'LMV License'],
    category: 'Driving',
    location: 'Delhi',
    wage: 600,
    workDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
    workersNeeded: 1,
    status: 'open',
  },
  {
    jobTitle: 'Completed: Plumbing Repair Work',
    description: 'Plumbing repair work that has been completed successfully.',
    requiredSkills: ['Plumbing'],
    category: 'Plumbing',
    location: 'Mumbai',
    wage: 700,
    workDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    workersNeeded: 1,
    status: 'completed',
  },
];

// ── Seed Function ─────────────────────────────────────────
const seedDatabase = async () => {
  try {
    await connectDB();
    console.log('\n🌱 Starting database seed...\n');

    // Clear all existing data
    await Promise.all([
      User.deleteMany(),
      WorkerProfile.deleteMany(),
      EmployerProfile.deleteMany(),
      Job.deleteMany(),
      Application.deleteMany(),
      SavedJob.deleteMany(),
      Review.deleteMany(),
      Notification.deleteMany(),
      Message.deleteMany(),
    ]);
    console.log('🗑️  Cleared existing data');

    // Create workers — let the model's pre('save') hook handle hashing
    const createdWorkers = [];
    for (const w of workers) {
      const user = new User(w);
      await user.save();
      createdWorkers.push(user);
    }
    console.log(`👷 Created ${createdWorkers.length} workers`);

    // Create employers
    const createdEmployers = [];
    for (const e of employers) {
      const user = new User(e);
      await user.save();
      createdEmployers.push(user);
    }
    console.log(`🏢 Created ${createdEmployers.length} employers`);

    // Create worker profiles
    for (let i = 0; i < createdWorkers.length; i++) {
      await WorkerProfile.create({ userId: createdWorkers[i]._id, ...workerProfiles[i] });
    }
    console.log(`📋 Created ${createdWorkers.length} worker profiles`);

    // Create employer profiles
    for (let i = 0; i < createdEmployers.length; i++) {
      await EmployerProfile.create({ userId: createdEmployers[i]._id, ...employerProfiles[i] });
    }
    console.log(`📋 Created ${createdEmployers.length} employer profiles`);

    // Create jobs (distribute among employers)
    const createdJobs = [];
    for (let i = 0; i < jobsData.length; i++) {
      const employer = createdEmployers[i % createdEmployers.length];
      const job = await Job.create({ employerId: employer._id, ...jobsData[i] });
      createdJobs.push(job);
    }
    console.log(`💼 Created ${createdJobs.length} jobs`);

    // Create applications (workers apply to open jobs)
    const openJobs = createdJobs.filter(j => j.status === 'open');
    const completedJob = createdJobs.find(j => j.status === 'completed');

    // Ravi applies to plumbing job
    const app1 = await Application.create({
      jobId: openJobs[0]._id,
      workerId: createdWorkers[0]._id,
      proposedWage: 750,
      coverNote: 'I have 5 years of plumbing experience and can start immediately.',
      status: 'accepted',
    });

    // Suresh applies to carpentry job
    const app2 = await Application.create({
      jobId: openJobs[1]._id,
      workerId: createdWorkers[1]._id,
      proposedWage: 900,
      coverNote: 'Expert carpenter with 7 years experience in office furniture.',
      status: 'pending',
    });

    // Anita applies to painting job
    const app3 = await Application.create({
      jobId: openJobs[2]._id,
      workerId: createdWorkers[2]._id,
      proposedWage: 650,
      coverNote: 'Professional painter available immediately.',
      status: 'pending',
    });

    // Mohan applies to electrical job
    const app4 = await Application.create({
      jobId: openJobs[3]._id,
      workerId: createdWorkers[3]._id,
      proposedWage: 1000,
      coverNote: 'Certified electrician with commercial building experience.',
      status: 'rejected',
    });

    // Ravi also applies to construction job
    const app5 = await Application.create({
      jobId: openJobs[5]._id,
      workerId: createdWorkers[0]._id,
      proposedWage: 750,
      coverNote: 'Available for construction work.',
      status: 'pending',
    });

    // Completed application for completed job
    const app6 = await Application.create({
      jobId: completedJob._id,
      workerId: createdWorkers[0]._id,
      proposedWage: 700,
      coverNote: 'Completed plumbing work.',
      status: 'completed',
    });

    console.log(`📝 Created 6 applications`);

    // Create saved jobs
    await SavedJob.create({ workerId: createdWorkers[0]._id, jobId: openJobs[1]._id });
    await SavedJob.create({ workerId: createdWorkers[0]._id, jobId: openJobs[2]._id });
    await SavedJob.create({ workerId: createdWorkers[1]._id, jobId: openJobs[3]._id });
    console.log(`🔖 Created 3 saved jobs`);

    // Create reviews for completed job
    const completedJobEmployer = createdEmployers.find(
      e => e._id.toString() === completedJob.employerId.toString()
    );

    await Review.create({
      reviewerId: completedJobEmployer._id,
      receiverId: createdWorkers[0]._id,
      jobId: completedJob._id,
      rating: 5,
      categories: { punctuality: 5, quality: 5, attitude: 5, reliability: 4 },
      feedbackTags: ['Hard Worker', 'Punctual', 'Skilled', 'Reliable'],
      wouldRehire: true,
      comment: 'Ravi did an excellent job! Very professional and completed the work on time. Highly recommended.',
      type: 'employer-to-worker',
    });

    await Review.create({
      reviewerId: createdWorkers[0]._id,
      receiverId: completedJobEmployer._id,
      jobId: completedJob._id,
      rating: 4,
      categories: { punctuality: 4, quality: 5, attitude: 5, reliability: 4 },
      feedbackTags: ['Professional', 'Fair Pay'],
      wouldRehire: true,
      comment: 'Good employer. Paid on time and provided all necessary materials.',
      type: 'worker-to-employer',
    });
    console.log(`⭐ Created 2 reviews`);

    // Create notifications
    const notifs = [
      { userId: createdWorkers[0]._id, type: 'status_update', message: 'Your application for "Plumber Needed for Apartment Complex" was accepted! 🎉', isRead: false },
      { userId: createdWorkers[0]._id, type: 'review', message: 'You received a 5⭐ feedback from Sharma Constructions! They would hire you again!', isRead: false },
      { userId: createdWorkers[0]._id, type: 'job_complete', message: 'Job "Completed: Plumbing Repair Work" has been marked as completed!', isRead: true },
      { userId: createdWorkers[1]._id, type: 'status_update', message: 'Your application for "Carpenter for Office Renovation" is pending review.', isRead: false },
      { userId: createdWorkers[3]._id, type: 'status_update', message: 'Your application for "Electrician for New Building Wiring" was rejected.', isRead: false },
      { userId: createdEmployers[0]._id, type: 'application', message: 'Ravi Kumar applied for "Plumber Needed for Apartment Complex"', isRead: false },
      { userId: createdEmployers[0]._id, type: 'application', message: 'Ravi Kumar applied for "Construction Workers for Foundation Work"', isRead: true },
      { userId: createdEmployers[0]._id, type: 'review', message: 'Ravi Kumar left you a 4⭐ review!', isRead: false },
      { userId: createdEmployers[1]._id, type: 'application', message: 'Suresh Babu applied for "Carpenter for Office Renovation"', isRead: false },
      { userId: createdEmployers[1]._id, type: 'application', message: 'Anita Devi applied for "House Painting - 3BHK Flat"', isRead: false },
    ];

    await Notification.insertMany(notifs);
    console.log(`🔔 Created ${notifs.length} notifications`);

    // Create sample chat messages
    const employer0 = createdEmployers[0];
    const worker0 = createdWorkers[0];

    await Message.create({ jobId: openJobs[0]._id, senderId: employer0._id, receiverId: worker0._id, message: 'Hi Ravi, we have accepted your application. Can you start tomorrow morning at 9 AM?' });
    await Message.create({ jobId: openJobs[0]._id, senderId: worker0._id, receiverId: employer0._id, message: 'Yes sir, I will be there at 9 AM sharp. Please share the exact address.' });
    await Message.create({ jobId: openJobs[0]._id, senderId: employer0._id, receiverId: worker0._id, message: 'The address is Sharma Apartments, Andheri West, Mumbai. Ask for the security guard at Gate 2.' });
    await Message.create({ jobId: openJobs[0]._id, senderId: worker0._id, receiverId: employer0._id, message: 'Got it! Should I bring my own tools or will they be provided?' });
    await Message.create({ jobId: openJobs[0]._id, senderId: employer0._id, receiverId: worker0._id, message: 'Please bring your basic tools. We will provide the pipes and fittings.' });
    console.log(`💬 Created 5 chat messages`);

    // ── Summary ───────────────────────────────────────────
    console.log('\n✅ Database seeded successfully!\n');
    console.log('═══════════════════════════════════════════════');
    console.log('           DEMO LOGIN CREDENTIALS              ');
    console.log('═══════════════════════════════════════════════');
    console.log('\n👷 WORKER ACCOUNTS (password: password123)\n');
    workers.forEach(w => console.log(`  📧 ${w.email.padEnd(28)} 👤 ${w.name}`));
    console.log('\n🏢 EMPLOYER ACCOUNTS (password: password123)\n');
    employers.forEach(e => console.log(`  📧 ${e.email.padEnd(28)} 👤 ${e.name}`));
    console.log('\n═══════════════════════════════════════════════');
    console.log('  Frontend → http://localhost:5173');
    console.log('  Backend  → http://localhost:5000');
    console.log('═══════════════════════════════════════════════\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error.message);
    process.exit(1);
  }
};

seedDatabase();
