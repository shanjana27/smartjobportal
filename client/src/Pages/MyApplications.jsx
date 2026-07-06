import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../Components/Navbar";
import { getCurrentUser } from "../utils/profileStorage";
import { getWorkerApplications } from "../utils/api";
import "./SharedPages.css";

function MyApplications() {
  const [user, setUser] = useState(null);
  const [applications, setApplications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const u = getCurrentUser();
    if (!u || u.role !== "worker") {
      navigate("/login");
      return;
    }
    setUser(u);
    loadData(u.id);
  }, [navigate]);

  const loadData = async (id) => {
    try {
      setLoading(true);
      const res = await getWorkerApplications(id);
      setApplications(res?.data || []);
    } catch (err) {
      showToast("Failed to load applications");
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const filtered =
    filter === "all"
      ? applications
      : applications.filter((a) => a.status === filter);

  const statusCounts = {
    all: applications.length,
    pending: applications.filter((a) => a.status === "pending").length,
    accepted: applications.filter((a) => a.status === "accepted").length,
    rejected: applications.filter((a) => a.status === "rejected").length,
    completed: applications.filter((a) => a.status === "completed").length,
  };

  if (!user) return null;

  return (
    <div className="page-wrapper">
      <Navbar />
      {toast && <div className="toast toast-success">{toast}</div>}

      <div className="page-content">
        <div className="page-header">
          <h1>My Applications</h1>
          <p>Track the status of all your job applications.</p>
        </div>

        <div className="stats-grid" style={{ marginBottom: 24 }}>
          {[
            {
              label: "Total Applied",
              value: statusCounts.all,
              icon: "📋",
              color: "purple",
            },
            {
              label: "Pending",
              value: statusCounts.pending,
              icon: "⏳",
              color: "orange",
            },
            {
              label: "Accepted",
              value: statusCounts.accepted,
              icon: "✅",
              color: "green",
            },
            {
              label: "Completed",
              value: statusCounts.completed,
              icon: "🏆",
              color: "blue",
            },
          ].map((s) => (
            <div key={s.label} className="stat-card">
              <div className={`stat-icon ${s.color}`}>{s.icon}</div>
              <div className="stat-info">
                <h3>{s.value}</h3>
                <p>{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="filter-tabs">
          {["all", "pending", "accepted", "rejected", "completed"].map((f) => (
            <button
              key={f}
              className={`filter-tab ${filter === f ? "active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)} ({statusCounts[f] || 0})
            </button>
          ))}
        </div>

        {loading ? (
          <div className="empty-state">
            <div className="empty-icon">⏳</div>
            <h3>Loading...</h3>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <h3>
              No applications{" "}
              {filter !== "all" ? `with status "${filter}"` : "yet"}
            </h3>
            <p>Start applying to jobs to see them here.</p>
            <button
              className="btn btn-primary"
              onClick={() => navigate("/jobs")}
            >
              Find Jobs
            </button>
          </div>
        ) : (
          <div className="app-cards-list">
            {filtered.map((app) => {
              const job = app.jobId;
              return (
                <div key={app._id} className="app-track-card card">
                  <div className="atc-left">
                    <div className="atc-job-icon">💼</div>
                    <div className="atc-info">
                      <h3>{job?.jobTitle || "Job Removed"}</h3>
                      <p className="atc-employer">
                        🏢 {job?.employerId?.name || "—"}
                      </p>
                      <p className="atc-meta">
                        📍 {job?.location || "—"} · 📅{" "}
                        {job?.workDate
                          ? new Date(job.workDate).toLocaleDateString()
                          : "—"}
                        {job?.wage && ` · 💰 ₹${job.wage}/day`}
                      </p>
                      {app.proposedWage && (
                        <p className="atc-meta">
                          💬 Your proposed wage: ₹{app.proposedWage}/day
                        </p>
                      )}
                      {app.coverNote && (
                        <p className="atc-note">"{app.coverNote}"</p>
                      )}
                    </div>
                  </div>
                  <div className="atc-right">
                    <span className={`badge badge-${app.status}`}>
                      {app.status}
                    </span>
                    <p className="atc-date">
                      Applied {new Date(app.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default MyApplications;
