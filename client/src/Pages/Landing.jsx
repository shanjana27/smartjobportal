import { useNavigate } from 'react-router-dom';
import './Landing.css';

const features = [
  { icon: '⚡', title: 'Instant Matching', desc: 'Smart algorithm connects workers to jobs based on skills and location.', color: 'yellow' },
  { icon: '💰', title: 'Transparent Wages', desc: 'Clear daily wage system with direct negotiation between parties.', color: 'blue' },
  { icon: '🛡️', title: 'Verified Profiles', desc: 'Background-checked workers you can trust on your job site.', color: 'pink' },
  { icon: '📱', title: 'Simple Interface', desc: 'Designed for everyone — no technical skills required.', color: 'yellow' },
];

const stats = [
  { value: '10,000+', label: 'Workers Registered', color: 'yellow' },
  { value: '5,000+', label: 'Jobs Posted', color: 'blue' },
  { value: '50+', label: 'Cities Covered', color: 'pink' },
  { value: '98%', label: 'Satisfaction Rate', color: 'yellow' },
];

function Landing() {
  const navigate = useNavigate();

  return (
    <div className="landing-page">

      {/* Navbar */}
      <header className="landing-header">
        <div className="landing-nav">
          <div className="landing-logo">
            <span className="logo-icon">⚡</span>
            <span>SmartHire</span>
          </div>
          <div className="landing-nav-actions">
            <button onClick={() => navigate('/login')} className="btn-ghost-nav">Login</button>
            <button onClick={() => navigate('/signup')} className="btn-solid-nav">Get Started</button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="hero-section">
        <div className="hero-inner">
          <div className="hero-eyebrow">India's Daily Wage Platform</div>
          <h1 className="hero-title">
            Hire skilled workers.<br />
            Find work today.
          </h1>
          <p className="hero-subtitle">
            SmartHire connects daily wage workers with employers — fast, transparent, and reliable.
          </p>
          <div className="hero-actions">
            <button onClick={() => navigate('/signup')} className="btn-primary-hero">Find Jobs</button>
            <button onClick={() => navigate('/signup')} className="btn-outline-hero">Post a Job</button>
          </div>
          <div className="hero-trust">
            <span>✓ Free to join</span>
            <span>✓ No hidden fees</span>
            <span>✓ Instant matching</span>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="stats-section">
        <div className="stats-inner">
          {stats.map((s, i) => (
            <div key={i} className={`stat-item stat-${s.color}`}>
              <h3>{s.value}</h3>
              <p>{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="features-section">
        <div className="features-inner">
          <div className="section-header">
            <h2>Why SmartHire?</h2>
            <p>Everything you need to find work or hire workers, in one place.</p>
          </div>
          <div className="features-grid">
            {features.map((f, i) => (
              <div key={i} className={`feature-card feature-${f.color}`}>
                <div className="feature-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <div className="cta-inner">
          <h2>Ready to get started?</h2>
          <p>Join thousands of workers and employers already using SmartHire.</p>
          <div className="cta-actions">
            <button onClick={() => navigate('/signup')} className="btn-primary-hero">Sign Up as Worker</button>
            <button onClick={() => navigate('/signup')} className="btn-outline-hero">Sign Up as Employer</button>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <p>© 2025 SmartHire · Empowering daily wage workers across India.</p>
      </footer>

    </div>
  );
}

export default Landing;
