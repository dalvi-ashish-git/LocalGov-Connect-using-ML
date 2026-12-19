import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "@material/web/button/filled-button.js";
import "@material/web/button/outlined-button.js";
import "@material/web/button/text-button.js";
import "@material/web/icon/icon.js";
import "@material/web/progress/circular-progress.js";
import { apiFetch, getCurrentUser } from "../api/client.js";
import "./Home.css";

const QUICK_CATEGORIES = [
  { label: "Pothole & Road", icon: "add_road", category: "Pothole and Road Damage" },
  { label: "Garbage & Waste", icon: "delete_sweep", category: "Solid Waste and Garbage" },
  { label: "Electric & Poles", icon: "bolt", category: "Damaged Electric Wires and Poles" },
  { label: "Fallen Tree", icon: "park", category: "Fallen or Dangerous Tree" },
];

function Home() {
  const navigate = useNavigate();
  const cachedUser = getCurrentUser();

  const [citizen, setCitizen] = useState(cachedUser);
  const [myIssues, setMyIssues] = useState([]);
  const [communityIssues, setCommunityIssues] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    resolved: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadDashboardData = async () => {
      try {
        const [profileData, allIssues] = await Promise.all([
          apiFetch("/api/citizens/me").catch(() => cachedUser),
          apiFetch("/api/issues").catch(() => []),
        ]);

        if (!isMounted) return;

        if (profileData) {
          setCitizen(profileData);
        }

        const issuesList = Array.isArray(allIssues) ? allIssues : [];
        const userId = profileData?.id || cachedUser?.id;

        const mine = userId
          ? issuesList.filter((item) => item.citizen_id === userId)
          : [];

        setStats({
          total: mine.length,
          pending: mine.filter((i) => i.status === "pending").length,
          inProgress: mine.filter((i) => i.status === "in-progress").length,
          resolved: mine.filter((i) => i.status === "resolved").length,
        });

        setMyIssues(mine.slice(0, 3));
        setCommunityIssues(issuesList.slice(0, 4));
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadDashboardData();
    return () => {
      isMounted = false;
    };
  }, []);

  const displayName =
    citizen?.full_name && citizen.full_name !== "Anonymous"
      ? citizen.full_name
      : citizen?.email?.split("@")[0] || "Citizen";

  const avatarUrl =
    citizen?.profile_photo_url || citizen?.auth_provider_photo_url || null;

  const formatStatusLabel = (status) => {
    if (!status) return "Pending";
    return status.replace("-", " ");
  };

  return (
    <div className="citizen-home">
      <section className="welcome-card">
        <div className="welcome-text">
          <span className="welcome-eyebrow">Citizen Civic Portal</span>
          <h1>Welcome back, {displayName}</h1>
          <p>
            Spot a local hazard? Submit a photo and description—our Tri-Modal AI
            routes it straight to the right municipal department.
          </p>
          <div className="welcome-actions">
            <md-filled-button onClick={() => navigate("/citizen/report/new")}>
              <md-icon slot="icon">add_a_photo</md-icon>
              Report New Issue
            </md-filled-button>
            <md-outlined-button onClick={() => navigate("/citizen/report")}>
              <md-icon slot="icon">list_alt</md-icon>
              Browse All Issues
            </md-outlined-button>
          </div>
        </div>

        <div className="welcome-profile-box" onClick={() => navigate("/citizen/profile")}>
          {avatarUrl ? (
            <img src={avatarUrl} alt={displayName} className="profile-photo" />
          ) : (
            <div className="profile-photo-fallback">
              {displayName.charAt(0).toUpperCase()}
            </div>
          )}
          <span className="profile-edit-hint">Edit Profile</span>
        </div>
      </section>

      <section className="home-stats-grid" aria-label="Your report statistics">
        <div className="home-stat-card">
          <div className="stat-icon-wrap stat-total">
            <md-icon>assignment</md-icon>
          </div>
          <div>
            <span className="stat-value">{stats.total}</span>
            <span className="stat-label">My Reports</span>
          </div>
        </div>

        <div className="home-stat-card">
          <div className="stat-icon-wrap stat-pending">
            <md-icon>schedule</md-icon>
          </div>
          <div>
            <span className="stat-value">{stats.pending}</span>
            <span className="stat-label">Pending</span>
          </div>
        </div>

        <div className="home-stat-card">
          <div className="stat-icon-wrap stat-progress">
            <md-icon>engineering</md-icon>
          </div>
          <div>
            <span className="stat-value">{stats.inProgress}</span>
            <span className="stat-label">In Progress</span>
          </div>
        </div>

        <div className="home-stat-card">
          <div className="stat-icon-wrap stat-resolved">
            <md-icon>check_circle</md-icon>
          </div>
          <div>
            <span className="stat-value">{stats.resolved}</span>
            <span className="stat-label">Resolved</span>
          </div>
        </div>
      </section>
      <section className="card-section">
        <div className="section-header-row">
          <div>
            <h2>Quick Report by Category</h2>
            <p className="section-subtext">Start a report pre-tagged for faster AI triage</p>
          </div>
        </div>
        <div className="quick-category-grid">
          {QUICK_CATEGORIES.map((item) => (
            <button
              key={item.category}
              type="button"
              className="quick-category-tile"
              onClick={() =>
                navigate(`/citizen/report/new?category=${encodeURIComponent(item.category)}`)
              }
            >
              <md-icon>{item.icon}</md-icon>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </section>
      <div className="home-main-grid">
        <section className="card-section">
          <div className="section-header-row">
            <h2>My Recent Issues</h2>
            <md-text-button onClick={() => navigate("/citizen/report")}>
              View All
              <md-icon slot="trailing-icon">arrow_forward</md-icon>
            </md-text-button>
          </div>

          {loading ? (
            <div className="home-loading-box">
              <md-circular-progress indeterminate></md-circular-progress>
            </div>
          ) : myIssues.length === 0 ? (
            <div className="home-empty-state">
              <md-icon>inbox</md-icon>
              <p>You haven't reported any civic issues yet.</p>
              <md-filled-button onClick={() => navigate("/citizen/report/new")}>
                Submit Your First Report
              </md-filled-button>
            </div>
          ) : (
            <div className="issue-list">
              {myIssues.map((issue) => (
                <div
                  key={issue.id}
                  className="issue-card clickable-card"
                  onClick={() => navigate(`/citizen/report/${issue.id}`)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") navigate(`/citizen/report/${issue.id}`);
                  }}
                >
                  <div className="issue-header">
                    <span className="issue-title">{issue.title}</span>
                    <span className={`status-chip status-${issue.status}`}>
                      {formatStatusLabel(issue.status)}
                    </span>
                  </div>

                  <div className="issue-meta-badges">
                    <span className="meta-pill">
                      <md-icon>category</md-icon>
                      {issue.category}
                    </span>
                    {issue.assigned_department && (
                      <span className="meta-pill dept-pill">
                        <md-icon>account_balance</md-icon>
                        {issue.assigned_department}
                      </span>
                    )}
                    {issue.severity && (
                      <span className={`severity-pill sev-${issue.severity.toLowerCase()}`}>
                        {issue.severity}
                      </span>
                    )}
                  </div>

                  <div className="issue-footer-row">
                    <span className="issue-date">
                      Updated {new Date(issue.updated_at || issue.created_at).toLocaleDateString()}
                    </span>
                    <span className="view-detail-cue">Details →</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card-section">
          <div className="section-header-row">
            <h2>Live Neighborhood Activity</h2>
            <md-text-button onClick={() => navigate("/citizen/updates")}>
              All Updates
              <md-icon slot="trailing-icon">arrow_forward</md-icon>
            </md-text-button>
          </div>

          {loading ? (
            <div className="home-loading-box">
              <md-circular-progress indeterminate></md-circular-progress>
            </div>
          ) : communityIssues.length === 0 ? (
            <div className="home-empty-state">
              <md-icon>campaign</md-icon>
              <p>No neighborhood reports yet. Be the first to report an issue!</p>
            </div>
          ) : (
            <div className="update-list">
              {communityIssues.map((item) => (
                <div
                  key={item.id}
                  className="update-card clickable-card"
                  onClick={() => navigate(`/citizen/report/${item.id}`)}
                >
                  <div className="update-top-row">
                    <strong>{item.title}</strong>
                    <span className={`status-chip status-${item.status}`}>
                      {formatStatusLabel(item.status)}
                    </span>
                  </div>
                  <p className="update-dept-line">
                    Routed to <strong>{item.assigned_department || item.category}</strong>
                    {item.address ? ` • ${item.address}` : ""}
                  </p>
                  <span className="issue-date">
                    {new Date(item.updated_at || item.created_at).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default Home;
