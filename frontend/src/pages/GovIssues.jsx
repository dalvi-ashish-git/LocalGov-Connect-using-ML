import { useEffect, useState } from 'react';
import supabase from '../utils/supabaseClient';
import { useSearchParams, useNavigate } from 'react-router-dom';
import categories from '../utils/selectCategories';

function GovIssues() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const c = searchParams.get('category') || '';
    if (c) setCategoryFilter(c);
    fetchIssues();
  }, [searchParams]);

  const fetchIssues = async () => {
    setLoading(true);
    try {
      let query = supabase.from('civic_issues').select('*').order('created_at', { ascending: false });
      if (statusFilter) query = query.eq('status', statusFilter);
      if (categoryFilter) query = query.eq('category', categoryFilter);
      const { data, error } = await query;
      if (error) throw error;
      setIssues(data || []);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  };

  const assignToMe = async (issue) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert('Sign in as an official to assign');
        return;
      }
      const { error } = await supabase.from('civic_issues').update({ gov_official_id: user.id }).eq('id', issue.id);
      if (error) throw error;
      fetchIssues();
    } catch (e) { alert('Failed to assign: ' + (e?.message || e)); }
  };

  const changeStatus = async (issue, status) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from('civic_issues').update({ status, last_status_changed_at: new Date().toISOString(), last_status_changed_by: user?.id || null }).eq('id', issue.id);
      if (error) throw error;
      fetchIssues();
    } catch (e) { alert('Failed to update status: ' + (e?.message || e)); }
  };

  return (
    <div style={{ padding: 16 }}>
      <h2>Issues</h2>

      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <md-select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); }}>
          <md-option value="">All statuses</md-option>
          <md-option value="pending">Pending</md-option>
          <md-option value="in-progress">In Progress</md-option>
          <md-option value="resolved">Resolved</md-option>
        </md-select>

        <md-select value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); }}>
          <md-option value="">All categories</md-option>
          {categories.map((c) => <md-option key={c} value={c}>{c}</md-option>)}
        </md-select>

        <md-filled-button onClick={fetchIssues}>Apply</md-filled-button>
      </div>

      {loading ? (
        <md-circular-progress indeterminate></md-circular-progress>
      ) : (
        <md-list>
          {issues.map((i) => (
            <md-list-item key={i.id} type="button" onClick={() => navigate(`/gov/issues/${i.id}`)}>
              <div slot="overline">{i.category} • {new Date(i.created_at).toLocaleDateString()}</div>
              <div slot="headline">
                <md-icon style={{ marginRight: 8 }}>{i.severity === 'high' ? 'error' : i.severity === 'medium' ? 'warning' : 'info'}</md-icon>
                {i.title}
              </div>
              <div slot="supporting-text">{i.description?.slice(0, 120)}{i.description?.length > 120 ? '…' : ''}</div>
              <div slot="trailing-supporting-text">
                <md-chip>{i.status}</md-chip>
              </div>
              <md-icon slot="end">chevron_right</md-icon>
              <div style={{ display: 'flex', gap: 6, marginLeft: 8 }}>
                <md-icon-button title="Assign to me" onClick={(e) => { e.stopPropagation(); assignToMe(i); }}>
                  <md-icon>person_add</md-icon>
                </md-icon-button>
                <md-icon-button title="Start" onClick={(e) => { e.stopPropagation(); changeStatus(i, 'in-progress'); }}>
                  <md-icon>play_arrow</md-icon>
                </md-icon-button>
              </div>
            </md-list-item>
          ))}
        </md-list>
      )}
    </div>
  );
}

export default GovIssues;
