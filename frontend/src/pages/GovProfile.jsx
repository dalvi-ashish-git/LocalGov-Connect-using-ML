import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import '@material/web/button/filled-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/textfield/outlined-text-field.js';
import '@material/web/icon/icon.js';
import '@material/web/progress/circular-progress.js';
import {
  apiFetch,
  getCurrentUser,
  clearAuthSession,
} from '../api/client.js';
import './GovProfile.css';

function GovProfile() {
  const navigate = useNavigate();
  const cachedUser = getCurrentUser();

  const [official, setOfficial] = useState(cachedUser || {});
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusBanner, setStatusBanner] = useState({ type: '', text: '' });

  // Password change state
  const [showPasswordBox, setShowPasswordBox] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPwd, setUpdatingPwd] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadOfficialData = async () => {
      try {
        const [allOfficials, allIssues] = await Promise.all([
          apiFetch('/api/officials').catch(() => []),
          apiFetch('/api/issues').catch(() => []),
        ]);

        if (!isMounted) return;

        if (Array.isArray(allOfficials) && cachedUser?.id) {
          const fresh = allOfficials.find((o) => o.id === cachedUser.id);
          if (fresh) setOfficial((prev) => ({ ...prev, ...fresh }));
        }

        setIssues(Array.isArray(allIssues) ? allIssues : []);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadOfficialData();
    return () => {
      isMounted = false;
    };
  }, []);

  const workloadStats = useMemo(() => {
    const assigned = issues.filter((i) => i.gov_official_id === official?.id);
    const deptTotal = issues.filter(
      (i) => i.assigned_department === official?.department
    ).length;

    return {
      assignedTotal: assigned.length,
      active: assigned.filter((i) => i.status === 'in-progress').length,
      resolved: assigned.filter((i) => i.status === 'resolved').length,
      deptTotal,
    };
  }, [issues, official?.id, official?.department]);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setStatusBanner({
        type: 'error',
        text: 'New password must be at least 6 characters.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatusBanner({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    setUpdatingPwd(true);
    setStatusBanner({ type: '', text: '' });

    try {
      await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: official.email,
          new_password: newPassword,
          user_type: 'gov',
        }),
      });
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordBox(false);
      setStatusBanner({ type: 'success', text: 'Official password updated!' });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: err.message || 'Failed to update password.',
      });
    } finally {
      setUpdatingPwd(false);
    }
  };

  const handleSignOut = () => {
    clearAuthSession();
    navigate('/gov/login', { replace: true });
  };

  const displayName = official?.full_name || 'Department Official';

  if (loading) {
    return (
      <div className="gov-profile-loading">
        <md-circular-progress indeterminate></md-circular-progress>
        <p>Loading official credentials...</p>
      </div>
    );
  }

  return (
    <div className="gov-profile-page">
      {/* Official Hero Banner */}
      <section className="gov-profile-hero">
        <div className="gov-avatar-circle">
          <span>{displayName.charAt(0).toUpperCase()}</span>
        </div>

        <div className="gov-hero-details">
          <span className="gov-verified-pill">Municipal Department Official</span>
          <h1>{displayName}</h1>
          <p className="gov-designation-line">
            {official?.designation || 'Officer'} •{' '}
            <strong>{official?.department || 'Municipal Administration'}</strong>
          </p>

          <div className="gov-profile-stats">
            <div className="gp-stat">
              <strong>{workloadStats.assignedTotal}</strong>
              <span>Assigned to Me</span>
            </div>
            <div className="gp-stat">
              <strong>{workloadStats.active}</strong>
              <span>In Progress</span>
            </div>
            <div className="gp-stat">
              <strong>{workloadStats.resolved}</strong>
              <span>Cases Resolved</span>
            </div>
            <div className="gp-stat">
              <strong>{workloadStats.deptTotal}</strong>
              <span>Dept Queue Total</span>
            </div>
          </div>
        </div>
      </section>

      {statusBanner.text && (
        <div className={`gp-banner banner-${statusBanner.type}`}>
          <md-icon>
            {statusBanner.type === 'success' ? 'check_circle' : 'error'}
          </md-icon>
          <span>{statusBanner.text}</span>
        </div>
      )}

      {/* Official Credentials Card */}
      <section className="gp-card">
        <h2>Official Credentials & Assignment</h2>
        <p className="gp-sub">
          Department and designation records are managed by the municipal administrator
        </p>

        <div className="gp-fields-grid">
          <md-outlined-text-field
            label="Full Name"
            value={displayName}
            disabled
          >
            <md-icon slot="leading-icon">badge</md-icon>
          </md-outlined-text-field>

          <md-outlined-text-field
            label="Designation"
            value={official?.designation || 'Municipal Officer'}
            disabled
          >
            <md-icon slot="leading-icon">work</md-icon>
          </md-outlined-text-field>

          <md-outlined-text-field
            label="Assigned Department"
            value={official?.department || 'General Administration'}
            disabled
          >
            <md-icon slot="leading-icon">account_balance</md-icon>
          </md-outlined-text-field>

          <md-outlined-text-field
            label="Official Email"
            value={official?.email || ''}
            disabled
          >
            <md-icon slot="leading-icon">mail</md-icon>
          </md-outlined-text-field>

          <md-outlined-text-field
            label="Official Phone"
            value={official?.phone || 'Not listed'}
            disabled
          >
            <md-icon slot="leading-icon">call</md-icon>
          </md-outlined-text-field>

          <md-outlined-text-field
            label="Account Status"
            value="Active & Verified"
            disabled
          >
            <md-icon slot="leading-icon">verified_user</md-icon>
          </md-outlined-text-field>
        </div>
      </section>

      {/* Security & Session Card */}
      <section className="gp-card">
        <div className="gp-security-row">
          <div>
            <h2>Portal Security & Session</h2>
            <p className="gp-sub">
              Update your official portal password or end your active session
            </p>
          </div>

          <div className="gp-btn-row">
            <md-outlined-button
              type="button"
              onClick={() => setShowPasswordBox((prev) => !prev)}
            >
              <md-icon slot="icon">lock_reset</md-icon>
              {showPasswordBox ? 'Cancel' : 'Change Password'}
            </md-outlined-button>

            <md-outlined-button
              type="button"
              class="gp-logout-btn"
              onClick={handleSignOut}
            >
              <md-icon slot="icon">logout</md-icon>
              Sign Out
            </md-outlined-button>
          </div>
        </div>

        {showPasswordBox && (
          <form onSubmit={handlePasswordChange} className="gp-pwd-form">
            <md-outlined-text-field
              label="New Password"
              type="password"
              value={newPassword}
              onInput={(e) => setNewPassword(e.target.value)}
              required
            >
              <md-icon slot="leading-icon">lock</md-icon>
            </md-outlined-text-field>

            <md-outlined-text-field
              label="Confirm New Password"
              type="password"
              value={confirmPassword}
              onInput={(e) => setConfirmPassword(e.target.value)}
              required
            >
              <md-icon slot="leading-icon">check_circle</md-icon>
            </md-outlined-text-field>

            <md-filled-button type="submit" disabled={updatingPwd}>
              {updatingPwd ? 'Updating...' : 'Update Password'}
            </md-filled-button>
          </form>
        )}
      </section>
    </div>
  );
}

export default GovProfile;
