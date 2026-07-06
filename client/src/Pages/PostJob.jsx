import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../Components/Navbar";
import { getCurrentUser } from "../utils/profileStorage";
import { addJob } from "../utils/api.js";
import "./PostJob.css";

const CATEGORIES = [
  "Construction",
  "Plumbing",
  "Electrical",
  "Painting",
  "Carpentry",
  "Cleaning",
  "Driving",
  "Gardening",
  "Other",
];

function PostJob() {
  const [user, setUser] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    skills: "",
    category: "Construction",
    location: "",
    wage: "",
    workDate: "",
    workersNeeded: "1",
    urgent: false,
  });
  const [toast, setToast] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const u = getCurrentUser();
    if (!u || u.role !== 'employer') {
      navigate('/login');
      return;
    }
    setUser(u);
  }, [navigate]);

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await addJob(formData);
      setToast("Job posted successfully to MongoDB!");
      setTimeout(() => navigate("/employer-dashboard"), 1500);
    } catch (error) {
      setToast(`Error: ${error.message}`);
    }
  };

  if (!user) return null;

  return (
    <div className="page-wrapper">
      <Navbar />
      {toast && <div className="toast toast-success">{toast}</div>}

      <div className="page-content" style={{ maxWidth: 760 }}>
        <div className="page-header">
          <h1>Post a New Job</h1>
          <p>Fill in the details below to attract the right workers.</p>
        </div>

        <div className="card card-body post-job-card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>💼 Job Title</label>
              <input
                className="form-control"
                name="title"
                type="text"
                placeholder="e.g. Construction Worker, Plumber, Painter"
                value={formData.title}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>🏷️ Category</label>
                <select
                  className="form-control"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>📍 Location</label>
                <input
                  className="form-control"
                  name="location"
                  type="text"
                  placeholder="City / Area"
                  value={formData.location}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>📝 Job Description</label>
              <textarea
                className="form-control"
                name="description"
                rows="4"
                placeholder="Describe the job responsibilities, requirements, and any other details..."
                value={formData.description}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>⚡ Required Skills</label>
              <input
                className="form-control"
                name="skills"
                type="text"
                placeholder="e.g. Carpentry, Painting, Electrical work (comma-separated)"
                value={formData.skills}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>💰 Daily Wage (₹)</label>
                <input
                  className="form-control"
                  name="wage"
                  type="number"
                  placeholder="e.g. 600"
                  value={formData.wage}
                  onChange={handleChange}
                  required
                  min="0"
                />
              </div>
              <div className="form-group">
                <label>📅 Work Date</label>
                <input
                  className="form-control"
                  name="workDate"
                  type="date"
                  value={formData.workDate}
                  onChange={handleChange}
                  required
                  min={new Date().toISOString().split("T")[0]}
                />
              </div>
            </div>

            <div className="form-group">
              <label>👥 Number of Workers Needed</label>
              <input
                className="form-control"
                name="workersNeeded"
                type="number"
                placeholder="e.g. 3"
                value={formData.workersNeeded}
                onChange={handleChange}
                required
                min="1"
              />
            </div>

            <div className="urgent-toggle-group">
              <label className="urgent-toggle-label">
                <input
                  type="checkbox"
                  checked={formData.urgent}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, urgent: e.target.checked }))
                  }
                />
                <span className="urgent-toggle-text">
                  🔥 Mark as Urgent Hiring
                  <small>Urgent jobs appear at the top with a red banner</small>
                </span>
              </label>
            </div>

            <div className="post-job-preview">
              <h4>📋 Job Preview</h4>
              <div className="preview-row">
                <span>Title:</span>
                <strong>{formData.title || "—"}</strong>
              </div>
              <div className="preview-row">
                <span>Wage:</span>
                <strong>{formData.wage ? `₹${formData.wage}/day` : "—"}</strong>
              </div>
              <div className="preview-row">
                <span>Location:</span>
                <strong>{formData.location || "—"}</strong>
              </div>
              <div className="preview-row">
                <span>Date:</span>
                <strong>
                  {formData.workDate
                    ? new Date(formData.workDate).toLocaleDateString()
                    : "—"}
                </strong>
              </div>
            </div>

            <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => navigate("/employer-dashboard")}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                style={{ flex: 1 }}
              >
                🚀 Post Job
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default PostJob;
