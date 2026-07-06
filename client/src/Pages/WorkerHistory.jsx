import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../Components/Navbar";
import { getCurrentUser } from "../utils/profileStorage";
import { getWorkerApplications, getReviews } from "../utils/api";
import "./SharedPages.css";

function WorkerHistory() {
  const [user, setUser] = useState(null);
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState({
    completed: 0,
    totalEarnings: 0,
    avgRating: 0,
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const init = async () => {
      const u = getCurrentUser();
      if (!u || u.role !== "worker") {
        navigate("/login");
        return;
      }
      setUser(u);
      await loadHistory(u.id);
    };
    init();
  }, [navigate]);

  const loadHistory = async (workerId) => {
    try {
      setLoading(true);

      // Get ALL worker applications from API
      const appsRes = await getWorkerApplications(workerId);
      const allApps = appsRes.data || appsRes || [];

      // Filter COMPLETED applications only
      const completedApps = allApps.filter((app) => app.status === "completed");

      console.log(
        "WorkerHistory - Completed apps:",
        completedApps.length,
        completedApps[0],
      );

      // Calculate stats
      const totalEarnings = completedApps.reduce((sum, app) => {
        return sum + parseInt(app.jobId?.wage || 0);
      }, 0);

      // Get reviews for this worker
      const reviewsRes = await getReviews(workerId);
      const reviews = reviewsRes.data || reviewsRes || [];
      const avgRating = reviews.length
        ? (
            reviews.reduce((sum, r) => sum + (r.rating || 0), 0) /
            reviews.length
          ).toFixed(1)
        : 0;

      setHistory(completedApps);
      setStats({
        completed: completedApps.length,
        totalEarnings,
        avgRating,
      });
    } catch (error) {
      console.error("WorkerHistory load error:", error);
    } finally {
      setLoading(false);
    }
  };

  const refreshHistory = () => loadHistory(user.id);

  if (!user) return null;

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="page-content">
        <div className="page-header">
          <h1>Job History</h1>
          <p>Your completed jobs and earnings overview.</p>
          <button className="btn btn-outline btn-sm" onClick={refreshHistory}>
            ↻ Refresh
          </button>
        </div>

        <div className="stats-grid" style={{ marginBottom: 28 }}>
          <div className="stat-card">
            <div className="stat-icon green">🏆</div>
            <div className="stat-info">
              <h3>{stats.completed}</h3>
              <p>Jobs Completed</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon purple">💰</div>
            <div className="stat-info">
              <h3>₹{stats.totalEarnings.toLocaleString()}</h3>
              <p>Total Earnings</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon orange">⭐</div>
            <div className="stat-info">
              <h3>{stats.avgRating || "—"}</h3>
              <p>Average Rating</p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <div className="empty-icon">⏳</div>
            <h3>Loading history...</h3>
          </div>
        ) : history.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📜</div>
            <h3>No completed jobs yet</h3>
            <p>
              Your completed jobs will appear here once employers mark them as
              done.
            </p>
            <button
              className="btn btn-primary"
              onClick={() => navigate("/jobs")}
            >
              Find Jobs
            </button>
          </div>
        ) : (
          <div className="history-list">
            {history.map((item) => (
              <div key={item._id} className="history-card card">
                <div className="hc-body">
                  <div className="hc-icon">✅</div>
                  <div className="hc-info">
                    <h3>{item.jobId?.jobTitle || "Job Removed"}</h3>
                    <p className="hc-employer">
                      🏢 {item.jobId?.employerId?.name || "Unknown Employer"}
                    </p>
                    <div className="hc-meta-row">
                      <span>📍 {item.jobId?.location || "—"}</span>
                      <span>
                        📅{" "}
                        {item.jobId?.workDate
                          ? new Date(item.jobId.workDate).toLocaleDateString()
                          : "—"}
                      </span>
                      <span>💰 ₹{item.jobId?.wage || 0}/day</span>
                    </div>
                  </div>
                  <div className="hc-right">
                    <span className="badge badge-completed">Completed</span>
                    <p className="hc-date">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default WorkerHistory;
