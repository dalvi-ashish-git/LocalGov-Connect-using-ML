import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import '@material/web/button/filled-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/button/text-button.js';
import '@material/web/icon/icon.js';
import '@material/web/progress/circular-progress.js';
import { apiFetch, getCurrentUser } from '../api/client.js';
import './GovDashboard.css';

function GovDashboard() {
  const navigate = useNavigate();
  const official = getCurrentUser();

  const [issues, setIssues] = useState([]);
  const [officialsCount, setOfficialsCount] = useState(0);
  const [scope, setScope] = useState('all'); // 'all' | 'department'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [issuesData, officialsData] = await Promise.all([
        apiFetch('/api/issues'),
        apiFetch('/api/officials').catch(() => []),
      ]);
      setIssues(Array.isArray(issuesData) ? issuesData : []);
      setOfficialsCount(Array.isArray(officialsData) ? officialsData.length : 0);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const scopedIssues = useMemo(() => {
    if (scope === 'department' && official?.department) {
      return issues.filter((i) => i.assigned_department === official.department);
    }
    return issues;
  }, [issues, scope, official?.department]);

  const kpis = useMemo(() => {
    const total = scopedIssues.length;
    const pending = scopedIssues.filter((i) => i.status === 'pending').length;
    const inProgress = scopedIssues.filter((i) => i.status === 'in-progress').length;
    const resolved = scopedIssues.filter((i) => i.status === 'resolved').length;
    const critical = scopedIssues.filter(
      (i) =>
        i.status !== 'resolved' &&
        (i.severity === 'Critical' || i.severity === 'High' || (i.severity_score || 0) >= 3)
    ).length;
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

    return { total, pending, inProgress, resolved, critical, resolutionRate };
  }, [scopedIssues]);

  const categoryBreakdown = useMemo(() => {
    const counts = {};
    scopedIssues.forEach((i) => {
      const key = i.assigned_department || i.category || 'Unassigned';
      counts[key] = (counts[key] || 0) + 1;
    });
    const maxVal = Math.max(...Object.values(counts), 1);
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({
        name,
        count,
        percent: Math.round((count / maxVal) * 100),
      }));
  }, [scopedIssues]);

  const urgentQueue = useMemo(() => {
    return scopedIssues
      .filter((i) => i.status !== 'resolved')
      .sort((a, b) => (b.severity_score || 0) - (a.severity_score || 0))
      .slice(0, 5);
  }, [scopedIssues]);

  const recentIssues = useMemo(() => {
    return [...scopedIssues]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 6);
  }, [scopedIssues]);

  const formatStatus = (s) => (s ? s.replace('-', ' ') : 'pending');

  return (
    <div className="gov-dashboard-page">
      {/* Official Welcome Banner */}
      <section className="gov-hero-banner">
        <div className="gov-hero-text">
          <span className="gov-eyebrow">Municipal Operations Center</span>
          <h1>Welcome, {official?.full_name || 'Department Official'}</h1>
          <p>
            {official?.designation || 'Officer'} •{' '}
            <strong>{official?.department || 'Municipal Administration'}</strong>
          </p>
        </div>

        <div className="gov-hero-controls">
          <div className="gov-scope-switch">
            <button
              type="button"
              className={`gov-scope-btn ${scope === 'all' ? 'active' : ''}`}
              onClick={() => setScope('all')}
            >
              Citywide ({issues.length})
            </button>
            {official?.department && (
              <button
                type="button"
                className={`gov-scope-btn ${scope === 'department' ? 'active' : ''}`}
                onClick={() => setScope('department')}
              >
                My Dept
              </button>
            )}
          </div>

          <md-outlined-button onClick={loadDashboard} disabled={loading}>
            <md-icon slot="icon">refresh</md-icon>
            Refresh
          </md-outlined-button>

          <md-filled-button onClick={() => navigate('/gov/issues')}>
            <md-icon slot="icon">assignment</md-icon>
            Manage Queue
          </md-filled-button>
        </div>
      </section>

      {error && (
        <div className="gov-error-banner">
          <md-icon>error_outline</md-icon>
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards Grid */}
      <section className="gov-kpi-grid" aria-label="Civic metrics">
        <div className="gov-kpi-card">
          <div className="kpi-icon kpi-total">
            <md-icon>folder_open</md-icon>
          </div>
          <div>
            <span className="kpi-num">{kpis.total}</span>
            <span className="kpi-title">Total Issues</span>
          </div>
        </div>

        <div className="gov-kpi-card">
          <div className="kpi-icon kpi-pending">
            <md-icon>pending_actions</md-icon>
          </div>
          <div>
            <span className="kpi-num">{kpis.pending}</span>
            <span className="kpi-title">Awaiting Action</span>
          </div>
        </div>

        <div className="gov-kpi-card">
          <div className="kpi-icon kpi-progress">
            <md-icon>engineering</md-icon>
          </div>
          <div>
            <span className="kpi-num">{kpis.inProgress}</span>
            <span className="kpi-title">In Progress</span>
          </div>
        </div>

        <div className="gov-kpi-card">
          <div className="kpi-icon kpi-resolved">
            <md-icon>task_alt</md-icon>
          </div>
          <div>
            <span className="kpi-num">
              {kpis.resolved} <small>({kpis.resolutionRate}%)</small>
            </span>
            <span className="kpi-title">Resolved Rate</span>
          </div>
        </div>

        <div className="gov-kpi-card">
          <div className="kpi-icon kpi-urgent">
            <md-icon>warning</md-icon>
          </div>
          <div>
            <span className="kpi-num">{kpis.critical}</span>
            <span className="kpi-title">High / Critical Open</span>
          </div>
        </div>

        <div className="gov-kpi-card">
          <div className="kpi-icon kpi-staff">
            <md-icon>groups</md-icon>
          </div>
          <div>
            <span className="kpi-num">{officialsCount}</span>
            <span className="kpi-title">Active Officials</span>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="gov-loading-box">
          <md-circular-progress indeterminate></md-circular-progress>
          <p>Loading municipal analytics...</p>
        </div>
      ) : (
        <>
          {/* Middle Two-Column Analytics & Priority Queue */}
          <div className="gov-analytics-grid">
            {/* Department Workload Distribution */}
            <section className="gov-panel">
              <div className="gov-panel-head">
                <div>
                  <h2>Department Workload</h2>
                  <p className="panel-sub">Issues routed by Tri-Modal AI</p>
                </div>
                <md-text-button onClick={() => navigate('/gov/departments')}>
                  Departments →
                </md-text-button>
              </div>

              {categoryBreakdown.length === 0 ? (
                <p className="panel-empty">No issues recorded in this view yet.</p>
              ) : (
                <div className="workload-bars-list">
                  {categoryBreakdown.map((item) => (
                    <div key={item.name} className="workload-row">
                      <div className="workload-label-row">
                        <span>{item.name}</span>
                        <strong>{item.count}</strong>
                      </div>
                      <div className="workload-track">
                        <div
                          className="workload-fill"
                          style={{ width: `${item.percent}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Priority Triage Queue */}
            <section className="gov-panel">
              <div className="gov-panel-head">
                <div>
                  <h2>Priority Triage Queue</h2>
                  <p className="panel-sub">Open issues ranked by AI severity score</p>
                </div>
                <md-text-button onClick={() => navigate('/gov/issues')}>
                  Full Queue →
                </md-text-button>
              </div>

              {urgentQueue.length === 0 ? (
                <p className="panel-empty">No open issues waiting in the queue.</p>
              ) : (
                <div className="priority-list">
                  {urgentQueue.map((item) => {
                    const sev = item.severity || 'Medium';
                    return (
                      <div
                        key={item.id}
                        className="priority-item"
                        onClick={() => navigate(`/govlayout/issues/${item.id}`)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') navigate(`/govlayout/issues/${item.id}`);
                        }}
                      >
                        <div className="priority-item-main">
                          <strong>{item.title}</strong>
                          <span>
                            {item.assigned_department || item.category}
                            {item.needs_manual_review ? ' • Needs Review' : ''}
                          </span>
                        </div>
                        <span className={`sev-pill sev-${sev.toLowerCase()}`}>{sev}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Recent Incoming Reports Table */}
          <section className="gov-panel">
            <div className="gov-panel-head">
              <div>
                <h2>Recent Citizen Reports</h2>
                <p className="panel-sub">Click any report to inspect evidence, assign, or resolve</p>
              </div>
              <md-text-button onClick={() => navigate('/gov/issues')}>
                View All ({scopedIssues.length})
              </md-text-button>
            </div>

            {recentIssues.length === 0 ? (
              <p className="panel-empty">No reports submitted yet.</p>
            ) : (
              <div className="gov-table-wrap">
                <table className="gov-issues-table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Department</th>
                      <th>Severity</th>
                      <th>Status</th>
                      <th>Reported</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentIssues.map((issue) => {
                      const sev = issue.severity || 'Medium';
                      return (
                        <tr
                          key={issue.id}
                          onClick={() => navigate(`/govlayout/issues/${issue.id}`)}
                        >
                          <td className="td-title">{issue.title}</td>
                          <td>{issue.assigned_department || issue.category}</td>
                          <td>
                            <span className={`sev-pill sev-${sev.toLowerCase()}`}>{sev}</span>
                          </td>
                          <td>
                            <span className={`status-chip status-${issue.status}`}>
                              {formatStatus(issue.status)}
                            </span>
                          </td>
                          <td>{new Date(issue.created_at).toLocaleDateString()}</td>
                          <td>
                            <span className="table-inspect-link">Inspect →</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default GovDashboard;
