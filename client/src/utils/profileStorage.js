// ─── User Helpers ────────────────────────────────────────────────────────────
export const getCurrentUser = () => JSON.parse(localStorage.getItem('currentUser'));
export const setCurrentUser = (user) => localStorage.setItem('currentUser', JSON.stringify(user));
export const logout = () => localStorage.removeItem('currentUser');

export const getUsers = () => JSON.parse(localStorage.getItem('users') || '[]');
export const saveUsers = (users) => localStorage.setItem('users', JSON.stringify(users));

// ─── Worker Profile ───────────────────────────────────────────────────────────
export const getWorkerProfile = (email) => {
  const profiles = JSON.parse(localStorage.getItem('workerProfiles') || '{}');
  return profiles[email] || null;
};
export const saveWorkerProfile = (email, data) => {
  const profiles = JSON.parse(localStorage.getItem('workerProfiles') || '{}');
  profiles[email] = { ...data, updatedAt: new Date().toISOString() };
  localStorage.setItem('workerProfiles', JSON.stringify(profiles));
};

// ─── Employer Profile ─────────────────────────────────────────────────────────
export const getEmployerProfile = (email) => {
  const profiles = JSON.parse(localStorage.getItem('employerProfiles') || '{}');
  return profiles[email] || null;
};
export const saveEmployerProfile = (email, data) => {
  const profiles = JSON.parse(localStorage.getItem('employerProfiles') || '{}');
  profiles[email] = { ...data, updatedAt: new Date().toISOString() };
  localStorage.setItem('employerProfiles', JSON.stringify(profiles));
};

// ─── Jobs ─────────────────────────────────────────────────────────────────────
export const getJobs = () => JSON.parse(localStorage.getItem('jobs') || '[]');
export const saveJobs = (jobs) => localStorage.setItem('jobs', JSON.stringify(jobs));
export const addJob = (job) => {
  const jobs = getJobs();
  jobs.push(job);
  saveJobs(jobs);
};
export const updateJob = (jobId, updates) => {
  const jobs = getJobs().map(j => j.id === jobId ? { ...j, ...updates } : j);
  saveJobs(jobs);
};

// Auto-expire jobs whose workDate has passed
export const autoExpireJobs = () => {
  const now = new Date();
  const jobs = getJobs().map(j => {
    if (j.status === 'open' && new Date(j.workDate) < now) {
      return { ...j, status: 'expired' };
    }
    return j;
  });
  saveJobs(jobs);
};

