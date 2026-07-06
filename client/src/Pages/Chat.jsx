import { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../Components/Navbar";
import {
  getCurrentUser,
  getWorkerApplications,
  getJobApplications,
  getJobsByEmployer,
  getMessages,
  sendMessage as apiSendMessage,
  getWorkerProfile,
  getEmployerProfile,
} from "../utils/api";
import "./Chat.css";

function Chat() {
  const [user, setUser] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [msgText, setMsgText] = useState("");
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const initChat = async () => {
      try {
        const u = await getCurrentUser();
        if (!u) { navigate("/login"); return; }
        setUser(u);
        await buildConversations(u);
      } catch (err) {
        console.error("Chat init error:", err);
      } finally {
        setLoading(false);
      }
    };
    initChat();
  }, [navigate]);

  // Auto-open conversation from URL params
  useEffect(() => {
    if (conversations.length === 0 || loading) return;
    const jobId = searchParams.get("jobId");
    const otherId = searchParams.get("otherId");
    if (jobId && otherId) {
      const conv = conversations.find(
        (c) => c.jobId === jobId && c.otherId === otherId
      );
      if (conv) openConversation(conv);
      else openConversation(conversations[0]);
    } else if (!activeConv) {
      openConversation(conversations[0]);
    }
  }, [conversations, loading]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const buildConversations = async (u) => {
    try {
      let convs = [];

      if (u.role === "worker") {
        const appsRes = await getWorkerApplications(u.id);
        const apps = appsRes.data || appsRes || [];

        convs = await Promise.all(
          apps.map(async (app) => {
            // jobId is populated from backend
            const job = app.jobId;
            if (!job || !job._id) return null;

            const jobId = job._id;
            const employerUserId =
              typeof job.employerId === "object"
                ? job.employerId._id
                : job.employerId;

            if (!employerUserId) return null;

            let otherName = job.employerId?.name || "Employer";
            let otherInitial = otherName.charAt(0).toUpperCase();

            try {
              const epRes = await getEmployerProfile(employerUserId);
              const ep = epRes?.data;
              if (ep?.companyName) otherName = ep.companyName;
              otherInitial = otherName.charAt(0).toUpperCase();
            } catch {}

            let lastMsg = null;
            try {
              const msgsRes = await getMessages(jobId, employerUserId);
              const msgs = msgsRes.data || msgsRes || [];
              lastMsg = msgs[msgs.length - 1] || null;
            } catch {}

            return {
              key: `${jobId}_${employerUserId}`,
              jobId,
              otherId: employerUserId,
              jobTitle: job.jobTitle || "Job",
              otherName,
              otherInitial,
              lastMsg,
              appStatus: app.status,
              workerSkills: "",
            };
          })
        );
      } else {
        // Employer
        const jobsRes = await getJobsByEmployer(u.id);
        const myJobs = jobsRes.data || jobsRes || [];

        const allApps = [];
        for (const job of myJobs) {
          try {
            const appsRes = await getJobApplications(job._id);
            (appsRes.data || []).forEach((a) =>
              allApps.push({ ...a, _jobObj: job })
            );
          } catch {}
        }

        convs = await Promise.all(
          allApps.map(async (app) => {
            const job = app._jobObj;
            const workerUser = app.workerId;
            if (!workerUser || !workerUser._id) return null;

            const workerId = workerUser._id;
            let otherName = workerUser.name || "Worker";
            let workerSkills = "";

            try {
              const wpRes = await getWorkerProfile(workerId);
              const wp = wpRes?.data;
              if (wp?.skills?.length) workerSkills = wp.skills.join(", ");
            } catch {}

            let lastMsg = null;
            try {
              const msgsRes = await getMessages(job._id, workerId);
              const msgs = msgsRes.data || msgsRes || [];
              lastMsg = msgs[msgs.length - 1] || null;
            } catch {}

            return {
              key: `${job._id}_${workerId}`,
              jobId: job._id,
              otherId: workerId,
              jobTitle: job.jobTitle || "Job",
              otherName,
              otherInitial: otherName.charAt(0).toUpperCase(),
              lastMsg,
              appStatus: app.status,
              workerSkills,
            };
          })
        );
      }

      const valid = convs.filter(Boolean);
      valid.sort((a, b) => {
        const aT = a.lastMsg ? new Date(a.lastMsg.createdAt) : 0;
        const bT = b.lastMsg ? new Date(b.lastMsg.createdAt) : 0;
        return bT - aT;
      });
      setConversations(valid);
    } catch (err) {
      console.error("Build conversations error:", err);
    }
  };

  const openConversation = useCallback((conv) => {
    setActiveConv(conv);
    loadMessages(conv.jobId, conv.otherId);
  }, []);

  const loadMessages = async (jobId, otherId) => {
    try {
      const res = await getMessages(jobId, otherId);
      setMessages(res.data || res || []);
    } catch {
      setMessages([]);
    }
  };

  // Poll every 4s when a conversation is open
  useEffect(() => {
    if (!activeConv) return;
    const interval = setInterval(() => {
      loadMessages(activeConv.jobId, activeConv.otherId);
    }, 4000);
    return () => clearInterval(interval);
  }, [activeConv]);

  const handleSend = async () => {
    if (!msgText.trim() || !activeConv || !user) return;
    const text = msgText.trim();
    setMsgText("");
    try {
      const res = await apiSendMessage({
        jobId: activeConv.jobId,
        receiverId: activeConv.otherId,
        message: text,
      });
      setMessages((prev) => [...prev, res.data]);
      buildConversations(user);
    } catch (err) {
      console.error("Send message error:", err);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (ts) => {
    if (!ts) return "";
    const d = new Date(ts);
    const now = new Date();
    return d.toDateString() === now.toDateString()
      ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : d.toLocaleDateString([], { month: "short", day: "numeric" });
  };

  if (loading) {
    return (
      <div className="page-wrapper">
        <Navbar />
        <div className="page-content">
          <div className="empty-state">
            <div className="empty-icon">💬</div>
            <h3>Loading conversations...</h3>
          </div>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="chat-page">
        {/* Sidebar */}
        <aside className="conv-sidebar">
          <div className="conv-sidebar-header">
            <h2>💬 Messages ({conversations.length})</h2>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => buildConversations(user)}
            >
              ↻
            </button>
          </div>

          {conversations.length === 0 ? (
            <div className="conv-empty">
              <span>💬</span>
              <p>No conversations yet</p>
              <p className="conv-empty-hint">
                {user.role === "worker"
                  ? "Apply to jobs to start chatting with employers."
                  : "Post jobs to receive worker applications."}
              </p>
              <button
                className="btn btn-primary"
                onClick={() =>
                  navigate(user.role === "worker" ? "/jobs" : "/post-job")
                }
              >
                {user.role === "worker" ? "Find Jobs" : "Post Job"}
              </button>
            </div>
          ) : (
            <div className="conv-list">
              {conversations.map((conv) => (
                <div
                  key={conv.key}
                  className={`conv-item ${activeConv?.key === conv.key ? "active" : ""}`}
                  onClick={() => openConversation(conv)}
                >
                  <div className="conv-avatar">{conv.otherInitial}</div>
                  <div className="conv-info">
                    <div className="conv-top-row">
                      <span className="conv-name">{conv.otherName}</span>
                      <span className="conv-time">
                        {formatTime(conv.lastMsg?.createdAt)}
                      </span>
                    </div>
                    <p className="conv-job-title">📋 {conv.jobTitle}</p>
                    <p className="conv-last-msg">
                      {conv.lastMsg
                        ? (conv.lastMsg.senderId?._id === user.id ||
                          conv.lastMsg.senderId === user.id
                            ? "You: "
                            : "") +
                          (conv.lastMsg.message || "").slice(0, 40) +
                          ((conv.lastMsg.message || "").length > 40 ? "…" : "")
                        : "Say hello!"}
                    </p>
                  </div>
                  <span
                    className={`badge badge-${conv.appStatus}`}
                    style={{ fontSize: 10 }}
                  >
                    {conv.appStatus}
                  </span>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Chat Window */}
        <div className="chat-window">
          {!activeConv ? (
            <div className="chat-window-empty">
              <span className="chat-empty-icon">💬</span>
              <h3>Select a conversation</h3>
              <p>Click a conversation to start chatting</p>
            </div>
          ) : (
            <>
              <div className="chat-header">
                <div className="chat-header-avatar">
                  {activeConv.otherInitial}
                </div>
                <div className="chat-header-info">
                  <h3>{activeConv.otherName}</h3>
                  <p>
                    📋 {activeConv.jobTitle} ·{" "}
                    <span className={`badge badge-${activeConv.appStatus}`}>
                      {activeConv.appStatus}
                    </span>
                  </p>
                </div>
                {activeConv.workerSkills && (
                  <div className="chat-header-skills">
                    {activeConv.workerSkills
                      .split(",")
                      .slice(0, 3)
                      .map((s, i) => (
                        <span key={i} className="skill-tag">
                          {s.trim()}
                        </span>
                      ))}
                  </div>
                )}
              </div>

              <div className="chat-messages-area">
                {messages.length === 0 ? (
                  <div className="chat-no-messages">
                    <span>👋</span>
                    <p>No messages yet. Start the conversation!</p>
                  </div>
                ) : (
                  <>
                    {messages.map((m, idx) => {
                      const isMine =
                        m.senderId?._id === user.id ||
                        m.senderId === user.id;
                      const showDate =
                        idx === 0 ||
                        new Date(m.createdAt).toDateString() !==
                          new Date(messages[idx - 1]?.createdAt).toDateString();
                      return (
                        <div key={m._id || idx}>
                          {showDate && (
                            <div className="chat-date-divider">
                              <span>
                                {new Date(m.createdAt).toLocaleDateString([], {
                                  weekday: "long",
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                            </div>
                          )}
                          <div
                            className={`chat-bubble-row ${isMine ? "mine" : "theirs"}`}
                          >
                            {!isMine && (
                              <div className="bubble-avatar">
                                {activeConv.otherInitial}
                              </div>
                            )}
                            <div
                              className={`chat-bubble ${isMine ? "bubble-mine" : "bubble-theirs"}`}
                            >
                              <p className="bubble-text">{m.message}</p>
                              <p className="bubble-time">
                                {new Date(m.createdAt).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>

              <div className="chat-input-area">
                <textarea
                  className="chat-textarea"
                  placeholder="Type message... (Enter to send)"
                  value={msgText}
                  onChange={(e) => setMsgText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  rows={1}
                />
                <button
                  className="chat-send-btn"
                  onClick={handleSend}
                  disabled={!msgText.trim()}
                >
                  ➤
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Chat;
