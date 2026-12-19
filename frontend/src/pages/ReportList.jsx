import { useEffect, useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import '@material/web/button/filled-button.js';
import '@material/web/button/filled-tonal-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/textfield/outlined-text-field.js';
import '@material/web/select/outlined-select.js';
import '@material/web/select/select-option.js';
import '@material/web/icon/icon.js';
import '@material/web/progress/circular-progress.js';
import { apiFetch, getCurrentUser } from '../api/client.js';
import './ReportList.css';

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
];

function ReportList() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentUser = getCurrentUser();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [scope, setScope] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');

  useEffect(() => {
    setSearchTerm(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    let isMounted = true;
    const fetchReports = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await apiFetch('/api/issues');
        if (isMounted) {
          setReports(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Failed to load civic reports.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchReports();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSearchChange = (val) => {
    setSearchTerm(val);
    if (val.trim()) {
      setSearchParams({ q: val });
    } else {
      setSearchParams({});
    }
  };

  const filteredReports = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    return reports
      .filter((item) => {
        if (scope === 'mine' && currentUser?.id && item.citizen_id !== currentUser.id) {
          return false;
        }
        if (statusFilter !== 'all' && item.status !== statusFilter) {
          return false;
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
        if (sortBy === 'upvotes') {
          const aUp = (a.votes || []).filter((v) => v.vote_type === 'upvote').length;
          const bUp = (b.votes || []).filter((v) => v.vote_type === 'upvote').length;
          return bUp - aUp;
        }
        return new Date(b.created_at) - new Date(a.created_at);
      });
  }, [reports, scope, statusFilter, sortBy, searchTerm, currentUser?.id]);

  const formatStatus = (s) => (s ? s.replace('-', ' ') : 'pending');

  return (
    <div className="report-list-container">
      <div className="report-list-header">
        <div className="header-left-group">
          <md-filled-button
            class="new-report-top-btn"
            onClick={() => navigate('/citizen/report/new')}
          >
            <md-icon slot="icon">add</md-icon>
            New Report
          </md-filled-button>

          <div>
            <h1>Civic Issues Feed</h1>
            <p className="report-list-subtitle">
              Browse community reports, track municipal progress, and support local priorities
            </p>
          </div>
        </div>

        <div className="scope-toggle-group">
          <button
            type="button"
            className={`scope-btn ${scope === 'all' ? 'active' : ''}`}
            onClick={() => setScope('all')}
          >
            All Reports ({reports.length})
          </button>
          <button
            type="button"
            className={`scope-btn ${scope === 'mine' ? 'active' : ''}`}
            onClick={() => setScope('mine')}
          >
            My Reports
          </button>
        </div>
      </div>

      {/* Filter & Sort Toolbar */}
      <div className="filter-toolbar">
        <md-outlined-text-field
          class="toolbar-search-input"
          label="Filter by title, department, or location"
          value={searchTerm}
          onInput={(e) => handleSearchChange(e.target.value)}
        >
          <md-icon slot="leading-icon">search</md-icon>
          {searchTerm && (
            <md-icon-button
              slot="trailing-icon"
              type="button"
              onClick={() => handleSearchChange('')}
              aria-label="Clear filter"
            >
              <md-icon>close</md-icon>
            </md-icon-button>
          )}
        </md-outlined-text-field>

        <md-outlined-select
          class="toolbar-sort-select"
          label="Sort by"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
        >
          <md-select-option value="newest">
            <div slot="headline">Newest First</div>
          </md-select-option>
          <md-select-option value="severity">
            <div slot="headline">Highest Severity</div>
          </md-select-option>
          <md-select-option value="upvotes">
            <div slot="headline">Most Upvoted</div>
          </md-select-option>
        </md-outlined-select>
      </div>

      {/* Status Chips */}
      <div className="status-filter-row" role="tablist" aria-label="Filter by status">
        {STATUS_FILTERS.map((st) => (
          <button
            key={st.value}
            type="button"
            className={`filter-chip ${statusFilter === st.value ? 'active' : ''}`}
            onClick={() => setStatusFilter(st.value)}
          >
            {st.label}
          </button>
        ))}
      </div>

      {/* Content States */}
      {loading ? (
        <div className="report-list-loading">
          <md-circular-progress indeterminate></md-circular-progress>
          <p>Loading civic issues...</p>
        </div>
      ) : error ? (
        <div className="report-list-empty">
          <md-icon>error_outline</md-icon>
          <p>{error}</p>
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="report-list-empty">
          <md-icon>search_off</md-icon>
          <h3>No matching reports found</h3>
          <p>Try clearing your filters or submit a new civic issue report.</p>
          <md-filled-button onClick={() => navigate('/citizen/report/new')}>
            <md-icon slot="icon">add</md-icon>
            Report an Issue
          </md-filled-button>
        </div>
      ) : (
        <div className="report-cards-grid">
          {filteredReports.map((report) => {
            const thumbUrl = report.image_urls?.[0] || null;
            const sevLabel = report.severity || 'Medium';

            return (
              <article
                key={report.id}
                className="report-item-card"
                onClick={() => navigate(`/citizen/report/${report.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate(`/citizen/report/${report.id}`);
                }}
              >
                {thumbUrl && (
                  <div className="report-card-thumb">
                    <img src={thumbUrl} alt={report.title} loading="lazy" />
                    <span className={`sev-pill sev-${sevLabel.toLowerCase()}`}>
                      {sevLabel}
                    </span>
                  </div>
                )}

                <div className="report-card-body">
                  <div className="report-card-top">
                    <h3>{report.title}</h3>
                    <span className={`status-badge status-${report.status}`}>
                      {formatStatus(report.status)}
                    </span>
                  </div>

                  <p className="report-card-desc">
                    {report.description?.length > 115
                      ? `${report.description.slice(0, 115)}...`
                      : report.description}
                  </p>

                  <div className="report-card-tags">
                    <span className="tag-pill">
                      <md-icon>category</md-icon>
                      {report.category}
                    </span>
                    {report.assigned_department && (
                      <span className="tag-pill dept-tag">
                        <md-icon>account_balance</md-icon>
                        {report.assigned_department}
                      </span>
                    )}
                    {!thumbUrl && (
                      <span className={`sev-pill sev-${sevLabel.toLowerCase()}`}>
                        {sevLabel}
                      </span>
                    )}
                  </div>

                  <div className="report-card-footer">
                    <span className="meta-text">
                      {report.address
                        ? report.address
                        : new Date(report.created_at).toLocaleDateString()}
                    </span>
                    <span className="view-link">View Details →</span>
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

export default ReportList;
