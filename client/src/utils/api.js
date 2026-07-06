const BASE_URL = 'http://localhost:5000/api';

const getToken = () => localStorage.getItem('token');

const apiRequest = async (url, options = {}) => {
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(getToken() && { Authorization: `Bearer ${getToken()}` }),
      ...options.headers,
    },
    ...options,
  };
  const response = await fetch(`${BASE_URL}${url}`, config);
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    // handle express-validator errors array
    const msg = error.message || (error.errors?.[0]?.msg) || `HTTP ${response.status}`;
    throw new Error(msg);
  }
  return response.json();
};

// ── AUTH ──────────────────────────────────────────────────
export const apiSignup = async (data) => {
  const res = await apiRequest('/auth/signup', { method: 'POST', body: JSON.stringify(data) });
  if (res?.token) {
    localStorage.setItem('token', res.token);
    localStorage.setItem('currentUser', JSON.stringify(res.user));
  }
  return res;
};

export const apiLogin = async (data) => {
  const res = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(data) });
  if (res?.token) {
    localStorage.setItem('token', res.token);
    localStorage.setItem('currentUser', JSON.stringify(res.user));
  }
  return res;
};

export const apiLogout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('currentUser');
};

export const getCurrentUser = async () => {
  const user = localStorage.getItem('currentUser');
  const token = getToken();
  if (!user || !token) return null;
  try {
    const data = await apiRequest('/auth/me');
    localStorage.setItem('currentUser', JSON.stringify(data.user));
    return data.user;
  } catch {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    return null;
  }
};

// ── JOBS ──────────────────────────────────────────────────
export const getJobs = (filters = {}) => {
  const params = new URLSearchParams(filters);
  return apiRequest(`/jobs?${params}`);
};

export const getJobsByEmployer = (employerId) => apiRequest(`/jobs/employer/${employerId}`);

export const deleteJob = (id) => apiRequest(`/jobs/${id}`, { method: 'DELETE' });
export const completeJob = (id) => apiRequest(`/jobs/${id}/complete`, { method: 'PUT' });

// ── APPLICATIONS ──────────────────────────────────────────
export const applyForJob = (data) => apiRequest('/applications/apply', {
  method: 'POST',
  body: JSON.stringify(data),
});

export const getWorkerApplications = (workerId) => apiRequest(`/applications/worker/${workerId}`);
export const getJobApplications = (jobId) => apiRequest(`/applications/job/${jobId}`);

export const updateApplicationStatus = (id, status) => apiRequest(`/applications/${id}/status`, {
  method: 'PUT',
  body: JSON.stringify({ status }),
});

export const markApplicationComplete = (id) => apiRequest(`/applications/${id}/complete`, { method: 'PUT' });

// ── PROFILES ──────────────────────────────────────────────
export const getWorkerProfile = (userId) => apiRequest(`/workers/profile/${userId}`);
export const saveWorkerProfile = async (data) => {
  // try update first, create if not exists
  const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
  try {
    return await apiRequest(`/workers/profile/${user.id}`, { method: 'PUT', body: JSON.stringify(data) });
  } catch {
    return apiRequest('/workers/profile', { method: 'POST', body: JSON.stringify(data) });
  }
};

export const getEmployerProfile = (userId) => apiRequest(`/employers/profile/${userId}`);
export const saveEmployerProfile = async (data) => {
  const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
  try {
    return await apiRequest(`/employers/profile/${user.id}`, { method: 'PUT', body: JSON.stringify(data) });
  } catch {
    return apiRequest('/employers/profile', { method: 'POST', body: JSON.stringify(data) });
  }
};

// ── SAVED JOBS ────────────────────────────────────────────
export const getSavedJobs = (workerId) => apiRequest(`/saved-jobs/${workerId}`);
export const toggleSavedJob = (jobId) => apiRequest('/saved-jobs', {
  method: 'POST',
  body: JSON.stringify({ jobId }),
});
export const removeSavedJob = (id) => apiRequest(`/saved-jobs/${id}`, { method: 'DELETE' });

// ── NOTIFICATIONS ─────────────────────────────────────────
export const getNotifications = (userId) => apiRequest(`/notifications/${userId}`);
export const markNotificationsRead = (userId) => apiRequest(`/notifications/read-all/${userId}`, { method: 'PUT' });

// ── REVIEWS ───────────────────────────────────────────────
export const getReviews = (userId) => apiRequest(`/reviews/${userId}`);
export const addReview = (data) => apiRequest('/reviews', {
  method: 'POST',
  body: JSON.stringify(data),
});

// ── MESSAGES ─────────────────────────────────────────────
export const getMessages = (jobId, receiverId) => apiRequest(`/messages/${jobId}?receiverId=${receiverId}`);
export const sendMessage = (data) => apiRequest('/messages', {
  method: 'POST',
  body: JSON.stringify(data),
});
export const getConversations = () => apiRequest('/messages/conversations');

// ── EARNINGS ─────────────────────────────────────────────
export const getEarningsSummary = (userId) => apiRequest(`/workers/earnings/${userId}`);

// ── FAVORITE WORKERS ─────────────────────────────────────
export const getFavoriteWorkers = () => apiRequest('/favorites');
export const toggleFavoriteWorker = (workerId, note = '') => apiRequest('/favorites', {
  method: 'POST',
  body: JSON.stringify({ workerId, note }),
});
export const updateFavoriteNote = (id, note) => apiRequest(`/favorites/${id}`, {
  method: 'PUT',
  body: JSON.stringify({ note }),
});

// ── JOBS (urgent) ─────────────────────────────────────────
export const addJob = (jobData) => apiRequest('/jobs', {
  method: 'POST',
  body: JSON.stringify({
    jobTitle: jobData.title,
    description: jobData.description,
    requiredSkills: jobData.skills ? jobData.skills.split(',').map(s => s.trim()) : [],
    category: jobData.category,
    location: jobData.location,
    wage: parseInt(jobData.wage),
    workDate: jobData.workDate,
    workersNeeded: parseInt(jobData.workersNeeded),
    urgent: jobData.urgent || false,
  }),
});
