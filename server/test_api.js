require('dotenv').config();
const mongoose = require('mongoose');
const http = require('http');

const BASE = 'http://localhost:5000/api';
let TOKEN = '';
let EMPLOYER_TOKEN = '';
let workerUserId = '';
let employerUserId = '';
let jobId = '';
let applicationId = '';
let savedJobId = '';

function request(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const url = new URL(BASE + path);
    const options = {
      hostname: url.hostname,
      port: url.port || 80,
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(data && { 'Content-Length': Buffer.byteLength(data) }),
      },
    };
    const req = http.request(options, (res) => {
      let raw = '';
      res.on('data', c => raw += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
        catch { resolve({ status: res.statusCode, body: raw }); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

function pass(label) { console.log('  ✅', label); }
function fail(label, detail) { console.log('  ❌', label, '-', detail); }
function section(name) { console.log('\n📌', name); }

async function run() {
  section('Health Check');
  const health = await request('GET', '/health');
  health.body.success ? pass('GET /health') : fail('GET /health', health.body.message);

  section('Auth - Signup (new test user)');
  const ts = Date.now();
  const signupW = await request('POST', '/auth/signup', {
    name: 'Test Worker', email: `testw_${ts}@test.com`,
    phone: '9999999999', password: 'test1234', role: 'worker'
  });
  if (signupW.body.success) {
    TOKEN = signupW.body.token;
    workerUserId = signupW.body.user.id;
    pass('POST /auth/signup (worker)');
  } else { fail('POST /auth/signup (worker)', signupW.body.message); }

  const signupE = await request('POST', '/auth/signup', {
    name: 'Test Employer', email: `teste_${ts}@test.com`,
    phone: '8888888888', password: 'test1234', role: 'employer'
  });
  if (signupE.body.success) {
    EMPLOYER_TOKEN = signupE.body.token;
    employerUserId = signupE.body.user.id;
    pass('POST /auth/signup (employer)');
  } else { fail('POST /auth/signup (employer)', signupE.body.message); }

  section('Auth - Login');
  const login = await request('POST', '/auth/login', { email: `testw_${ts}@test.com`, password: 'test1234' });
  login.body.success ? pass('POST /auth/login') : fail('POST /auth/login', login.body.message);

  section('Auth - Get Current User');
  const me = await request('GET', '/auth/me', null, TOKEN);
  me.body.success ? pass('GET /auth/me') : fail('GET /auth/me', me.body.message);

  section('Worker Profile');
  const createWP = await request('POST', '/workers/profile', {
    skills: ['Plumbing', 'Electrical'], location: 'Mumbai',
    availability: 'Available Today', expectedWage: 500, bio: 'Test bio'
  }, TOKEN);
  createWP.body.success ? pass('POST /workers/profile') : fail('POST /workers/profile', createWP.body.message);

  const getWP = await request('GET', `/workers/profile/${workerUserId}`, null, TOKEN);
  getWP.body.success ? pass('GET /workers/profile/:userId') : fail('GET /workers/profile/:userId', getWP.body.message);

  const updateWP = await request('PUT', `/workers/profile/${workerUserId}`, { bio: 'Updated bio' }, TOKEN);
  updateWP.body.success ? pass('PUT /workers/profile/:userId') : fail('PUT /workers/profile/:userId', updateWP.body.message);

  section('Employer Profile');
  const createEP = await request('POST', '/employers/profile', {
    companyName: 'Test Co', contactNumber: '8888888888',
    location: 'Delhi', companyDescription: 'Test company'
  }, EMPLOYER_TOKEN);
  createEP.body.success ? pass('POST /employers/profile') : fail('POST /employers/profile', createEP.body.message);

  const getEP = await request('GET', `/employers/profile/${employerUserId}`, null, EMPLOYER_TOKEN);
  getEP.body.success ? pass('GET /employers/profile/:userId') : fail('GET /employers/profile/:userId', getEP.body.message);

  section('Jobs');
  const createJob = await request('POST', '/jobs', {
    jobTitle: 'Test Plumber', description: 'Need a plumber for pipe repair',
    requiredSkills: ['Plumbing'], category: 'Plumbing',
    location: 'Mumbai', wage: 600,
    workDate: new Date(Date.now() + 86400000).toISOString(),
    workersNeeded: 2, urgent: false
  }, EMPLOYER_TOKEN);
  if (createJob.body.success) {
    jobId = createJob.body.data._id;
    pass('POST /jobs');
  } else { fail('POST /jobs', createJob.body.message); }

  const getJobs = await request('GET', '/jobs', null, TOKEN);
  getJobs.body.success ? pass('GET /jobs') : fail('GET /jobs', getJobs.body.message);

  const getJobById = await request('GET', `/jobs/${jobId}`, null, TOKEN);
  getJobById.body.success ? pass('GET /jobs/:id') : fail('GET /jobs/:id', getJobById.body.message);

  const getByEmployer = await request('GET', `/jobs/employer/${employerUserId}`, null, EMPLOYER_TOKEN);
  getByEmployer.body.success ? pass('GET /jobs/employer/:employerId') : fail('GET /jobs/employer/:employerId', getByEmployer.body.message);

  const recommended = await request('GET', `/jobs/recommended/${workerUserId}`, null, TOKEN);
  recommended.body.success ? pass('GET /jobs/recommended/:workerId') : fail('GET /jobs/recommended/:workerId', recommended.body.message);

  section('Saved Jobs');
  const saveJob = await request('POST', '/saved-jobs', { jobId }, TOKEN);
  if (saveJob.body.success) {
    savedJobId = saveJob.body.data._id;
    pass('POST /saved-jobs');
  } else { fail('POST /saved-jobs', saveJob.body.message); }

  const getSaved = await request('GET', `/saved-jobs/${workerUserId}`, null, TOKEN);
  getSaved.body.success ? pass('GET /saved-jobs/:workerId') : fail('GET /saved-jobs/:workerId', getSaved.body.message);

  const removeSaved = await request('DELETE', `/saved-jobs/${savedJobId}`, null, TOKEN);
  removeSaved.body.success ? pass('DELETE /saved-jobs/:id') : fail('DELETE /saved-jobs/:id', removeSaved.body.message);

  section('Applications');
  const apply = await request('POST', '/applications/apply', { jobId, proposedWage: 600 }, TOKEN);
  if (apply.body.success) {
    applicationId = apply.body.data._id;
    pass('POST /applications/apply');
  } else { fail('POST /applications/apply', apply.body.message); }

  const workerApps = await request('GET', `/applications/worker/${workerUserId}`, null, TOKEN);
  workerApps.body.success ? pass('GET /applications/worker/:workerId') : fail('GET /applications/worker/:workerId', workerApps.body.message);

  const jobApps = await request('GET', `/applications/job/${jobId}`, null, EMPLOYER_TOKEN);
  jobApps.body.success ? pass('GET /applications/job/:jobId') : fail('GET /applications/job/:jobId', jobApps.body.message);

  const updateStatus = await request('PUT', `/applications/${applicationId}/status`, { status: 'accepted' }, EMPLOYER_TOKEN);
  updateStatus.body.success ? pass('PUT /applications/:id/status') : fail('PUT /applications/:id/status', updateStatus.body.message);

  section('Notifications');
  const notifs = await request('GET', `/notifications/${workerUserId}`, null, TOKEN);
  notifs.body.success ? pass('GET /notifications/:userId') : fail('GET /notifications/:userId', notifs.body.message);

  const markRead = await request('PUT', `/notifications/read-all/${workerUserId}`, null, TOKEN);
  markRead.body.success ? pass('PUT /notifications/read-all/:userId') : fail('PUT /notifications/read-all/:userId', markRead.body.message);

  section('Messages');
  const sendMsg = await request('POST', '/messages', {
    jobId, receiverId: employerUserId, message: 'Hello, I am interested!'
  }, TOKEN);
  sendMsg.body.success ? pass('POST /messages') : fail('POST /messages', sendMsg.body.message);

  const getMsgs = await request('GET', `/messages/${jobId}?receiverId=${employerUserId}`, null, TOKEN);
  getMsgs.body.success ? pass('GET /messages/:jobId') : fail('GET /messages/:jobId', getMsgs.body.message);

  const convos = await request('GET', '/messages/conversations', null, TOKEN);
  convos.body.success ? pass('GET /messages/conversations') : fail('GET /messages/conversations', convos.body.message);

  section('Favorite Workers');
  const addFav = await request('POST', '/favorites', { workerId: workerUserId, note: 'Great worker' }, EMPLOYER_TOKEN);
  addFav.body.success ? pass('POST /favorites (add)') : fail('POST /favorites', addFav.body.message);

  const getFavs = await request('GET', '/favorites', null, EMPLOYER_TOKEN);
  getFavs.body.success ? pass('GET /favorites') : fail('GET /favorites', getFavs.body.message);

  section('Earnings');
  const earnings = await request('GET', `/workers/earnings/${workerUserId}`, null, TOKEN);
  earnings.body.success ? pass('GET /workers/earnings/:userId') : fail('GET /workers/earnings/:userId', earnings.body.message);

  section('Cleanup - Delete test job');
  const delJob = await request('DELETE', `/jobs/${jobId}`, null, EMPLOYER_TOKEN);
  delJob.body.success ? pass('DELETE /jobs/:id') : fail('DELETE /jobs/:id', delJob.body.message);

  console.log('\n✅ All tests complete!\n');
}

run().catch(e => console.error('Fatal:', e.message));
