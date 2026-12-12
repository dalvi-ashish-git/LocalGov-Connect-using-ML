import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import supabase from '../utils/supabaseClient';

function GovIssueDetails() {
  const { id } = useParams();
  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const confirmDialog = useRef(null);
  const [pendingAction, setPendingAction] = useState(null);

  useEffect(() => { fetchIssue(); }, [id]);

  const fetchIssue = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('civic_issues').select(`*, citizen:citizens!civic_issues_citizen_id_fkey(full_name,profile_photo_url), official:gov_officials!civic_issues_gov_official_id_fkey(full_name,designation)`).eq('id', id).single();
      if (error) throw error;
      setIssue(data);
    } catch (e) { console.warn(e); }
    setLoading(false);
  };

  const updateResolution = async (updates) => {
    try {
      const { error } = await supabase.from('civic_issues').update(updates).eq('id', id);
      if (error) throw error;
      fetchIssue();
    } catch (e) { alert('Failed to save: ' + (e?.message || e)); }
  };

  const openConfirm = (action) => {
    setPendingAction(action);
    const d = confirmDialog.current;
    if (d && d.show) d.show();
  };

  const onConfirm = () => {
    if (!pendingAction) return;
    if (pendingAction === 'in-progress') updateResolution({ status: 'in-progress', last_status_changed_at: new Date().toISOString() });
    if (pendingAction === 'resolved') updateResolution({ status: 'resolved', resolved_at: new Date().toISOString() });
    const d = confirmDialog.current;
    if (d && d.close) d.close();
    setPendingAction(null);
  };

  if (loading) return <div style={{ padding: 16 }}><md-circular-progress indeterminate></md-circular-progress></div>;
  if (!issue) return <div style={{ padding: 16 }}><h3>Issue not found</h3><md-filled-button onClick={() => navigate(-1)}>Back</md-filled-button></div>;

  return (
    <div style={{ padding: 16 }}>
      <md-dialog ref={confirmDialog}>
        <h3 slot="heading">Confirm action</h3>
        <div slot="content">Are you sure you want to {pendingAction === 'resolved' ? 'mark this issue as resolved' : 'start work on this issue'}?</div>
        <div slot="actions" style={{ display: 'flex', gap: 8 }}>
          <md-text-button onClick={() => { confirmDialog.current.close(); setPendingAction(null); }}>Cancel</md-text-button>
          <md-filled-button onClick={onConfirm}>Confirm</md-filled-button>
        </div>
      </md-dialog>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>{issue.title}</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <md-outlined-button onClick={() => openConfirm('in-progress')}>Mark In Progress</md-outlined-button>
          <md-filled-button onClick={() => openConfirm('resolved')}>Resolve</md-filled-button>
        </div>
      </div>

      <div style={{ marginTop: 8 }}>
        <strong>Category:</strong> {issue.category} • <strong>Severity:</strong> {issue.severity || '—'}
      </div>

      <section style={{ marginTop: 12, background: 'var(--md-sys-color-surface-container-low)', padding: 12, borderRadius: 8 }}>
        <h3>Description</h3>
        <p>{issue.description}</p>
      </section>

      <section style={{ marginTop: 12 }}>
        <h3>Resolution Notes</h3>
        <md-outlined-text-field id="resolution" label="Add notes" textarea rows="4"></md-outlined-text-field>
        <div style={{ marginTop: 8 }}>
          <md-filled-button onClick={() => {
            const el = document.getElementById('resolution');
            const val = el?.value || '';
            updateResolution({ resolution_notes: val });
          }}>Save Notes</md-filled-button>
        </div>
      </section>
    </div>
  );
}

export default GovIssueDetails;
