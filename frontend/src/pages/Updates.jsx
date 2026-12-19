import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import '@material/web/button/filled-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/button/text-button.js';
import '@material/web/textfield/outlined-text-field.js';
import '@material/web/select/outlined-select.js';
import '@material/web/select/select-option.js';
import '@material/web/icon/icon.js';
import '@material/web/progress/circular-progress.js';
import { apiFetch, getCurrentUser } from '../api/client.js';
import './Updates.css';

const FILTER_TABS = [
  { key: 'all', label: 'All Activity', icon: 'dynamic_feed' },
  { key: 'mine', label: 'My Reports', icon: 'person_pin' },
  { key: 'in-progress', label: 'In Progress', icon: 'engineering' },
  { key: 'resolved', label: 'Resolved', icon: 'check_circle' },
];

function Updates() {
  const navigate = useNavigate();
  const currentUser = getCurrentUser();

  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchUpdates = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/api/issues');
      const sorted = (Array.isArray(data) ? data : []).sort(
        (a, b) =>
          new Date(b.last_status_changed_at || b.updated_at || b.created_at) -
          new Date(a.last_status_changed_at || a.updated_at || a.created_at)
      );
      setIssues(sorted);
    } catch (err) {
      setError(err.message || 'Failed to load civic updates.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUpdates();
  }, []);

  const departments = useMemo(() => {
    const set = new Set();
    issues.forEach((item) => {
      if (item.assigned_department) set.add(item.assigned_department);
    });
    return Array.from(set).sort();
  }, [issues]);

  const summaryCounts = useMemo(() => {
    return {
      total: issues.length,
      inProgress: issues.filter((i) => i.status === 'in-progress').length,
      resolved: issues.filter((i) => i.status === 'resolved').length,
      mine: currentUser?.id
        ? issues.filter((i) => i.citizen_id === currentUser.id).length
        : 0,
    };
  }, [issues, currentUser?.id]);

  const filteredUpdates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return issues.filter((item) => {
      if (activeTab === 'mine' && item.citizen_id !== currentUser?.id) {
        return false;
      }
      if (activeTab === 'in-progress' && item.status !== 'in-progress') {
        return false;
      }
      if (activeTab === 'resolved' && item.status !== 'resolved') {
        return false;
      }
      if (departmentFilter !== 'all' && item.assigned_department !== departmentFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.title || ''} ${item.description || ''} ${
          item.assigned_department || ''
        } ${item.address || ''} ${item.resolution_notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [issues, activeTab, departmentFilter, searchQuery, currentUser?.id]);

  const getTimelineIcon = (status) => {
    if (status === 'resolved') return 'check_circle';
    if (status === 'in-progress') return 'engineering';
    return 'schedule';
  };

  const getStatusHeadline = (item) => {
    const dept = item.assigned_department || item.category || 'Municipal Department';
    if (item.status === 'resolved') {
      return `Resolved by ${dept}`;
    }
    if (item.status === 'in-progress') {
      return `Active work underway by ${dept}`;
    }
    return `Reported & routed to ${dept}`;
  };

  return (
    <div className="updates-page">
      <header className="updates-header">
        <div>
          <span className="updates-eyebrow">Real-Time Civic Feed</span>
          <h1>Status Updates & Resolutions</h1>
          <p className="updates-subtitle">
            Track live department actions, field progress, and resolved neighborhood issues
          </p>
        </div>

        <md-outlined-button onClick={fetchUpdates} disabled={loading}>
          <md-icon slot="icon">refresh</md-icon>
          Refresh
        </md-outlined-button>
      </header>

      {/* Summary Metrics Strip */}
      <section className="updates-summary-row" aria-label="Activity summary">
        <div className="summary-pill-card">
          <md-icon>campaign</md-icon>
          <div>
            <strong>{summaryCounts.total}</strong>
            <span>Total Updates</span>
          </div>
        </div>
        <div className="summary-pill-card">
          <md-icon>engineering</md-icon>
          <div>
            <strong>{summaryCounts.inProgress}</strong>
            <span>In Progress</span>
          </div>
        </div>
        <div className="summary-pill-card">
          <md-icon>verified</md-icon>
          <div>
            <strong>{summaryCounts.resolved}</strong>
            <span>Resolved</span>
          </div>
        </div>
        <div className="summary-pill-card">
          <md-icon>person_pin</md-icon>
          <div>
            <strong>{summaryCounts.mine}</strong>
            <span>My Reports</span>
          </div>
        </div>
      </section>

      {/* Filter Tabs */}
      <div className="updates-tabs-row" role="tablist">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`update-tab-btn ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            <md-icon>{tab.icon}</md-icon>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Search & Department Filter */}
      <div className="updates-controls-row">
        <md-outlined-text-field
          class="updates-search-box"
          label="Search updates, resolution notes, or location"
          value={searchQuery}
          onInput={(e) => setSearchQuery(e.target.value)}
        >
          <md-icon slot="leading-icon">search</md-icon>
          {searchQuery && (
            <md-icon-button
              slot="trailing-icon"
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
            >
              <md-icon>close</md-icon>
            </md-icon-button>
          )}
        </md-outlined-text-field>

        <md-outlined-select
          class="updates-dept-select"
          label="Department"
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
        >
          <md-select-option value="all">
            <div slot="headline">All Departments</div>
          </md-select-option>
          {departments.map((dept) => (
            <md-select-option key={dept} value={dept}>
              <div slot="headline">{dept}</div>
            </md-select-option>
          ))}
        </md-outlined-select>
      </div>

      {/* Timeline Feed */}
      {loading ? (
        <div className="updates-loading">
          <md-circular-progress indeterminate></md-circular-progress>
          <p>Loading latest civic updates...</p>
        </div>
      ) : error ? (
        <div className="updates-empty">
          <md-icon>error_outline</md-icon>
          <p>{error}</p>
        </div>
      ) : filteredUpdates.length === 0 ? (
        <div className="updates-empty">
          <md-icon>notifications_none</md-icon>
          <h3>No updates match your filters</h3>
          <p>Switch tabs or clear your search to view all civic activity.</p>
        </div>
      ) : (
        <div className="updates-timeline">
          {filteredUpdates.map((item) => {
            const eventTime =
              item.last_status_changed_at || item.updated_at || item.created_at;
            const isMine = currentUser?.id && item.citizen_id === currentUser.id;

            return (
              <article
                key={item.id}
                className="timeline-entry"
                onClick={() => navigate(`/citizen/report/${item.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate(`/citizen/report/${item.id}`);
                }}
              >
                <div className={`timeline-marker marker-${item.status}`}>
                  <md-icon>{getTimelineIcon(item.status)}</md-icon>
                </div>

                <div className="timeline-card">
                  <div className="timeline-card-top">
                    <span className="timeline-action-label">
                      {getStatusHeadline(item)}
                    </span>
                    <span className="timeline-timestamp">
                      {new Date(eventTime).toLocaleString()}
                    </span>
                  </div>

                  <div className="timeline-title-row">
                    <h3>{item.title}</h3>
                    <div className="timeline-badges">
                      {isMine && <span className="mine-badge">Your Report</span>}
                      <span className={`status-chip status-${item.status}`}>
                        {item.status?.replace('-', ' ')}
                      </span>
                    </div>
                  </div>

                  {item.resolution_notes ? (
                    <div className="official-note-box">
                      <md-icon>verified</md-icon>
                      <p>{item.resolution_notes}</p>
                    </div>
                  ) : (
                    <p className="timeline-desc">
                      {item.description?.length > 140
                        ? `${item.description.slice(0, 140)}...`
                        : item.description}
                    </p>
                  )}

                  <div className="timeline-card-footer">
                    <span className="timeline-location">
                      {item.address ? `📍 ${item.address}` : `Category: ${item.category}`}
                    </span>
                    <span className="timeline-link">Open Thread →</span>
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

export default Updates;
