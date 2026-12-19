import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '@material/web/button/filled-button.js';
import '@material/web/button/filled-tonal-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/textfield/outlined-text-field.js';
import '@material/web/icon/icon.js';
import '@material/web/progress/circular-progress.js';
import { apiFetch } from '../api/client.js';
import './Services.css';

const CIVIC_SERVICES_CATALOG = [
  {
    title: 'Tri-Modal AI Triage Engine',
    icon: 'psychology',
    status: 'Automated',
    department: 'All 8 Departments',
    description:
      'Combines uploaded images, citizen text descriptions, and GPS context to classify issues and score severity (Levels 1–4).',
  },
  {
    title: 'Emergency Hazard Escalation',
    icon: 'emergency',
    status: 'Priority SLA',
    department: 'Electricity & Power / Forestry',
    description:
      'Live exposed electrical cables, fallen trees blocking arterial roads, and Level 4 hazards trigger immediate priority flags.',
  },
  {
    title: 'Manual Confidence Audit Queue',
    icon: 'visibility',
    status: 'Quality Control',
    department: 'Municipal Administration',
    description:
      'Any submission with model confidence below 65% is flagged for human officer review before field dispatch.',
  },
  {
    title: 'Citizen Resolution Notifications',
    icon: 'mark_email_read',
    status: 'Active',
    department: 'Public Portal',
    description:
      'Automatically publishes official status changes, officer assignments, and resolution notes to the citizen timeline.',
  },
];

const KEYWORD_ROUTING_PREVIEW = [
  { keywords: ['pothole', 'road', 'asphalt', 'crater', 'footpath'], category: 'Pothole and Road Damage', dept: 'Roads & Public Works', severity: 'High' },
  { keywords: ['wire', 'pole', 'electric', 'spark', 'streetlight', 'transformer'], category: 'Damaged Electric Wires and Poles', dept: 'Electricity & Power', severity: 'Critical' },
  { keywords: ['garbage', 'trash', 'waste', 'dump', 'litter', 'smell'], category: 'Solid Waste and Garbage', dept: 'Sanitation & Waste Management', severity: 'Medium' },
  { keywords: ['tree', 'branch', 'fallen', 'root', 'park'], category: 'Fallen or Dangerous Tree', dept: 'Parks & Forestry', severity: 'High' },
  { keywords: ['sign', 'signal', 'board', 'crossing'], category: 'Broken Road Sign', dept: 'Traffic & Transport', severity: 'Medium' },
  { keywords: ['parking', 'parked', 'blocking', 'vehicle'], category: 'Illegal Parking', dept: 'Traffic & Enforcement', severity: 'Low' },
  { keywords: ['wall', 'bridge', 'concrete', 'crack', 'slab'], category: 'Damaged Concrete Structure', dept: 'Urban Infrastructure', severity: 'High' },
  { keywords: ['graffiti', 'vandalism', 'paint', 'defaced'], category: 'Vandalism and Graffiti', dept: 'Municipal Maintenance', severity: 'Low' },
];

