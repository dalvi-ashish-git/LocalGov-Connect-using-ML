import { useEffect, useState } from 'react';
import supabase from '../utils/supabaseClient';
import categories from '../utils/selectCategories';
import "@material/web/labs/card/filled-card.js";
import './GovDashboard.css';

function GovDashboard() {
  const [counts, setCounts] = useState({ total: 0, pending: 0, inProgress: 0, resolved: 0 });
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    fetchCounts();
    fetchRecent();
  }, []);

  const fetchCounts = async () => {
    try {
      const { data, error } = await supabase
        .from('civic_issues')
        .select('status', { count: 'exact' });
      if (error) throw error;
      // lightweight aggregate: count total and basic statuses from returned rows
      const rows = data || [];
      const total = rows.length;
      const pending = rows.filter(r => r.status === 'pending').length;
      const inProgress = rows.filter(r => r.status === 'in-progress').length;
      const resolved = rows.filter(r => r.status === 'resolved').length;
      setCounts({ total, pending, inProgress, resolved });
    } catch (e) {
      console.warn(e);
    }
  };

  const fetchRecent = async () => {
    try {
      const { data, error } = await supabase
        .from('civic_issues')
        .select('id,title,category,status,created_at,severity')
        .order('created_at', { ascending: false })
        .limit(8);
      if (error) throw error;
      setRecent(data || []);
    } catch (e) {
      console.warn(e);
    }
  };

  return (
    <div className="gov-dashboard-root">
      <div className="gov-dashboard-header">
        <h2>Official Dashboard</h2>
      </div>

      <section className="gov-stats-section">
        <div className="stats-grid">
          <md-card class="stat-card">
            <div className="stat-label">Total Issues</div>
            <div className="stat-value">{counts.total}</div>
          </md-card>
          <md-card class="stat-card">
            <div className="stat-label">Pending</div>
            <div className="stat-value" style={{ color: 'var(--md-sys-color-primary)' }}>{counts.pending}</div>
          </md-card>
          <md-card class="stat-card">
            <div className="stat-label">In Progress</div>
            <div className="stat-value" style={{ color: 'var(--md-sys-color-secondary)' }}>{counts.inProgress}</div>
          </md-card>
          <md-card class="stat-card">
            <div className="stat-label">Resolved</div>
            <div className="stat-value" style={{ color: 'var(--md-sys-color-tertiary, var(--md-sys-color-primary))' }}>{counts.resolved}</div>
          </md-card>
        </div>
      </section>

      <div className="gov-main-grid">
        <md-card class="recent-card">
          <h3>Recent Issues</h3>
          <md-list>
            {recent.map((r) => (
              <md-list-item key={r.id} type="button" onClick={() => window.location.assign(`/gov/issues/${r.id}`)}>
                <div slot="headline">{r.title}</div>
                <div slot="overline">{r.category} • {new Date(r.created_at).toLocaleDateString()}</div>
                <div slot="supporting-text">Severity: {r.severity || '—'}</div>
                <md-icon slot="end">chevron_right</md-icon>
              </md-list-item>
            ))}
          </md-list>
        </md-card>

        <md-card class="sidebar-card">
          <h3>Quick Filters</h3>
          <div className="filters">
            <md-chip-set className="chip-set">
              {categories.map((c) => (
                <md-filter-chip
                  key={c}
                  label={c}
                  onClick={() => window.location.assign(`/gov/issues?category=${encodeURIComponent(c)}`)}
                />
              ))}
            </md-chip-set>
          </div>

          <h4 className="mt">Recent by category</h4>
          <div className="recent-by-cat">
            {categories.map((c) => {
              const count = recent.filter(r => r.category === c).length;
              return (
                <div key={c} className="cat-row">
                  <div className="cat-name">{c}</div>
                  <div className="cat-bar">
                    <div className="cat-fill" style={{ width: `${Math.min(100, count * 12)}%` }} />
                  </div>
                  <div className="cat-count">{count}</div>
                </div>
              );
            })}
          </div>
        </md-card>
      </div>
    </div>
  );
}

export default GovDashboard;
