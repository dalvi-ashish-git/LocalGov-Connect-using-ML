import { useEffect, useState } from 'react';
import officialManager from '../services/officialManager';
import categories from '../utils/selectCategories';
import "@material/web/labs/card/filled-card.js";

function Donut({ data = {} , size = 160 }) {
  const total = Object.values(data).reduce((s, v) => s + (v || 0), 0) || 1;
  const colors = {
    pending: 'var(--md-sys-color-primary)',
    'in-progress': 'var(--md-sys-color-secondary)',
    resolved: 'var(--md-sys-color-tertiary, var(--md-sys-color-primary))'
  };

  let start = 0;
  const segments = Object.keys(data).map((k) => {
    const value = data[k] || 0;
    const portion = value / total;
    const dash = portion * 100;
    const seg = { key: k, portion, dash, color: colors[k] || 'var(--md-sys-color-on-surface-variant)', start };
    start += dash;
    return seg;
  });

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
      {segments.map((s, i) => (
        <circle
          key={s.key}
          r="30"
          cx="50"
          cy="50"
          fill="transparent"
          stroke={s.color}
          strokeWidth="12"
          strokeDasharray={`${s.dash} ${100 - s.dash}`}
          strokeDashoffset={-s.start}
        />
      ))}
      <circle cx="50" cy="50" r="18" fill="var(--md-sys-color-surface)" />
    </svg>
  );
}

function Analytics() {
  const [agg, setAgg] = useState({ total: 0, pending: 0, 'in-progress': 0, resolved: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    officialManager.fetchIssueCountsByStatus()
      .then(setAgg)
      .catch((err) => {
        console.error('Error fetching analytics:', err);
        setError(err.message || 'Failed to load analytics');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ padding: 16, textAlign: 'center' }}>
        <md-circular-progress indeterminate></md-circular-progress>
        <p>Loading analytics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 16, textAlign: 'center' }}>
        <h3>Error loading analytics</h3>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div style={{ padding: 16 }}>
      <h2>Analytics</h2>

      <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 16, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
          <Donut data={{ pending: agg.pending, 'in-progress': agg['in-progress'], resolved: agg.resolved }} />
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{agg.total}</div>
            <div style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>Total issues</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          <md-card style={{ padding: 12 }}>
            <div style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>Pending</div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>{agg.pending}</div>
          </md-card>
          <md-card style={{ padding: 12 }}>
            <div style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>In Progress</div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>{agg['in-progress']}</div>
          </md-card>
          <md-card style={{ padding: 12 }}>
            <div style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>Resolved</div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>{agg.resolved}</div>
          </md-card>

          <md-card style={{ gridColumn: '1 / -1', padding: 12 }}>
            <h3>Status breakdown</h3>
            <div style={{ display: 'flex', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ width: 12, height: 12, background: 'var(--md-sys-color-primary)', borderRadius: 6 }} />Pending</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ width: 12, height: 12, background: 'var(--md-sys-color-secondary)', borderRadius: 6 }} />In Progress</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ width: 12, height: 12, background: 'var(--md-sys-color-tertiary, var(--md-sys-color-primary))', borderRadius: 6 }} />Resolved</div>
            </div>
          </md-card>
        </div>
      </div>
      
      <div style={{ marginTop: 20 }}>
        <h3>Issues by category</h3>
        <CategoryBars />
      </div>
    </div>
  );
}

export default Analytics;

function CategoryBars() {
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    officialManager.fetchIssueCountsByCategory()
      .then(setCounts)
      .catch((err) => {
        console.error('Error fetching category counts:', err);
        setError(err.message || 'Failed to load category data');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <md-circular-progress indeterminate></md-circular-progress>;
  }

  if (error) {
    return <p>Error loading category data: {error}</p>;
  }

  const max = Math.max(...Object.values(counts), 1);

  return (
    <div style={{ display: 'grid', gap: 8, maxWidth: 760 }}>
      {categories.map((c) => {
        const v = counts[c] || 0;
        const pct = Math.round((v / max) * 100);
        return (
          <div key={c} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 180, color: 'var(--md-sys-color-on-surface-variant)' }}>{c}</div>
            <div style={{ flex: 1, background: 'var(--md-sys-color-surface-container-low)', height: 14, borderRadius: 7, overflow: 'hidden' }}>
              <div style={{ width: `${pct}%`, height: '100%', background: 'var(--md-sys-color-primary)' }} />
            </div>
            <div style={{ width: 48, textAlign: 'right', fontWeight: 700 }}>{v}</div>
          </div>
        );
      })}
    </div>
  );
}
