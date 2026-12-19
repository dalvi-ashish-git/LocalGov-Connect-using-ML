import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import '@material/web/button/filled-button.js';
import '@material/web/button/filled-tonal-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/textfield/outlined-text-field.js';
import '@material/web/icon/icon.js';
import '@material/web/progress/circular-progress.js';
import { apiFetch, getCurrentUser } from '../api/client.js';
import './Departments.css';

const DEPARTMENT_META = [
  {
    name: 'Roads & Public Works',
    icon: 'add_road',
    category: 'Pothole and Road Damage',
    slaHours: '48 hrs',
    description: 'Road resurfacing, pothole repairs, footpaths, and drainage culverts.',
  },
  {
    name: 'Traffic & Transport',
    icon: 'traffic',
    category: 'Broken Road Sign',
    slaHours: '24 hrs',
    description: 'Damaged traffic signals, street signage, road markings, and pedestrian crossings.',
  },
  {
    name: 'Traffic & Enforcement',
    icon: 'local_parking',
    category: 'Illegal Parking',
    slaHours: '12 hrs',
    description: 'Unauthorized roadside parking, lane obstructions, and tow-away enforcement.',
  },
  {
    name: 'Urban Infrastructure',
    icon: 'foundation',
    category: 'Damaged Concrete Structure',
    slaHours: '72 hrs',
    description: 'Bridges, retaining walls, public boundary structures, and civic masonry.',
  },
  {
    name: 'Electricity & Power',
    icon: 'bolt',
    category: 'Damaged Electric Wires and Poles',
    slaHours: '6 hrs',
    description: 'Exposed overhead cables, tilted utility poles, transformers, and street lighting.',
  },
  {
    name: 'Parks & Forestry',
    icon: 'park',
    category: 'Fallen or Dangerous Tree',
    slaHours: '12 hrs',
    description: 'Fallen trees blocking roads, hazardous branches, and public park maintenance.',
  },
  {
    name: 'Sanitation & Waste Management',
    icon: 'delete_sweep',
    category: 'Solid Waste and Garbage',
    slaHours: '24 hrs',
    description: 'Garbage collection, illegal dumping clearance, and public hygiene.',
  },
  {
    name: 'Municipal Maintenance',
    icon: 'format_paint',
    category: 'Vandalism and Graffiti',
    slaHours: '48 hrs',
    description: 'Graffiti removal, public property restoration, and civic upkeep.',
  },
];

