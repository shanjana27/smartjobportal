import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Components/Navbar';
import { getCurrentUser } from '../utils/profileStorage';
import { getEarningsSummary } from '../utils/api';
import './EarningsSummary.css';

function EarningsSummary() {
  const [user, setUser]     = useState(null);
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [tooltip, setTooltip] = useState(null); // { index, x, y }
  const navigate = useNavigate();

  useEffect(() => {
    const u = getCurrentUser();
    if (!u || u.role !== 'worker') { navigate('/login'); return; }
    setUser(u);
    getEarningsSummary(u.id)
      .then(res => setData(res?.data || null))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [navigate]);

  if (!user) return null;

  const breakdown = data?.monthlyBreakdown || [];
  const maxVal    = breakdown.length ? Math.max(...breakdown.map(m => m.amount), 1) : 1;

  // SVG line chart dimensions
  const W = 600, H = 200, PAD = 40;
  const chartW = W - PAD * 2;
  const chartH = H - PAD * 1.5;

  const points = breakdown.map((m, i) => ({
    x: PAD + (i / Math.max(breakdown.length - 1, 1)) * chartW,
    y: PAD + (1 - m.amount / maxVal) * chartH,
    amount: m.amount,
    month: m.month,
  }));

  const polyline = points.map(p => `${p.x},${p.y}`).join(' ');
  const areaPath = points.length > 1
    ? `M${points[0].x},${H - PAD / 2} ` +
      points.map(p => `L${p.x},${p.y}`).join(' ') +
      ` L${points[points.length - 1].x},${H - PAD / 2} Z`
    : '';

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="page-content earnings-page">
        <div className="page-header">
          <h1>💰 My Earnings</h1>
          <p>Your private earnings summary — only visible to you.</p>
        </div>

        {loading ? (
          <div className="empty-state"><div className="empty-icon">⏳</div><h3>Loading...</h3></div>
        ) : !data || data.completedJobs === 0 ? (
          <div className="empty-state card card-body">
            <div className="empty-icon">💸</div>
            <h3>No earnings yet</h3>
            <p>Complete jobs to start tracking your earnings here.</p>
            <button className="btn btn-primary" onClick={() => navigate('/jobs')}>Find Jobs</button>
          </div>
        ) : (
          <>
            {/* ── Stats ── */}
            <div className="earnings-stats-grid">
              {[
                { label: 'This Week',      value: `₹${data.weeklyEarnings.toLocaleString()}`,  icon: '📅', color: 'blue',   sub: 'Current week' },
                { label: 'This Month',     value: `₹${data.monthlyEarnings.toLocaleString()}`, icon: '🗓️', color: 'green',  sub: 'Current month' },
                { label: 'Total Earned',   value: `₹${data.totalEarnings.toLocaleString()}`,   icon: '💰', color: 'purple', sub: 'All time' },
                { label: 'Jobs Completed', value: data.completedJobs,                          icon: '🏆', color: 'orange', sub: 'Completed jobs' },
              ].map(s => (
                <div key={s.label} className="earnings-stat-card">
                  <div className={`earnings-stat-icon ${s.color}`}>{s.icon}</div>
                  <div className="earnings-stat-info">
                    <h3>{s.value}</h3>
                    <p>{s.label}</p>
                    <span>{s.sub}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* ── Line Chart ── */}
            {breakdown.length > 0 && (
              <div className="earnings-chart-card card card-body">
                <div className="chart-header">
                  <div>
                    <h3>Earnings Trend</h3>
                    <p>Monthly breakdown — last {breakdown.length} months</p>
                  </div>
                  <div className="chart-total-badge">
                    Total: ₹{data.totalEarnings.toLocaleString()}
                  </div>
                </div>

                <div className="chart-wrap" style={{ position: 'relative' }}>
                  <svg viewBox={`0 0 ${W} ${H}`} className="earnings-svg" preserveAspectRatio="xMidYMid meet">
                    {/* Grid lines */}
                    {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
                      const y = PAD + (1 - t) * chartH;
                      return (
                        <g key={i}>
                          <line x1={PAD} y1={y} x2={W - PAD} y2={y} stroke="#fef08a" strokeWidth="1" strokeDasharray="4 4" />
                          <text x={PAD - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#9ca3af">
                            ₹{Math.round(maxVal * t / 1000) > 0 ? `${Math.round(maxVal * t / 1000)}k` : '0'}
                          </text>
                        </g>
                      );
                    })}

                    {/* Area fill */}
                    {areaPath && (
                      <path d={areaPath} fill="url(#areaGrad)" opacity="0.35" />
                    )}

                    {/* Line */}
                    {points.length > 1 && (
                      <polyline points={polyline} fill="none" stroke="url(#lineGrad)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    )}

                    {/* Dots + hover targets */}
                    {points.map((p, i) => (
                      <g key={i}>
                        <circle cx={p.x} cy={p.y} r="5" fill="white" stroke="#a78bfa" strokeWidth="2.5" />
                        <circle cx={p.x} cy={p.y} r="14" fill="transparent"
                          onMouseEnter={() => setTooltip({ i, x: p.x, y: p.y, amount: p.amount, month: p.month })}
                          onMouseLeave={() => setTooltip(null)}
                          style={{ cursor: 'pointer' }}
                        />
                        {/* X-axis labels */}
                        <text x={p.x} y={H - 4} textAnchor="middle" fontSize="10" fill="#9ca3af">
                          {p.month.slice(5)}
                        </text>
                      </g>
                    ))}

                    {/* Tooltip */}
                    {tooltip && (
                      <g>
                        <rect
                          x={tooltip.x - 44} y={tooltip.y - 38}
                          width="88" height="32"
                          rx="6" fill="#1e1b4b" opacity="0.9"
                        />
                        <text x={tooltip.x} y={tooltip.y - 22} textAnchor="middle" fontSize="11" fill="white" fontWeight="700">
                          {tooltip.month}
                        </text>
                        <text x={tooltip.x} y={tooltip.y - 10} textAnchor="middle" fontSize="11" fill="#c4b5fd">
                          ₹{tooltip.amount.toLocaleString()}
                        </text>
                      </g>
                    )}

                    {/* Gradients */}
                    <defs>
                      <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#a78bfa" />
                        <stop offset="100%" stopColor="#7c3aed" />
                      </linearGradient>
                      <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a78bfa" />
                        <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>

                {/* Bar chart below */}
                <div className="bar-chart-row">
                  {breakdown.map(({ month, amount }) => (
                    <div key={month} className="bar-col">
                      <span className="bar-amount">₹{amount >= 1000 ? `${(amount / 1000).toFixed(1)}k` : amount}</span>
                      <div className="bar-track">
                        <div className="bar-fill" style={{ height: `${(amount / maxVal) * 100}%` }} />
                      </div>
                      <span className="bar-label">{month.slice(5)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── Recent Jobs ── */}
            {data.recentJobs.length > 0 && (
              <div className="card card-body recent-jobs-card">
                <h3>Recent Completed Jobs</h3>
                <div className="recent-earnings-list">
                  {data.recentJobs.map((job, i) => (
                    <div key={i} className="recent-earning-item">
                      <div className="rei-left">
                        <div className="rei-icon">🏁</div>
                        <div>
                          <p className="rei-title">{job.jobTitle || 'Job'}</p>
                          <p className="rei-date">{new Date(job.date).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                        </div>
                      </div>
                      <span className="rei-wage">+₹{(job.wage || 0).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default EarningsSummary;
