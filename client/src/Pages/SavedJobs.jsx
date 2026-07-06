import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../Components/Navbar";
import { getCurrentUser } from "../utils/api";
import {
  getSavedJobs,
  removeSavedJob,
  applyForJob,
  getWorkerApplications,
} from "../utils/api";
import "./SharedPages.css";

function SavedJobs() {
  const [user, setUser] = useState(null);
  const [savedJobs, setSavedJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const navigate = useNavigate();

  // Load user and data
  useEffect(() => {
    const loadUserAndData = async () => {
      try {
        const u = await getCurrentUser();
        if (!u || u.role !== "worker") {
          navigate("/login");
          return;
        }
        setUser(u);
        await Promise.all([loadSavedJobs(u.id), loadApplications(u.id)]);
      } catch (err) {
        console.error("Load user/data error:", err);
      } finally {
        setLoading(false);
      }
    };
    loadUserAndData();
  }, [navigate]);

  const loadSavedJobs = useCallback(async (userId) => {
    try {
      console.log("getSavedJobs API call for userId:", userId);
      const res = await getSavedJobs(userId);
      console.log("getSavedJobs response:", res);
      // Backend returns {success: true, data: [savedJobs]}, each with populated jobId
      setSavedJobs(res.data || []);
      console.log("Loaded saved jobs:", res.data?.length || 0, res.data?.[0]);
    } catch (err) {
      console.error("loadSavedJobs error:", err);
      setSavedJobs([]);
      showToast("Failed to load saved jobs");
    }
  }, []);

  const loadApplications = async (userId) => {
    try {
      const res = await getWorkerApplications(userId);
      setApplications(res.data || res || []);
    } catch {
      setApplications([]);
    }
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const handleUnsave = useCallback(async (savedJobId) => {
    console.log("Unsaving savedJobId:", savedJobId);
    try {
      await removeSavedJob(savedJobId);
      setSavedJobs((prev) => prev.filter((j) => j._id !== savedJobId));
      showToast("Job removed from saved");
    } catch (err) {
      console.error("Unsave error:", err);
      showToast(err.message || "Failed to unsave");
    }
  }, []);

  const hasApplied = useCallback(
    (savedJob) => {
      const jobId = savedJob.jobId?._id;
      return applications.some(
        (a) => a.jobId?._id?.toString() === jobId?.toString(),
      );
    },
    [applications],
  );

  const handleApply = useCallback(
    async (savedJob) => {
      const job = savedJob.jobId;
      if (hasApplied(savedJob)) return;
      console.log("Applying for jobId:", job._id);
      try {
        const res = await applyForJob({
          jobId: job._id,
          workerId: user?.id,
          workerEmail: user?.email,
          workerName: user?.name,
        });
        setApplications((prev) => [...prev, res.data]);
        showToast("Application submitted!");
        // Refresh applications
        if (user) loadApplications(user.id);
      } catch (err) {
        console.error("Apply error:", err);
        showToast(err.message || "Failed to apply");
      }
    },
    [user, applications, hasApplied, loadApplications],
  );

  if (!user || loading) {
    return (
      <div className="page-wrapper">
        <Navbar />
        <div className="page-content">
          <div className="empty-state">
            <div className="empty-icon">⏳</div>
            <h3>{loading ? "Loading saved jobs..." : "Loading..."}</h3>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrapper">
      <Navbar />
      {toast && <div className="toast toast-success">{toast}</div>}

      <div className="page-content">
        <div className="page-header">
          <h1>Saved Jobs</h1>
          <p>
            {savedJobs.length} job{savedJobs.length !== 1 ? "s" : ""} saved
          </p>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => {
              loadSavedJobs(user.id);
              loadApplications(user.id);
            }}
          >
            ↻ Refresh
          </button>
        </div>

        {savedJobs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🔖</div>
            <h3>No saved jobs yet</h3>
            <p>
              Browse jobs and click the bookmark icon to save them for later.
            </p>
            <button
              className="btn btn-primary"
              onClick={() => navigate("/jobs")}
            >
              Browse Jobs
            </button>
          </div>
        ) : (
          <div className="saved-jobs-grid">
            {savedJobs.map((savedJob) => {
              const job = savedJob.jobId || {};
              return (
                <div
                  key={savedJob._id}
                  className="saved-job-card card card-hover"
                >
                  <div className="sjc-header">
                    <div>
                      <h3>{job.jobTitle || "Untitled Job"}</h3>
                      <p className="sjc-employer">
                        🏢 {job.employerId?.name || "Unknown employer"}
                      </p>
                    </div>
                    <button
                      className="unsave-btn"
                      onClick={() => handleUnsave(savedJob._id)}
                      title="Remove from saved"
                    >
                      🔖
                    </button>
                  </div>

                  <div className="sjc-meta">
                    <span>📍 {job.location || "Location TBD"}</span>
                    <span>
                      📅{" "}
                      {job.workDate
                        ? new Date(job.workDate).toLocaleDateString()
                        : "Date TBD"}
                    </span>
                    {job.category && <span>🏷️ {job.category}</span>}
                  </div>

                  <div className="wage-badge-large">
                    💰 ₹{job.wage || 0}/day
                  </div>

                  <div className="skills-list" style={{ margin: "10px 0" }}>
                    {(job.requiredSkills || job.skills || "")
                      .toString()
                      .split(",")
                      .slice(0, 4)
                      .map((s, i) => (
                        <span key={i} className="skill-tag">
                          {s.toString().trim()}
                        </span>
                      ))}
                  </div>

                  <div className="sjc-footer">
                    <span className="workers-needed">
                      👥 {job.workersNeeded || 1} needed
                    </span>
                    <button
                      className={`btn btn-sm ${hasApplied(savedJob) ? "btn-applied" : "btn-success"}`}
                      onClick={() => handleApply(savedJob)}
                      disabled={hasApplied(savedJob)}
                    >
                      {hasApplied(savedJob) ? "✓ Applied" : "Apply Now"}
                    </button>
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

export default SavedJobs;
