import { useEffect, useState, useMemo } from 'react';
import '@material/web/button/filled-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/icon/icon.js';
import '@material/web/progress/circular-progress.js';
import { apiFetch } from '../api/client.js';
import './Analytics.css';

function Analytics() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/api/issues');
      setIssues(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load civic analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const metrics = useMemo(() => {
    const total = issues.length;
    const resolved = issues.filter((i) => i.status === 'resolved').length;
    const inProgress = issues.filter((i) => i.status === 'in-progress').length;
    const pending = issues.filter((i) => i.status === 'pending').length;
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

    // AI Model Metrics
    const confScores = issues
      .map((i) => i.category_confidence)
      .filter((c) => typeof c === 'number' && !Number.isNaN(c));
    const avgConfidence =
      confScores.length > 0
        ? Math.round((confScores.reduce((acc, v) => acc + v, 0) / confScores.length) * 100)
        : 0;

    const multimodalCount = issues.filter(
      (i) => i.mode_used === 'full_multimodal' || (i.image_urls && i.image_urls.length > 0)
    ).length;
    const manualReviewCount = issues.filter((i) => i.needs_manual_review).length;

    // Severity Distribution
    const severities = ['Critical', 'High', 'Medium', 'Low'].map((level) => {
      const count = issues.filter(
        (i) => (i.severity || 'Medium').toLowerCase() === level.toLowerCase()
      ).length;
      return {
        level,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
      };
    });

    // Department Performance
    const deptMap = {};
    issues.forEach((item) => {
      const dept = item.assigned_department || 'Municipal Administration';
      if (!deptMap[dept]) {
        deptMap[dept] = { name: dept, total: 0, resolved: 0, active: 0 };
      }
      deptMap[dept].total += 1;
      if (item.status === 'resolved') deptMap[dept].resolved += 1;
      else deptMap[dept].active += 1;
    });

    const deptLeaderboard = Object.values(deptMap)
      .map((d) => ({
        ...d,
        rate: d.total > 0 ? Math.round((d.resolved / d.total) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total);

    return {
      total,
      resolved,
      inProgress,
      pending,
      resolutionRate,
      avgConfidence,
      multimodalCount,
      manualReviewCount,
      severities,
      deptLeaderboard,
    };
  }, [issues]);

  const handleExportCsv = () => {
    if (issues.length === 0) return;
    const headers = [
      'ID',
      'Title',
      'Category',
      'Assigned Department',
      'Severity',
      'Status',
      'AI Confidence',
      'Created At',
    ];
    const rows = issues.map((i) => [
      i.id,
      `"${(i.title || '').replace(/"/g, '""')}"`,
      `"${i.category || ''}"`,
      `"${i.assigned_department || ''}"`,
      i.severity || 'Medium',
      i.status || 'pending',
      i.category_confidence != null ? `${Math.round(i.category_confidence * 100)}%` : 'N/A',
      new Date(i.created_at).toISOString(),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `localgov-analytics-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="analytics-page">
      <header className="analytics-header">
        <div>
          <span className="analytics-eyebrow">Municipal Intelligence & Reporting</span>
          <h1>Civic & AI Analytics</h1>
          <p className="analytics-subtitle">
            Monitor citywide resolution rates, severity trends, department efficiency, and Tri-Modal AI accuracy
          </p>
        </div>

        <div className="analytics-header-actions">
          <md-outlined-button onClick={loadAnalytics} disabled={loading}>
            <md-icon slot="icon">refresh</md-icon>
            Refresh
          </md-outlined-button>

          <md-filled-button onClick={handleExportCsv} disabled={issues.length === 0}>
            <md-icon slot="icon">download</md-icon>
            Export CSV
          </md-filled-button>
        </div>
      </header>

      {loading ? (
        <div className="analytics-loading">
          <md-circular-progress indeterminate></md-circular-progress>
          <p>Aggregating citywide telemetry...</p>
        </div>
      ) : error ? (
        <div className="analytics-empty">
          <md-icon>error_outline</md-icon>
          <p>{error}</p>
        </div>
      ) : (
        <>
          {/* Executive KPI Strip */}
          <section className="analytics-kpi-strip">
            <div className="a-kpi-card">
              <span className="a-kpi-label">Total Civic Reports</span>
              <strong className="a-kpi-val">{metrics.total}</strong>
              <span className="a-kpi-sub">
                {metrics.pending} pending • {metrics.inProgress} active
              </span>
            </div>

            <div className="a-kpi-card">
              <span className="a-kpi-label">City Resolution Rate</span>
              <strong className="a-kpi-val">{metrics.resolutionRate}%</strong>
              <span className="a-kpi-sub">{metrics.resolved} cases closed</span>
            </div>

            <div className="a-kpi-card">
              <span className="a-kpi-label">Avg AI Confidence</span>
              <strong className="a-kpi-val">
                {metrics.avgConfidence > 0 ? `${metrics.avgConfidence}%` : 'N/A'}
              </strong>
              <span className="a-kpi-sub">
                {metrics.multimodalCount} multimodal submissions
              </span>
            </div>

            <div className="a-kpi-card">
              <span className="a-kpi-label">Manual Audit Flags</span>
              <strong className="a-kpi-val">{metrics.manualReviewCount}</strong>
              <span className="a-kpi-sub">Low-confidence human checks</span>
            </div>
          </section>

          {/* Two-Column Breakdown */}
          <div className="analytics-grid-two">
            {/* Severity Breakdown */}
            <section className="analytics-panel">
              <h2>Severity Distribution</h2>
              <p className="a-panel-sub">Breakdown of citizen issues by AI urgency tier</p>

              <div className="severity-bars-wrap">
                {metrics.severities.map((item) => (
                  <div key={item.level} className="sev-bar-row">
                    <div className="sev-bar-labels">
                      <span className={`sev-dot sev-dot-${item.level.toLowerCase()}`}></span>
                      <strong>{item.level}</strong>
                      <span className="sev-count-txt">
                        {item.count} ({item.pct}%)
                      </span>
                    </div>
                    <div className="sev-track">
                      <div
                        className={`sev-fill sev-fill-${item.level.toLowerCase()}`}
                        style={{ width: `${item.pct}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Resolution Funnel */}
            <section className="analytics-panel">
              <h2>Case Lifecycle Funnel</h2>
              <p className="a-panel-sub">Current distribution across workflow stages</p>

              <div className="funnel-list">
                <div className="funnel-stage">
                  <div className="funnel-stage-head">
                    <span>1. Reported & Pending Triage</span>
                    <strong>{metrics.pending}</strong>
                  </div>
                  <div className="funnel-bar-bg">
                    <div
                      className="funnel-bar-fill fill-pending"
                      style={{
                        width: `${
                          metrics.total > 0 ? Math.round((metrics.pending / metrics.total) * 100) : 0
                        }%`,
                      }}
                    ></div>
                  </div>
                </div>

                <div className="funnel-stage">
                  <div className="funnel-stage-head">
                    <span>2. Assigned & In Progress</span>
                    <strong>{metrics.inProgress}</strong>
                  </div>
                  <div className="funnel-bar-bg">
                    <div
                      className="funnel-bar-fill fill-progress"
                      style={{
                        width: `${
                          metrics.total > 0
                            ? Math.round((metrics.inProgress / metrics.total) * 100)
                            : 0
                        }%`,
                      }}
                    ></div>
                  </div>
                </div>

                <div className="funnel-stage">
                  <div className="funnel-stage-head">
                    <span>3. Verified & Resolved</span>
                    <strong>{metrics.resolved}</strong>
                  </div>
                  <div className="funnel-bar-bg">
                    <div
                      className="funnel-bar-fill fill-resolved"
                      style={{ width: `${metrics.resolutionRate}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Department Performance Table */}
          <section className="analytics-panel">
            <h2>Department Performance Leaderboard</h2>
            <p className="a-panel-sub">Case volume and closure efficiency by municipal unit</p>

            {metrics.deptLeaderboard.length === 0 ? (
              <p className="a-empty-note">No department telemetry available yet.</p>
            ) : (
              <div className="a-table-wrap">
                <table className="a-perf-table">
                  <thead>
                    <tr>
                      <th>Department</th>
                      <th>Total Cases</th>
                      <th>Open / Active</th>
                      <th>Resolved</th>
                      <th>Closure Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.deptLeaderboard.map((dept) => (
                      <tr key={dept.name}>
                        <td className="td-dept-name">{dept.name}</td>
                        <td>{dept.total}</td>
                        <td>{dept.active}</td>
                        <td>{dept.resolved}</td>
                        <td>
                          <div className="rate-pill-cell">
                            <div className="mini-rate-track">
                              <div
                                className="mini-rate-fill"
                                style={{ width: `${dept.rate}%` }}
                              ></div>
                            </div>
                            <span>{dept.rate}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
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

export default Analytics;
