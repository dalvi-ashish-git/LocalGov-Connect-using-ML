import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import '@material/web/button/filled-button.js';
import '@material/web/button/filled-tonal-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/button/text-button.js';
import '@material/web/textfield/outlined-text-field.js';
import '@material/web/select/outlined-select.js';
import '@material/web/select/select-option.js';
import '@material/web/icon/icon.js';
import '@material/web/progress/circular-progress.js';
import LocationMap from '../components/LocationMap';
import { apiFetch, getCurrentUser } from '../api/client.js';
import './GovIssueDetails.css';

const DEPARTMENTS = [
  'Roads & Public Works',
  'Traffic & Transport',
  'Traffic & Enforcement',
  'Urban Infrastructure',
  'Electricity & Power',
  'Parks & Forestry',
  'Sanitation & Waste Management',
  'Municipal Maintenance',
  'General Municipal Administration',
];

function GovIssueDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentUser = getCurrentUser();

  const [issue, setIssue] = useState(null);
  const [officials, setOfficials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Action form states
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('pending');
  const [selectedOfficialId, setSelectedOfficialId] = useState('unassigned');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [savingAction, setSavingAction] = useState(false);
  const [actionBanner, setActionBanner] = useState({ type: '', text: '' });

  // Official reply thread
  const [replyText, setReplyText] = useState('');
  const [postingReply, setPostingReply] = useState(false);

  const loadDetails = async () => {
    setLoading(true);
    setError('');
    try {
      const [issueData, officialsData] = await Promise.all([
        apiFetch(`/api/issues/${id}`),
        apiFetch('/api/officials').catch(() => []),
      ]);

      setIssue(issueData);
      setSelectedDepartment(
        issueData.assigned_department || 'General Municipal Administration'
      );
      setSelectedStatus(issueData.status || 'pending');
      setSelectedOfficialId(issueData.gov_official_id || 'unassigned');
      setResolutionNotes(issueData.resolution_notes || '');
      setOfficials(Array.isArray(officialsData) ? officialsData : []);
    } catch (err) {
      setError(err.message || 'Failed to load issue details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [id]);

  // Filter officers to match the currently selected department
  const departmentOfficials = useMemo(() => {
    const matching = officials.filter((o) => o.department === selectedDepartment);
    return matching.length > 0 ? matching : officials;
  }, [officials, selectedDepartment]);

  const handleDepartmentChange = (newDept) => {
    setSelectedDepartment(newDept);
    // Clear assigned officer if they don't belong to the newly chosen department
    const currentAssigned = officials.find((o) => o.id === selectedOfficialId);
    if (currentAssigned && currentAssigned.department !== newDept) {
      setSelectedOfficialId('unassigned');
    }
  };

  const handleSaveOfficialAction = async (e) => {
    e.preventDefault();
    setSavingAction(true);
    setActionBanner({ type: '', text: '' });

    const finalOfficialId =
      selectedOfficialId && selectedOfficialId !== 'unassigned'
        ? selectedOfficialId
        : null;

    try {
      const updated = await apiFetch(`/api/issues/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          assigned_department: selectedDepartment,
          status: selectedStatus,
          gov_official_id: finalOfficialId,
          resolution_notes: resolutionNotes.trim() || null,
        }),
      });

      const assignedObj = officials.find((o) => o.id === updated.gov_official_id) || null;
      setIssue((prev) => ({
        ...prev,
        ...updated,
        official: assignedObj
          ? { full_name: assignedObj.full_name, designation: assignedObj.designation }
          : null,
      }));
      setActionBanner({ type: 'success', text: 'Case routing, status & assignment saved!' });
    } catch (err) {
      setActionBanner({
        type: 'error',
        text: err.message || 'Failed to update case details.',
      });
    } finally {
      setSavingAction(false);
    }
  };

  const handleClaimSelf = () => {
    if (!currentUser?.id) return;
    if (selectedDepartment !== currentUser.department) return;
    setSelectedOfficialId(currentUser.id);
    if (selectedStatus === 'pending') {
      setSelectedStatus('in-progress');
    }
  };

  const handlePostReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setPostingReply(true);

    try {
      const createdComment = await apiFetch(`/api/issues/${id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content: replyText.trim() }),
      });

      setIssue((prev) => ({
        ...prev,
        comments: [...(prev?.comments || []), createdComment],
      }));
      setReplyText('');
    } catch (err) {
      alert(err.message || 'Failed to post official response.');
    } finally {
      setPostingReply(false);
    }
  };

  if (loading) {
    return (
      <div className="gov-detail-loading">
        <md-circular-progress indeterminate></md-circular-progress>
        <p>Loading case file...</p>
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="gov-detail-error">
        <h2>Case Not Found</h2>
        {error && <p>{error}</p>}
        <md-text-button onClick={() => navigate('/gov/issues')}>
          <md-icon slot="icon">arrow_back</md-icon> Back to Queue
        </md-text-button>
      </div>
    );
  }

  const hasCoords =
    typeof issue.latitude === 'number' &&
    typeof issue.longitude === 'number' &&
    (issue.latitude !== 0 || issue.longitude !== 0);

  const upvotes = (issue.votes || []).filter((v) => v.vote_type === 'upvote').length;
  const downvotes = (issue.votes || []).filter((v) => v.vote_type === 'downvote').length;
  const comments = issue.comments || [];
  const isSameDepartment =
    Boolean(currentUser?.department) && selectedDepartment === currentUser.department;

  return (
    <div className="gov-detail-page">
      <div className="gov-detail-nav">
        <md-text-button onClick={() => navigate('/gov/issues')}>
          <md-icon slot="icon">arrow_back</md-icon> Back to Issue Queue
        </md-text-button>
      </div>

      <div className="gov-detail-layout">
        {/* Left Column: Evidence, AI Diagnostics & Citizen Thread */}
        <div className="gov-detail-main">
          <section className="gov-case-card">
            <div className="gov-case-header">
              <div className="gov-case-badges">
                <span className={`sev-pill sev-${(issue.severity || 'medium').toLowerCase()}`}>
                  {issue.severity || 'Medium'} Severity
                </span>
                <span className={`status-chip status-${issue.status}`}>
                  {issue.status?.replace('-', ' ')}
                </span>
                {issue.needs_manual_review && (
                  <span className="review-badge">
                    <md-icon>visibility</md-icon> Manual Review Flagged
                  </span>
                )}
              </div>

              <h1>{issue.title}</h1>

              <p className="gov-case-subline">
                Submitted {new Date(issue.created_at).toLocaleString()} • Citizen:{' '}
                <strong>{issue.citizen?.full_name || 'Anonymous'}</strong> • Support:{' '}
                <strong>
                  +{upvotes} / -{downvotes}
                </strong>
              </p>
            </div>

            {/* AI Model Triage Diagnostics */}
            <div className="ai-diagnostics-panel">
              <div className="ai-diag-head">
                <md-icon>psychology</md-icon>
                <span>Tri-Modal AI Triage Diagnostics</span>
              </div>

              <div className="ai-diag-grid">
                <div className="diag-cell">
                  <label>Routed Department</label>
                  <strong>{issue.assigned_department || 'Municipal Administration'}</strong>
                </div>

                <div className="diag-cell">
                  <label>AI Category & Confidence</label>
                  <strong>
                    {issue.predicted_category || issue.category}
                    {issue.category_confidence != null &&
                      ` (${Math.round(issue.category_confidence * 100)}%)`}
                  </strong>
                </div>

                <div className="diag-cell">
                  <label>Severity Score</label>
                  <strong>
                    Level {issue.severity_score || 2} / 4
                    {issue.severity_confidence != null &&
                      ` (${Math.round(issue.severity_confidence * 100)}% conf)`}
                  </strong>
                </div>

                <div className="diag-cell">
                  <label>Inference Modality</label>
                  <strong>{issue.mode_used || 'text_only'}</strong>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="gov-case-section">
              <h3>Citizen Description</h3>
              <p className="gov-case-desc-text">{issue.description}</p>
            </div>

            {/* Uploaded Evidence Photos */}
            {issue.image_urls?.length > 0 && (
              <div className="gov-case-section">
                <h3>Attached Photo Evidence ({issue.image_urls.length})</h3>
                <div className="gov-evidence-grid">
                  {issue.image_urls.map((url, idx) => (
                    <a key={idx} href={url} target="_blank" rel="noreferrer">
                      <img src={url} alt={`Evidence ${idx + 1}`} />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Location & Map */}
            {(issue.address || hasCoords) && (
              <div className="gov-case-section">
                <h3>Location Details</h3>
                {issue.address && <p className="gov-address-line">📍 {issue.address}</p>}
                {hasCoords && (
                  <LocationMap
                    lat={issue.latitude}
                    lng={issue.longitude}
                    label={issue.address || issue.title}
                  />
                )}
              </div>
            )}
          </section>

          {/* Official-to-Citizen Communication Thread */}
          <section className="gov-case-card">
            <h3>Official & Citizen Communication ({comments.length})</h3>

            <div className="gov-thread-list">
              {comments.length === 0 ? (
                <p className="gov-thread-empty">
                  No messages yet. Post an official update below to notify the citizen.
                </p>
              ) : (
                comments.map((c) => {
                  const isGovMsg = Boolean(c.official);
                  return (
                    <div
                      key={c.id}
                      className={`gov-thread-item ${isGovMsg ? 'gov-msg' : 'citizen-msg'}`}
                    >
                      <div className="gov-thread-top">
                        <div>
                          <strong>
                            {isGovMsg
                              ? c.official.full_name
                              : c.citizen?.full_name || 'Citizen'}
                          </strong>
                          {isGovMsg && (
                            <span className="gov-author-badge">
                              {c.official.designation || 'Official'}
                            </span>
                          )}
                        </div>
                        <span>{new Date(c.created_at).toLocaleString()}</span>
                      </div>
                      <p>{c.content}</p>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handlePostReply} className="gov-reply-form">
              <md-outlined-text-field
                label="Post official update or ask citizen for clarification"
                value={replyText}
                onInput={(e) => setReplyText(e.target.value)}
                disabled={postingReply}
                style={{ flex: 1 }}
              ></md-outlined-text-field>
              <md-filled-button
                type="submit"
                disabled={postingReply || !replyText.trim()}
              >
                <md-icon slot="icon">send</md-icon>
                Send Reply
              </md-filled-button>
            </form>
          </section>
        </div>

        {/* Right Column: Official Action & Resolution Controls */}
        <aside className="gov-detail-sidebar">
          <section className="gov-action-panel">
            <h2>Case Management</h2>
            <p className="action-panel-sub">
              Verify department routing, assign an officer, and update case status
            </p>

            <form onSubmit={handleSaveOfficialAction} className="gov-action-form">
              {/* Pre-filled Routed Department (with Reassign option) */}
              <md-outlined-select
                label="Routed Department"
                value={selectedDepartment}
                onChange={(e) => handleDepartmentChange(e.target.value)}
              >
                {DEPARTMENTS.map((dept) => (
                  <md-select-option key={dept} value={dept}>
                    <div slot="headline">{dept}</div>
                  </md-select-option>
                ))}
              </md-outlined-select>

              {/* Department-Scoped Assigned Officer */}
              <div className="assign-control-block">
                <md-outlined-select
                  label="Assigned Officer"
                  value={selectedOfficialId}
                  onChange={(e) => setSelectedOfficialId(e.target.value)}
                >
                  <md-select-option value="unassigned">
                    <div slot="headline">Unassigned</div>
                  </md-select-option>
                  {departmentOfficials.map((off) => (
                    <md-select-option key={off.id} value={off.id}>
                      <div slot="headline">
                        {off.full_name} ({off.department})
                      </div>
                    </md-select-option>
                  ))}
                </md-outlined-select>

                {isSameDepartment ? (
                  selectedOfficialId !== currentUser.id && (
                    <md-text-button type="button" onClick={handleClaimSelf}>
                      <md-icon slot="icon">person_add</md-icon>
                      Assign to Me
                    </md-text-button>
                  )
                ) : (
                  <span className="dept-lock-note">
                    Switch department to "{currentUser?.department}" to self-assign
                  </span>
                )}
              </div>

              <md-outlined-select
                label="Case Status"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
              >
                <md-select-option value="pending">
                  <div slot="headline">Pending</div>
                </md-select-option>
                <md-select-option value="in-progress">
                  <div slot="headline">In Progress</div>
                </md-select-option>
                <md-select-option value="resolved">
                  <div slot="headline">Resolved</div>
                </md-select-option>
                <md-select-option value="rejected">
                  <div slot="headline">Rejected / Duplicate</div>
                </md-select-option>
              </md-outlined-select>
              
              <md-outlined-text-field
                rows="4"
                type="textarea"
                label="Official Resolution / Action Notes"
                placeholder="Describe field inspection findings, work order ID, or resolution summary..."
                value={resolutionNotes}
                onInput={(e) => setResolutionNotes(e.target.value)}
              ></md-outlined-text-field>

              {actionBanner.text && (
                <div className={`action-banner banner-${actionBanner.type}`}>
                  <md-icon>
                    {actionBanner.type === 'success' ? 'check_circle' : 'error'}
                  </md-icon>
                  <span>{actionBanner.text}</span>
                </div>
              )}

              <md-filled-button type="submit" disabled={savingAction}>
                <md-icon slot="icon">save</md-icon>
                {savingAction ? 'Updating Case...' : 'Save Case Update'}
              </md-filled-button>
            </form>

            {issue.last_status_changed_at && (
              <p className="last-updated-note">
                Last status change:{' '}
                {new Date(issue.last_status_changed_at).toLocaleString()}
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

export default GovIssueDetails;