// Get days remaining until work date
export const getDaysRemaining = (workDate) => {
  const diff = new Date(workDate) - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

// ─── Applications ─────────────────────────────────────────────────────────────
export const getApplications = () => JSON.parse(localStorage.getItem('applications') || '[]');
export const saveApplications = (apps) => localStorage.setItem('applications', JSON.stringify(apps));
export const addApplication = (app) => {
  const apps = getApplications();
  apps.push(app);
  saveApplications(apps);
};
export const updateApplication = (appId, updates) => {
  const apps = getApplications().map(a => a.id === appId ? { ...a, ...updates } : a);
  saveApplications(apps);
};
export const withdrawApplication = (appId) => {
  const apps = getApplications().filter(a => a.id !== appId);
  saveApplications(apps);
};

// ─── Saved Jobs ───────────────────────────────────────────────────────────────
export const getSavedJobs = (email) => {
  const saved = JSON.parse(localStorage.getItem('savedJobs') || '{}');
  return saved[email] || [];
};
export const toggleSavedJob = (email, jobId) => {
  const saved = JSON.parse(localStorage.getItem('savedJobs') || '{}');
  const userSaved = saved[email] || [];
  saved[email] = userSaved.includes(jobId)
    ? userSaved.filter(id => id !== jobId)
    : [...userSaved, jobId];
  localStorage.setItem('savedJobs', JSON.stringify(saved));
  return saved[email];
};

// ─── Reviews ──────────────────────────────────────────────────────────────────
export const getReviews = () => JSON.parse(localStorage.getItem('reviews') || '[]');
export const addReview = (review) => {
  const reviews = getReviews();
  reviews.push(review);
  localStorage.setItem('reviews', JSON.stringify(reviews));
};

// Get average rating for any user email
export const getAvgRating = (email) => {
  const reviews = getReviews().filter(r => r.revieweeEmail === email);
  if (!reviews.length) return null;
  return (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1);
};

// ─── Notifications ────────────────────────────────────────────────────────────
export const getNotifications = (email) => {
  const notifs = JSON.parse(localStorage.getItem('notifications') || '{}');
  return notifs[email] || [];
};
export const addNotification = (email, notif) => {
  const notifs = JSON.parse(localStorage.getItem('notifications') || '{}');
  notifs[email] = [{ id: Date.now().toString(), ...notif, read: false, createdAt: new Date().toISOString() }, ...(notifs[email] || [])];
  localStorage.setItem('notifications', JSON.stringify(notifs));
};
export const markNotificationsRead = (email) => {
  const notifs = JSON.parse(localStorage.getItem('notifications') || '{}');
  notifs[email] = (notifs[email] || []).map(n => ({ ...n, read: true }));
  localStorage.setItem('notifications', JSON.stringify(notifs));
};

// ─── Chat ─────────────────────────────────────────────────────────────────────
export const getChatMessages = (jobId, workerEmail) => {
  const chats = JSON.parse(localStorage.getItem('chats') || '{}');
  const key = `${jobId}_${workerEmail}`;
  return chats[key] || [];
};
export const addChatMessage = (jobId, workerEmail, message) => {
  const chats = JSON.parse(localStorage.getItem('chats') || '{}');
  const key = `${jobId}_${workerEmail}`;
  chats[key] = [...(chats[key] || []), { id: Date.now().toString(), ...message, timestamp: new Date().toISOString() }];
  localStorage.setItem('chats', JSON.stringify(chats));
};

// ─── Smart Matching ───────────────────────────────────────────────────────────
export const getRecommendedJobs = (workerProfile) => {
  if (!workerProfile) return [];
  const jobs = getJobs().filter(j => j.status === 'open');
  const workerSkills = (workerProfile.skills || '').toLowerCase().split(',').map(s => s.trim());
  const workerLocation = (workerProfile.location || '').toLowerCase();
  const workerWage = parseInt(workerProfile.dailyWage) || 0;

  return jobs
    .map(job => {
      let score = 0;
      const jobSkills = (job.skills || '').toLowerCase().split(',').map(s => s.trim());
      const skillMatch = workerSkills.filter(s => jobSkills.some(js => js.includes(s) || s.includes(js))).length;
      score += skillMatch * 3;
      if (job.location && job.location.toLowerCase().includes(workerLocation)) score += 2;
      if (workerWage > 0 && parseInt(job.wage) >= workerWage * 0.8) score += 1;
      return { ...job, matchScore: score };
    })
    .filter(j => j.matchScore > 0)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 6);
};

// ─── Worker Search (for employers) ───────────────────────────────────────────
export const searchWorkers = ({ skill = '', location = '', availability = '', minWage = '', maxWage = '' } = {}) => {
  const users = getUsers().filter(u => u.role === 'worker');
  const profiles = JSON.parse(localStorage.getItem('workerProfiles') || '{}');
  return users
    .map(u => ({ user: u, profile: profiles[u.email] || null }))
    .filter(({ profile }) => {
      if (!profile) return false;
      const skills = (profile.skills || '').toLowerCase();
      const loc = (profile.location || '').toLowerCase();
      if (skill && !skills.includes(skill.toLowerCase())) return false;
      if (location && !loc.includes(location.toLowerCase())) return false;
      if (availability && profile.availability !== availability) return false;
      if (minWage && parseInt(profile.dailyWage) < parseInt(minWage)) return false;
      if (maxWage && parseInt(profile.dailyWage) > parseInt(maxWage)) return false;
      return true;
    });
};