function Services() {
  const navigate = useNavigate();

  const [healthState, setHealthState] = useState({
    backend: 'checking',
    database: 'checking',
    issueCount: 0,
    manualReviewCount: 0,
  });

  const [sampleText, setSampleText] = useState('');
  const [sandboxResult, setSandboxResult] = useState(null);

  const checkSystemServices = async () => {
    setHealthState((prev) => ({ ...prev, backend: 'checking', database: 'checking' }));
    try {
      const [healthRes, issuesRes] = await Promise.all([
        apiFetch('/health'),
        apiFetch('/api/issues'),
      ]);

      const list = Array.isArray(issuesRes) ? issuesRes : [];
      setHealthState({
        backend: healthRes?.status === 'ok' ? 'online' : 'degraded',
        database: Array.isArray(issuesRes) ? 'online' : 'degraded',
        issueCount: list.length,
        manualReviewCount: list.filter((i) => i.needs_manual_review).length,
      });
    } catch {
      setHealthState((prev) => ({
        ...prev,
        backend: 'offline',
        database: 'offline',
      }));
    }
  };

  useEffect(() => {
    checkSystemServices();
  }, []);

  const handleRunSandbox = (e) => {
    e.preventDefault();
    const text = sampleText.trim().toLowerCase();
    if (!text) return;

    const matched = KEYWORD_ROUTING_PREVIEW.find((rule) =>
      rule.keywords.some((kw) => text.includes(kw))
    );

    if (matched) {
      setSandboxResult({
        category: matched.category,
        department: matched.dept,
        severity: matched.severity,
        confidence: '92% (Simulated Preview)',
      });
    } else {
      setSandboxResult({
        category: 'Other / General Civic Issue',
        department: 'General Municipal Administration',
        severity: 'Medium',
        confidence: '61% — Flagged for Manual Review',
      });
    }
  };

  return (
    <div className="services-page">
      <header className="services-header">
        <div>
          <span className="services-eyebrow">Municipal Operations & AI Pipelines</span>
          <h1>Civic Services & Triage Engine</h1>
          <p className="services-subtitle">
            Monitor live system health, inspect automated routing workflows, and test complaint triage
          </p>
        </div>

        <md-outlined-button onClick={checkSystemServices}>
          <md-icon slot="icon">refresh</md-icon>
          Check Health
        </md-outlined-button>
      </header>

      {/* Live Infrastructure Status Bar */}
      <section className="infra-status-grid" aria-label="System service health">
        <div className="infra-card">
          <div className="infra-icon">
            <md-icon>dns</md-icon>
          </div>
          <div className="infra-meta">
            <span className="infra-label">Express API Server</span>
            <span className={`health-pill health-${healthState.backend}`}>
              {healthState.backend === 'checking'
                ? 'Checking...'
                : healthState.backend === 'online'
                ? 'Operational'
                : 'Offline'}
            </span>
          </div>
        </div>

        <div className="infra-card">
          <div className="infra-icon">
            <md-icon>storage</md-icon>
          </div>
          <div className="infra-meta">
            <span className="infra-label">Neon PostgreSQL DB</span>
            <span className={`health-pill health-${healthState.database}`}>
              {healthState.database === 'checking'
                ? 'Checking...'
                : healthState.database === 'online'
                ? 'Connected'
                : 'Disconnected'}
            </span>
          </div>
        </div>

        <div className="infra-card">
          <div className="infra-icon">
            <md-icon>inventory_2</md-icon>
          </div>
          <div className="infra-meta">
            <span className="infra-label">Total Indexed Cases</span>
            <strong>{healthState.issueCount} Reports</strong>
          </div>
        </div>

        <div className="infra-card">
          <div className="infra-icon">
            <md-icon>visibility</md-icon>
          </div>
          <div className="infra-meta">
            <span className="infra-label">Manual Review Queue</span>
            <strong>{healthState.manualReviewCount} Flagged</strong>
          </div>
        </div>
      </section>

      {/* Interactive AI Routing Simulator */}
      <section className="sandbox-panel">
        <div className="sandbox-head">
          <md-icon>science</md-icon>
          <div>
            <h2>AI Routing & Triage Simulator</h2>
            <p>
              Enter a sample citizen complaint to preview which department and severity tier it maps to
            </p>
          </div>
        </div>

        <form onSubmit={handleRunSandbox} className="sandbox-form">
          <md-outlined-text-field
            class="sandbox-input"
            label="Sample complaint description (e.g., Live sparking electric wire hanging near school gate)"
            value={sampleText}
            onInput={(e) => setSampleText(e.target.value)}
          >
            <md-icon slot="leading-icon">edit_note</md-icon>
          </md-outlined-text-field>

          <md-filled-button type="submit" disabled={!sampleText.trim()}>
            <md-icon slot="icon">play_arrow</md-icon>
            Simulate Triage
          </md-filled-button>
        </form>

        {sandboxResult && (
          <div className="sandbox-output-grid">
            <div className="sandbox-cell">
              <label>Matched Category</label>
              <strong>{sandboxResult.category}</strong>
            </div>
            <div className="sandbox-cell">
              <label>Target Department</label>
              <strong>{sandboxResult.department}</strong>
            </div>
            <div className="sandbox-cell">
              <label>Estimated Severity</label>
              <strong>{sandboxResult.severity}</strong>
            </div>
            <div className="sandbox-cell">
              <label>Routing Confidence</label>
              <strong>{sandboxResult.confidence}</strong>
            </div>
          </div>
        )}
      </section>

      {/* Municipal Services Catalog */}
      <section className="catalog-section">
        <h2>Active Municipal Workflows</h2>
        <div className="services-catalog-grid">
          {CIVIC_SERVICES_CATALOG.map((svc) => (
            <article key={svc.title} className="service-module-card">
              <div className="service-module-top">
                <div className="service-module-icon">
                  <md-icon>{svc.icon}</md-icon>
                </div>
                <span className="service-status-tag">{svc.status}</span>
              </div>
              <h3>{svc.title}</h3>
              <span className="service-dept-sub">{svc.department}</span>
              <p>{svc.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Quick Navigation Footer */}
      <div className="services-cta-bar">
        <md-filled-tonal-button onClick={() => navigate('/gov/issues')}>
          <md-icon slot="icon">assignment</md-icon>
          Open Issue Queue
        </md-filled-tonal-button>
        <md-outlined-button onClick={() => navigate('/gov/analytics')}>
          <md-icon slot="icon">insights</md-icon>
          View Analytics
        </md-outlined-button>
      </div>
    </div>
  );
}

export default Services;
