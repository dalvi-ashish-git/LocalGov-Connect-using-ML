import { useEffect, useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import '@material/web/button/filled-button.js';
import '@material/web/button/filled-tonal-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/button/text-button.js';
import '@material/web/textfield/outlined-text-field.js';
import '@material/web/select/outlined-select.js';
import '@material/web/select/select-option.js';
import '@material/web/icon/icon.js';
import '@material/web/progress/circular-progress.js';
import { apiFetch, getCurrentUser } from '../api/client.js';
import './GovIssues.css';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'in-progress', label: 'In Progress' },
  { key: 'resolved', label: 'Resolved' },
];

function GovIssues() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentUser = getCurrentUser();

  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  // Default to 'department' if official has a department assigned
  const [scope, setScope] = useState(currentUser?.department ? 'department' : 'all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('severity');
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');

  useEffect(() => {
    setSearchQuery(searchParams.get('q') || '');
  }, [searchParams]);

  const loadIssues = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/api/issues');
      setIssues(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load civic issues queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIssues();
  }, []);

  const handleSearchChange = (val) => {
    setSearchQuery(val);
    if (val.trim()) {
      setSearchParams({ q: val });
    } else {
      setSearchParams({});
    }
  };

  const handleClaimIssue = async (e, issue) => {
    e.stopPropagation();
    if (!currentUser?.id) return;
    if (issue.assigned_department !== currentUser.department) {
      alert(`Only officials in ${issue.assigned_department} can self-assign this issue.`);
      return;
    }

    setBusyId(issue.id);
    try {
      const updated = await apiFetch(`/api/issues/${issue.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          gov_official_id: currentUser.id,
          status: 'in-progress',
        }),
      });
      setIssues((prev) =>
        prev.map((item) =>
          item.id === issue.id
            ? {
                ...item,
                ...updated,
                official: {
                  full_name: currentUser.full_name,
                  designation: currentUser.designation,
                },
              }
            : item
        )
      );
    } catch (err) {
      alert(err.message || 'Failed to assign issue.');
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickStatus = async (e, issueId, nextStatus) => {
    e.stopPropagation();
    setBusyId(issueId);
    try {
      const updated = await apiFetch(`/api/issues/${issueId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setIssues((prev) =>
        prev.map((item) => (item.id === issueId ? { ...item, ...updated } : item))
      );
    } catch (err) {
      alert(err.message || 'Failed to update status.');
    } finally {
      setBusyId(null);
    }
  };

  const deptCount = useMemo(() => {
    if (!currentUser?.department) return 0;
    return issues.filter((i) => i.assigned_department === currentUser.department).length;
  }, [issues, currentUser?.department]);

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return issues
      .filter((item) => {
        if (scope === 'department' && currentUser?.department) {
          if (item.assigned_department !== currentUser.department) return false;
        }
        if (scope === 'assigned' && currentUser?.id) {
          if (item.gov_official_id !== currentUser.id) return false;
        }
        if (scope === 'unassigned') {
          if (item.gov_official_id) return false;
        }
        if (statusFilter !== 'all' && item.status !== statusFilter) {
          return false;
        }
        if (severityFilter !== 'all') {
          if ((item.severity || 'Medium').toLowerCase() !== severityFilter) return false;
        }
        if (q) {
          const hay = `${item.title || ''} ${item.description || ''} ${item.category || ''} ${
            item.assigned_department || ''
          } ${item.address || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'severity') {
          return (b.severity_score || 0) - (a.severity_score || 0);
        }
        if (sortBy === 'oldest') {
          return new Date(a.created_at) - new Date(b.created_at);
        }
        return new Date(b.created_at) - new Date(a.created_at);
      });
  }, [issues, scope, statusFilter, severityFilter, sortBy, searchQuery, currentUser]);

  const formatStatus = (s) => (s ? s.replace('-', ' ') : 'pending');

  return (
    <div className="gov-issues-page">
      <header className="gov-issues-header">
        <div>
          <span className="gov-issues-eyebrow">Municipal Issue Queue</span>
          <h1>Manage Civic Reports</h1>
          <p className="gov-issues-subtitle">
            Triage AI-routed complaints, claim assignments in your department, and update resolution statuses
          </p>
        </div>

        <md-outlined-button onClick={loadIssues} disabled={loading}>
          <md-icon slot="icon">refresh</md-icon>
          Refresh Queue
        </md-outlined-button>
      </header>

      {/* Queue Scope Switcher */}
      <div className="gov-scope-bar" role="tablist" aria-label="Queue scope">
        {currentUser?.department && (
          <button
            type="button"
            className={`gov-pill-tab ${scope === 'department' ? 'active' : ''}`}
            onClick={() => setScope('department')}
          >
            My Dept: {currentUser.department} ({deptCount})
          </button>
        )}

        <button
          type="button"
          className={`gov-pill-tab ${scope === 'all' ? 'active' : ''}`}
          onClick={() => setScope('all')}
        >
          All City Issues ({issues.length})
        </button>

        <button
          type="button"
          className={`gov-pill-tab ${scope === 'assigned' ? 'active' : ''}`}
          onClick={() => setScope('assigned')}
        >
          Assigned to Me
        </button>

        <button
          type="button"
          className={`gov-pill-tab ${scope === 'unassigned' ? 'active' : ''}`}
          onClick={() => setScope('unassigned')}
        >
          Unassigned
        </button>
      </div>

      {/* Filter & Sort Controls */}
      <div className="gov-filter-toolbar">
        <md-outlined-text-field
          class="gov-search-input"
          label="Search title, department, or location"
          value={searchQuery}
          onInput={(e) => handleSearchChange(e.target.value)}
        >
          <md-icon slot="leading-icon">search</md-icon>
          {searchQuery && (
            <md-icon-button
              slot="trailing-icon"
              type="button"
              onClick={() => handleSearchChange('')}
              aria-label="Clear search"
            >
              <md-icon>close</md-icon>
            </md-icon-button>
          )}
        </md-outlined-text-field>

        <md-outlined-select
          class="gov-select-box"
          label="Severity"
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
        >
          <md-select-option value="all">
            <div slot="headline">All Severities</div>
          </md-select-option>
          <md-select-option value="critical">
            <div slot="headline">Critical</div>
          </md-select-option>
          <md-select-option value="high">
            <div slot="headline">High</div>
          </md-select-option>
          <md-select-option value="medium">
            <div slot="headline">Medium</div>
          </md-select-option>
          <md-select-option value="low">
            <div slot="headline">Low</div>
          </md-select-option>
        </md-outlined-select>

        <md-outlined-select
          class="gov-select-box"
          label="Sort By"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
        >
          <md-select-option value="severity">
            <div slot="headline">Highest Severity</div>
          </md-select-option>
          <md-select-option value="newest">
            <div slot="headline">Newest First</div>
          </md-select-option>
          <md-select-option value="oldest">
            <div slot="headline">Oldest First</div>
          </md-select-option>
        </md-outlined-select>
      </div>

      {/* Status Chips */}
      <div className="gov-status-chips">
        {STATUS_TABS.map((st) => (
          <button
            key={st.key}
            type="button"
            className={`gov-status-chip-btn ${statusFilter === st.key ? 'active' : ''}`}
            onClick={() => setStatusFilter(st.key)}
          >
            {st.label}
          </button>
        ))}
      </div>

      {/* Issues List */}
      {loading ? (
        <div className="gov-issues-loading">
          <md-circular-progress indeterminate></md-circular-progress>
          <p>Loading municipal queue...</p>
        </div>
      ) : error ? (
        <div className="gov-issues-empty">
          <md-icon>error_outline</md-icon>
          <p>{error}</p>
        </div>
      ) : filteredIssues.length === 0 ? (
        <div className="gov-issues-empty">
          <md-icon>task_alt</md-icon>
          <h3>No issues match your filters</h3>
          <p>
            {scope === 'department'
              ? 'No open issues in your department right now. Switch to "All City Issues" to view citywide reports.'
              : 'Try switching queue scope or clearing active filters.'}
          </p>
        </div>
      ) : (
        <div className="gov-queue-list">
          {filteredIssues.map((issue) => {
            const sev = issue.severity || 'Medium';
            const thumb = issue.image_urls?.[0] || null;
            const isSameDept =
              !currentUser?.department ||
              issue.assigned_department === currentUser.department;
            const isAssignedToMe =
              currentUser?.id && issue.gov_official_id === currentUser.id;
            const isBusy = busyId === issue.id;

            return (
              <article
                key={issue.id}
                className="gov-queue-card"
                onClick={() => navigate(`/govlayout/issues/${issue.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate(`/govlayout/issues/${issue.id}`);
                }}
              >
                {thumb && (
                  <div className="gov-card-thumb">
                    <img src={thumb} alt={issue.title} loading="lazy" />
                  </div>
                )}

                <div className="gov-card-content">
                  <div className="gov-card-top-row">
                    <div className="gov-card-badges">
                      <span className={`sev-pill sev-${sev.toLowerCase()}`}>{sev}</span>
                      <span className={`status-chip status-${issue.status}`}>
                        {formatStatus(issue.status)}
                      </span>
                      {issue.needs_manual_review && (
                        <span className="review-flag-pill">Needs Review</span>
                      )}
                    </div>
                    <span className="gov-card-date">
                      {new Date(issue.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <h3>{issue.title}</h3>
                  <p className="gov-card-desc">
                    {issue.description?.length > 140
                      ? `${issue.description.slice(0, 140)}...`
                      : issue.description}
                  </p>

                  <div className="gov-card-meta-row">
                    <span className="gov-meta-tag">
                      <md-icon>account_balance</md-icon>
                      {issue.assigned_department || issue.category}
                    </span>
                    {issue.address && (
                      <span className="gov-meta-tag">
                        <md-icon>location_on</md-icon>
                        {issue.address}
                      </span>
                    )}
                    <span className="gov-meta-tag">
                      <md-icon>person</md-icon>
                      {issue.official
                        ? `Assigned: ${issue.official.full_name}`
                        : 'Unassigned'}
                    </span>
                  </div>

                  <div className="gov-card-actions">
                    {!issue.gov_official_id && isSameDept && (
                      <md-filled-tonal-button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) => handleClaimIssue(e, issue.id)}
                      >
                        <md-icon slot="icon">person_add</md-icon>
                        Assign to Me
                      </md-filled-tonal-button>
                    )}

                    {!isSameDept && (
                      <span className="other-dept-hint">
                        Assigned to {issue.assigned_department || 'another department'}
                      </span>
                    )}

                    {isAssignedToMe && issue.status !== 'resolved' && (
                      <md-filled-button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) => handleQuickStatus(e, issue.id, 'resolved')}
                      >
                        <md-icon slot="icon">check_circle</md-icon>
                        Mark Resolved
                      </md-filled-button>
                    )}

                    <md-text-button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/govlayout/issues/${issue.id}`);
                      }}
                    >
                      Inspect Details →
                    </md-text-button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default GovIssues;
