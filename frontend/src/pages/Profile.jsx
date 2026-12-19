import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '@material/web/button/filled-button.js';
import '@material/web/button/filled-tonal-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/textfield/outlined-text-field.js';
import '@material/web/icon/icon.js';
import '@material/web/progress/circular-progress.js';
import {
  apiFetch,
  getCurrentUser,
  getToken,
  setAuthSession,
  clearAuthSession,
} from '../api/client.js';
import './Profile.css';

function Profile() {
  const navigate = useNavigate();
  const cachedUser = getCurrentUser();

  const [profile, setProfile] = useState(cachedUser || {});
  const [fullName, setFullName] = useState(
    cachedUser?.full_name && cachedUser.full_name !== 'Anonymous'
      ? cachedUser.full_name
      : ''
  );
  const [phone, setPhone] = useState(cachedUser?.phone || '');
  const [city, setCity] = useState(cachedUser?.city || '');
  const [stateVal, setStateVal] = useState(cachedUser?.state || '');
  const [zipCode, setZipCode] = useState(cachedUser?.zip_code || '');

  const [civicStats, setCivicStats] = useState({ total: 0, resolved: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [statusBanner, setStatusBanner] = useState({ type: '', text: '' });

  const [showPasswordBox, setShowPasswordBox] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPwd, setUpdatingPwd] = useState(false);

  const syncLocalUser = (updatedFields) => {
    const token = getToken();
    const existing = getCurrentUser() || {};
    if (token) {
      setAuthSession(token, { ...existing, ...updatedFields, user_type: 'citizen' });
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadProfileAndStats = async () => {
      try {
        const [me, allIssues] = await Promise.all([
          apiFetch('/api/citizens/me'),
          apiFetch('/api/issues').catch(() => []),
        ]);

        if (!isMounted) return;

        setProfile(me);
        setFullName(me.full_name && me.full_name !== 'Anonymous' ? me.full_name : '');
        setPhone(me.phone || '');
        setCity(me.city || '');
        setStateVal(me.state || '');
        setZipCode(me.zip_code || '');
        syncLocalUser(me);

        const mine = (Array.isArray(allIssues) ? allIssues : []).filter(
          (i) => i.citizen_id === me.id
        );
        setCivicStats({
          total: mine.length,
          resolved: mine.filter((i) => i.status === 'resolved').length,
        });
      } catch (err) {
        if (isMounted) {
          setStatusBanner({
            type: 'error',
            text: err.message || 'Failed to load profile details.',
          });
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadProfileAndStats();
    return () => {
      isMounted = false;
    };
  }, []);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPhoto(true);
    setStatusBanner({ type: '', text: '' });

    try {
      const fd = new FormData();
      fd.append('photo', file);

      const res = await apiFetch('/api/citizens/me/photo', {
        method: 'POST',
        body: fd,
      });

      const newPhotoUrl = res.profile_photo_url;
      setProfile((prev) => ({ ...prev, profile_photo_url: newPhotoUrl }));
      syncLocalUser({ profile_photo_url: newPhotoUrl });
      setStatusBanner({ type: 'success', text: 'Profile photo updated!' });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: err.message || 'Failed to upload profile photo.',
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusBanner({ type: '', text: '' });

    try {
      const updated = await apiFetch('/api/citizens/me', {
        method: 'PATCH',
        body: JSON.stringify({
          full_name: fullName.trim() || 'Anonymous',
          phone: phone.trim() || null,
          city: city.trim() || null,
          state: stateVal.trim() || null,
          zip_code: zipCode.trim() || null,
        }),
      });

      setProfile(updated);
      syncLocalUser(updated);
      setStatusBanner({ type: 'success', text: 'Profile saved successfully!' });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: err.message || 'Failed to save profile changes.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setStatusBanner({ type: 'error', text: 'New password must be at least 6 characters.' });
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
          email: profile.email,
          new_password: newPassword,
          user_type: 'citizen',
        }),
      });
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordBox(false);
      setStatusBanner({ type: 'success', text: 'Password updated successfully!' });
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
    navigate('/citizen/login', { replace: true });
  };

  const displayName =
    fullName.trim() ||
    (profile.full_name && profile.full_name !== 'Anonymous'
      ? profile.full_name
      : profile.email?.split('@')[0] || 'Citizen');

  const avatarUrl = profile.profile_photo_url || profile.auth_provider_photo_url || null;

  if (loading) {
    return (
      <div className="profile-loading-box">
        <md-circular-progress indeterminate></md-circular-progress>
        <p>Loading your profile...</p>
      </div>
    );
  }

  return (
    <div className="profile-page-container">
      {/* Profile Hero Banner */}
      <section className="profile-hero-card">
        <div className="profile-avatar-block">
          <div className="profile-avatar-circle">
            {avatarUrl ? (
              <img src={avatarUrl} alt={displayName} />
            ) : (
              <span>{displayName.charAt(0).toUpperCase()}</span>
            )}
          </div>

          <input
            id="profilePhotoInput"
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            hidden
          />

          <md-filled-tonal-button
            type="button"
            disabled={uploadingPhoto}
            onClick={() => document.getElementById('profilePhotoInput').click()}
          >
            <md-icon slot="icon">photo_camera</md-icon>
            {uploadingPhoto ? 'Uploading...' : 'Change Photo'}
          </md-filled-tonal-button>
        </div>

        <div className="profile-hero-info">
          <span className="profile-role-pill">Verified Citizen Account</span>
          <h1>{displayName}</h1>
          <p className="profile-email-text">{profile.email}</p>

          <div className="profile-stats-strip">
            <div className="p-stat-item">
              <strong>{civicStats.total}</strong>
              <span>Issues Reported</span>
            </div>
            <div className="p-stat-item">
              <strong>{civicStats.resolved}</strong>
              <span>Resolved</span>
            </div>
            <div className="p-stat-item">
              <strong>
                {profile.created_at
                  ? new Date(profile.created_at).toLocaleDateString()
                  : 'Active'}
              </strong>
              <span>Member Since</span>
            </div>
          </div>
        </div>
      </section>

      {statusBanner.text && (
        <div className={`profile-banner banner-${statusBanner.type}`}>
          <md-icon>
            {statusBanner.type === 'success' ? 'check_circle' : 'error'}
          </md-icon>
          <span>{statusBanner.text}</span>
        </div>
      )}

      {/* Personal & Address Details Form */}
      <section className="profile-section-card">
        <h2>Personal & Contact Details</h2>
        <p className="section-hint">
          Keep your name and neighborhood details updated for faster civic follow-ups
        </p>

        <form onSubmit={handleSaveProfile} className="profile-form-grid">
          <md-outlined-text-field
            label="Full Name"
            value={fullName}
            onInput={(e) => setFullName(e.target.value)}
            placeholder="e.g., Jane Doe"
          >
            <md-icon slot="leading-icon">person</md-icon>
          </md-outlined-text-field>

          <md-outlined-text-field
            label="Phone Number"
            type="tel"
            value={phone}
            onInput={(e) => setPhone(e.target.value)}
            placeholder="e.g., +91 98765 43210"
          >
            <md-icon slot="leading-icon">call</md-icon>
          </md-outlined-text-field>

          <md-outlined-text-field
            label="City"
            value={city}
            onInput={(e) => setCity(e.target.value)}
            placeholder="e.g., Mumbai"
          >
            <md-icon slot="leading-icon">location_city</md-icon>
          </md-outlined-text-field>

          <md-outlined-text-field
            label="State"
            value={stateVal}
            onInput={(e) => setStateVal(e.target.value)}
            placeholder="e.g., Maharashtra"
          >
            <md-icon slot="leading-icon">map</md-icon>
          </md-outlined-text-field>

          <md-outlined-text-field
            label="PIN / ZIP Code"
            value={zipCode}
            onInput={(e) => setZipCode(e.target.value)}
            placeholder="e.g., 400001"
          >
            <md-icon slot="leading-icon">pin_drop</md-icon>
          </md-outlined-text-field>

          <md-outlined-text-field
            label="Email Address"
            value={profile.email || ''}
            disabled
          >
            <md-icon slot="leading-icon">mail</md-icon>
          </md-outlined-text-field>

          <div className="profile-form-actions">
            <md-filled-button type="submit" disabled={saving}>
              <md-icon slot="icon">save</md-icon>
              {saving ? 'Saving Changes...' : 'Save Profile'}
            </md-filled-button>
          </div>
        </form>
      </section>

      {/* Account Security Section */}
      <section className="profile-section-card">
        <div className="security-header-row">
          <div>
            <h2>Account Security & Session</h2>
            <p className="section-hint">Update your login password or sign out of this device</p>
          </div>

          <div className="security-btn-group">
            <md-outlined-button
              type="button"
              onClick={() => setShowPasswordBox((prev) => !prev)}
            >
              <md-icon slot="icon">lock_reset</md-icon>
              {showPasswordBox ? 'Cancel' : 'Change Password'}
            </md-outlined-button>

            <md-outlined-button
              type="button"
              class="signout-outlined-btn"
              onClick={handleSignOut}
            >
              <md-icon slot="icon">logout</md-icon>
              Sign Out
            </md-outlined-button>
          </div>
        </div>

        {showPasswordBox && (
          <form onSubmit={handlePasswordChange} className="password-change-form">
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

export default Profile;