function Departments() {
  const navigate = useNavigate();
  const currentUser = getCurrentUser();

  const [officials, setOfficials] = useState([]);
  const [issues, setIssues] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDirectory = async () => {
    setLoading(true);
    setError('');
    try {
      const [officialsData, issuesData] = await Promise.all([
        apiFetch('/api/officials'),
        apiFetch('/api/issues').catch(() => []),
      ]);
      setOfficials(Array.isArray(officialsData) ? officialsData : []);
      setIssues(Array.isArray(issuesData) ? issuesData : []);
    } catch (err) {
      setError(err.message || 'Failed to load municipal departments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDirectory();
  }, []);

  const enrichedDepartments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return DEPARTMENT_META.map((dept) => {
      const deptOfficers = officials.filter((o) => o.department === dept.name);
      const deptIssues = issues.filter((i) => i.assigned_department === dept.name);

      const pending = deptIssues.filter((i) => i.status === 'pending').length;
      const inProgress = deptIssues.filter((i) => i.status === 'in-progress').length;
      const resolved = deptIssues.filter((i) => i.status === 'resolved').length;
      const total = deptIssues.length;
      const resolutionPct = total > 0 ? Math.round((resolved / total) * 100) : 0;

      return {
        ...dept,
        officers: deptOfficers,
        stats: { total, pending, inProgress, resolved, resolutionPct },
      };
    }).filter((dept) => {
      if (!q) return true;
      const officerNames = dept.officers.map((o) => o.full_name).join(' ');
      const hay = `${dept.name} ${dept.category} ${dept.description} ${officerNames}`.toLowerCase();
      return hay.includes(q);
    });
  }, [officials, issues, searchQuery]);

  return (
    <div className="departments-page">
      <header className="departments-header">
        <div>
          <span className="dept-eyebrow">Municipal Directory & Routing</span>
          <h1>Civic Departments</h1>
          <p className="dept-subtitle">
            View AI category routing rules, SLA response targets, active officers, and live case loads
          </p>
        </div>

        <md-outlined-button onClick={loadDirectory} disabled={loading}>
          <md-icon slot="icon">refresh</md-icon>
          Refresh
        </md-outlined-button>
      </header>

      {/* Search Bar */}
      <div className="dept-search-bar">
        <md-outlined-text-field
          class="dept-search-input"
          label="Search department, AI category, or officer name"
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
      </div>

      {loading ? (
        <div className="dept-loading-box">
          <md-circular-progress indeterminate></md-circular-progress>
          <p>Loading municipal directory...</p>
        </div>
      ) : error ? (
        <div className="dept-empty-box">
          <md-icon>error_outline</md-icon>
          <p>{error}</p>
        </div>
      ) : enrichedDepartments.length === 0 ? (
        <div className="dept-empty-box">
          <md-icon>search_off</md-icon>
          <h3>No matching departments found</h3>
          <p>Clear your search query to view all 8 municipal departments.</p>
        </div>
      ) : (
        <div className="departments-grid">
          {enrichedDepartments.map((dept) => {
            const isMyDept = currentUser?.department === dept.name;

            return (
              <article
                key={dept.name}
                className={`dept-card ${isMyDept ? 'my-dept-highlight' : ''}`}
              >
                <div className="dept-card-top">
                  <div className="dept-icon-circle">
                    <md-icon>{dept.icon}</md-icon>
                  </div>

                  <div className="dept-title-block">
                    <div className="dept-name-row">
                      <h3>{dept.name}</h3>
                      {isMyDept && <span className="my-dept-badge">Your Dept</span>}
                    </div>
                    <span className="dept-ai-map">
                      AI Route: <strong>{dept.category}</strong> • SLA: {dept.slaHours}
                    </span>
                  </div>
                </div>

                <p className="dept-desc">{dept.description}</p>

                {/* Live Case Metrics */}
                <div className="dept-metrics-row">
                  <div className="dept-stat-cell">
                    <strong>{dept.stats.total}</strong>
                    <span>Total</span>
                  </div>
                  <div className="dept-stat-cell">
                    <strong>{dept.stats.pending}</strong>
                    <span>Pending</span>
                  </div>
                  <div className="dept-stat-cell">
                    <strong>{dept.stats.inProgress}</strong>
                    <span>Active</span>
                  </div>
                  <div className="dept-stat-cell">
                    <strong>{dept.stats.resolutionPct}%</strong>
                    <span>Resolved</span>
                  </div>
                </div>

                {/* Assigned Officers */}
                <div className="dept-officers-box">
                  <span className="officers-label">Assigned Officials</span>
                  {dept.officers.length === 0 ? (
                    <p className="no-officers-text">No officials seeded for this unit</p>
                  ) : (
                    dept.officers.map((off) => (
                      <div key={off.id} className="officer-row">
                        <div className="officer-avatar">
                          {off.full_name?.charAt(0).toUpperCase()}
                        </div>
                        <div className="officer-meta">
                          <strong>{off.full_name}</strong>
                          <span>
                            {off.designation} • {off.email}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="dept-card-footer">
                  <md-filled-tonal-button
                    onClick={() => navigate(`/gov/issues?q=${encodeURIComponent(dept.name)}`)}
                  >
                    <md-icon slot="icon">assignment</md-icon>
                    View Department Queue ({dept.stats.total})
                  </md-filled-tonal-button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Departments;
