import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "@material/web/button/filled-button.js";
import "@material/web/button/outlined-button.js";
import "@material/web/button/filled-tonal-button.js";
import "@material/web/labs/card/filled-card.js";
import "@material/web/textfield/outlined-text-field.js";
import "@material/web/icon/icon.js";
import "../components/theme-settings-menu.js";
import { apiFetch, getCurrentUser } from "../api/client.js";
import "./LandingPage.css";

function LandingPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [stats, setStats] = useState({ total: 0, resolved: 0, inProgress: 0 });
  const currentUser = getCurrentUser();

  useEffect(() => {
    apiFetch("/api/issues")
      .then((issues) => {
        if (Array.isArray(issues)) {
          setStats({
            total: issues.length,
            resolved: issues.filter((i) => i.status === "resolved").length,
            inProgress: issues.filter((i) => i.status === "in-progress").length,
          });
        }
      })
      .catch(() => {
        // Fallback silently if backend isn't running yet
      });
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const target = currentUser?.user_type === "gov" ? "/gov/issues" : "/citizen/report";
    navigate(searchQuery.trim() ? `${target}?q=${encodeURIComponent(searchQuery.trim())}` : target);
  };

  return (
    <div className="landing-container">
      {/* Top Bar */}
      <header className="top-bar">
        <div className="brand-group" onClick={() => navigate("/")}>
          <md-icon class="brand-icon">account_balance</md-icon>
          <h1 className="logo">LocalGov Connect</h1>
        </div>

        <div className="search-login">
          <form onSubmit={handleSearchSubmit} className="landing-search-form">
            <md-outlined-text-field
              label="Search civic issues..."
              class="search-field"
              value={searchQuery}
              onInput={(e) => setSearchQuery(e.target.value)}
            >
              <md-icon slot="leading-icon">search</md-icon>
            </md-outlined-text-field>
          </form>

          <theme-settings-menu></theme-settings-menu>

          {currentUser ? (
            <md-filled-button
              onClick={() =>
                navigate(currentUser.user_type === "gov" ? "/gov/dashboard" : "/citizen/home")
              }
            >
              Go to Dashboard
            </md-filled-button>
          ) : (
            <>
              <md-outlined-button onClick={() => navigate("/citizen/login")}>
                Citizen Portal
              </md-outlined-button>
              <md-filled-button onClick={() => navigate("/gov/login")}>
                Official Portal
              </md-filled-button>
            </>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-badge">
          <md-icon>auto_awesome</md-icon>
          <span>AI-Powered Civic Issue Routing & Triage</span>
        </div>

        <h2 className="hero-title">Connecting Citizens. Solving Local Issues.</h2>
        <p className="hero-subtitle">
          Snap a photo, describe the problem, and let our Tri-Modal AI automatically
          detect severity and route your report straight to the responsible municipal department.
        </p>

        <div className="cta-buttons">
          <md-filled-button onClick={() => navigate("/citizen/login")}>
            <md-icon slot="icon">add_a_photo</md-icon>
            Report an Issue
          </md-filled-button>
          <md-filled-tonal-button onClick={() => navigate("/gov/login")}>
            <md-icon slot="icon">admin_panel_settings</md-icon>
            Official Dashboard
          </md-filled-tonal-button>
        </div>

        {/* Live Impact Metrics */}
        <div className="hero-stats-row">
          <div className="hero-stat-pill">
            <strong>{stats.total}</strong>
            <span>Issues Reported</span>
          </div>
          <div className="hero-stat-pill">
            <strong>{stats.inProgress}</strong>
            <span>In Progress</span>
          </div>
          <div className="hero-stat-pill">
            <strong>{stats.resolved}</strong>
            <span>Resolved</span>
          </div>
          <div className="hero-stat-pill">
            <strong>8</strong>
            <span>Civic Departments</span>
          </div>
        </div>
      </section>

      {/* SVG Wave Divider */}
      <div className="wave-container" aria-hidden="true">
        <svg
          className="wave-svg wave1"
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          xmlns="http://w3.org"
        >
          <path
            d="M0,160L48,165.3C96,171,192,181,288,170.7C384,160,480,128,576,133.3C672,139,768,181,864,170.7C960,160,1056,96,1152,90.7C1248,85,1344,139,1392,165.3L1440,192L1440,320L0,320Z"
            fill="var(--md-sys-color-primary-container)"
          />
        </svg>
        <svg
          className="wave-svg wave2"
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          xmlns="http://w3.org"
        >
          <path
            d="M0,96L48,117.3C96,139,192,181,288,197.3C384,213,480,203,576,170.7C672,139,768,85,864,90.7C960,96,1056,160,1152,170.7C1248,181,1344,139,1392,117.3L1440,96L1440,320L0,320Z"
            fill="var(--md-sys-color-primary-container)"
            fillOpacity="0.55"
          />
        </svg>
      </div>

      {/* Features */}
      <section className="features-section">
        <h2>Why Choose LocalGov Connect?</h2>
        <p className="section-lead">
          Built with computer vision, natural language processing, and real-time civic tracking.
        </p>
        <div className="features-cards">
          <md-filled-card class="feature-card">
            <div className="feature-icon-wrap">
              <md-icon>psychology</md-icon>
            </div>
            <h3>Tri-Modal AI Triage</h3>
            <p>
              Combines photos, text descriptions, and GPS metadata to classify issues
              and flag critical hazards immediately.
            </p>
          </md-filled-card>

          <md-filled-card class="feature-card">
            <div className="feature-icon-wrap">
              <md-icon>alt_route</md-icon>
            </div>
            <h3>Auto Department Routing</h3>
            <p>
              Eliminates manual sorting by assigning complaints directly to Roads, Power,
              Sanitation, Traffic, or Parks teams.
            </p>
          </md-filled-card>

          <md-filled-card class="feature-card">
            <div className="feature-icon-wrap">
              <md-icon>forum</md-icon>
            </div>
            <h3>Open Civic Dialogue</h3>
            <p>
              Upvote neighborhood priorities, track live status changes, and receive
              direct updates from assigned officials.
            </p>
          </md-filled-card>
        </div>
      </section>

      {/* How It Works */}
      <section className="how-it-works-section">
        <h2>How It Works</h2>
        <div className="steps-grid">
          <div className="step-item">
            <span className="step-number">1</span>
            <h4>Capture & Submit</h4>
            <p>Upload photos and details of any local civic problem in under a minute.</p>
          </div>
          <div className="step-item">
            <span className="step-number">2</span>
            <h4>AI Classification</h4>
            <p>Our model evaluates urgency and assigns the right municipal department.</p>
          </div>
          <div className="step-item">
            <span className="step-number">3</span>
            <h4>Track & Resolve</h4>
            <p>Follow progress from Pending to Resolved with transparent official updates.</p>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="landing-testimonials">
        <h2>Voices from the Community</h2>
        <div className="testimonial-cards">
          <div className="testimonial">
            <p>
              “Reporting potholes and broken streetlights takes seconds now. Seeing the
              assigned department right away gives real confidence.”
            </p>
            <span>— Local Resident</span>
          </div>
          <div className="testimonial">
            <p>
              “Critical hazards like exposed wires are automatically prioritized so our
              field teams respond faster than ever.”
            </p>
            <span>— Municipal Engineer</span>
          </div>
        </div>
      </section>

      {/* Call-to-Action */}
      <section className="get-started-section">
        <h2>Be Part of the Change</h2>
        <p>
          Join LocalGov Connect today and help build a faster, more transparent city.
        </p>
        <div className="cta-buttons">
          <md-filled-button onClick={() => navigate("/citizen/login")}>
            Create Citizen Account
          </md-filled-button>
          <md-outlined-button onClick={() => navigate("/gov/login")}>
            Official Sign In
          </md-outlined-button>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <p>© 2026 LocalGov Connect — Empowering Communities with AI</p>
      </footer>
    </div>
  );
}

export default LandingPage;
