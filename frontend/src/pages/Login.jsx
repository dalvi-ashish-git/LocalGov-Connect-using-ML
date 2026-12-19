import './Login.css';
import '../components/google-button.js';
import '@material/web/button/text-button.js';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch, getCurrentUser, setAuthSession } from '../api/client.js';

function Login({ userType }) {
  const navigate = useNavigate();
  const isCitizen = userType === 'citizen';

  // 'login' | 'signup' | 'forgot'
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  const redirectAfterLogin = () => {
    navigate(isCitizen ? '/citizen/home' : '/gov/dashboard', { replace: true });
  };

  useEffect(() => {
    setMode('login');
    setStatusMsg({ type: '', text: '' });
    const existingUser = getCurrentUser();
    if (existingUser && existingUser.user_type === userType) {
      redirectAfterLogin();
    }
  }, [userType]);

  const switchMode = (newMode) => {
    setMode(newMode);
    setStatusMsg({ type: '', text: '' });
    setPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: '', text: '' });

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setStatusMsg({ type: 'error', text: 'Please enter your full name.' });
        return;
      }
      if (password.length < 6) {
        setStatusMsg({ type: 'error', text: 'Password must be at least 6 characters.' });
        return;
      }
      if (password !== confirmPassword) {
        setStatusMsg({ type: 'error', text: 'Passwords do not match.' });
        return;
      }

      setLoading(true);
      try {
        const { token, user } = await apiFetch('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            full_name: fullName.trim(),
            email: email.trim(),
            password,
          }),
        });
        setAuthSession(token, user);
        setStatusMsg({ type: 'success', text: 'Account created! Redirecting...' });
        redirectAfterLogin();
      } catch (err) {
        setStatusMsg({
          type: 'error',
          text:
            err.message === 'Failed to fetch'
              ? 'Cannot reach backend server (http://localhost:5000). Make sure Express is running.'
              : err.message,
        });
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'forgot') {
      if (password.length < 6) {
        setStatusMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
        return;
      }
      if (password !== confirmPassword) {
        setStatusMsg({ type: 'error', text: 'Passwords do not match.' });
        return;
      }

      setLoading(true);
      try {
        const res = await apiFetch('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({
            email: email.trim(),
            new_password: password,
            user_type: userType,
          }),
        });
        setMode('login');
        setPassword('');
        setConfirmPassword('');
        setStatusMsg({
          type: 'success',
          text: res.message || 'Password updated! Please sign in.',
        });
      } catch (err) {
        setStatusMsg({
          type: 'error',
          text:
            err.message === 'Failed to fetch'
              ? 'Cannot reach backend server (http://localhost:5000). Make sure Express is running.'
              : err.message,
        });
      } finally {
        setLoading(false);
      }
      return;
    }

    // Default: 'login'
    setLoading(true);
    try {
      const { token, user } = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          password,
          user_type: userType,
        }),
      });
      setAuthSession(token, user);
      setStatusMsg({ type: 'success', text: 'Login successful! Redirecting...' });
      redirectAfterLogin();
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text:
          err.message === 'Failed to fetch'
            ? 'Cannot reach backend server (http://localhost:5000). Make sure Express is running.'
            : err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    setStatusMsg({
      type: 'info',
      text: 'Google Sign-In requires OAuth client credentials. Please use Email & Password locally.',
    });
  };

  const headingTitle =
    mode === 'signup'
      ? 'Create Citizen Account'
      : mode === 'forgot'
      ? 'Reset Password'
      : isCitizen
      ? 'Citizen Login'
      : 'Official Login';

  const headingSubtitle =
    mode === 'signup'
      ? 'Join LocalGov Connect to report and track local issues'
      : mode === 'forgot'
      ? 'Enter your registered email and choose a new password'
      : isCitizen
      ? 'Sign in to report civic issues and track updates'
      : 'Sign in with your municipal department credentials';

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-top-nav">
          <md-text-button type="button" onClick={() => navigate('/')}>
            <md-icon slot="icon">arrow_back</md-icon>
            Home
          </md-text-button>

          <md-text-button
            type="button"
            onClick={() => navigate(isCitizen ? '/gov/login' : '/citizen/login')}
          >
            {isCitizen ? 'Official Portal' : 'Citizen Portal'}
            <md-icon slot="trailing-icon">arrow_forward</md-icon>
          </md-text-button>
        </div>

        <div className="login-icon-badge">
          <md-icon>
            {mode === 'forgot'
              ? 'lock_reset'
              : isCitizen
              ? 'person_pin_circle'
              : 'admin_panel_settings'}
          </md-icon>
        </div>

        <h1>{headingTitle}</h1>
        <p className="login-subtitle">{headingSubtitle}</p>

        <form onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <md-outlined-text-field
              label="Full Name"
              type="text"
              value={fullName}
              onInput={(e) => setFullName(e.target.value)}
              required
            >
              <md-icon slot="leading-icon">badge</md-icon>
            </md-outlined-text-field>
          )}

          <md-outlined-text-field
            label="Email"
            type="email"
            value={email}
            onInput={(e) => setEmail(e.target.value)}
            required
          >
            <md-icon slot="leading-icon">mail</md-icon>
          </md-outlined-text-field>

          <md-outlined-text-field
            label={mode === 'forgot' ? 'New Password' : 'Password'}
            type={showPassword ? 'text' : 'password'}
            value={password}
            onInput={(e) => setPassword(e.target.value)}
            required
          >
            <md-icon slot="leading-icon">lock</md-icon>
            <md-icon-button
              slot="trailing-icon"
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label="Toggle password visibility"
            >
              <md-icon>{showPassword ? 'visibility_off' : 'visibility'}</md-icon>
            </md-icon-button>
          </md-outlined-text-field>

          {(mode === 'signup' || mode === 'forgot') && (
            <md-outlined-text-field
              label="Confirm Password"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onInput={(e) => setConfirmPassword(e.target.value)}
              required
            >
              <md-icon slot="leading-icon">check_circle</md-icon>
            </md-outlined-text-field>
          )}

          <md-filled-button type="submit" disabled={loading}>
            {loading
              ? 'Please wait...'
              : mode === 'signup'
              ? 'Create Account'
              : mode === 'forgot'
              ? 'Update Password'
              : 'Sign In'}
          </md-filled-button>
        </form>

        {mode === 'login' && isCitizen && (
          <>
            <div className="divider">
              <span>OR</span>
            </div>

            <google-button onClick={handleGoogleLogin}>
              Sign in with Google
            </google-button>
          </>
        )}

        <div className="extra-options">
          {mode === 'login' ? (
            <>
              {isCitizen && (
                <>
                  <md-text-button type="button" onClick={() => switchMode('signup')}>
                    Create Account
                  </md-text-button>
                  <span className="separator">|</span>
                </>
              )}
              <md-text-button type="button" onClick={() => switchMode('forgot')}>
                Forgot Password?
              </md-text-button>
            </>
          ) : (
            <md-text-button type="button" onClick={() => switchMode('login')}>
              <md-icon slot="icon">arrow_back</md-icon>
              Back to Sign In
            </md-text-button>
          )}
        </div>

        {statusMsg.text && (
          <div className={`status-banner status-${statusMsg.type}`}>
            <md-icon>
              {statusMsg.type === 'success'
                ? 'check_circle'
                : statusMsg.type === 'info'
                ? 'info'
                : 'error'}
            </md-icon>
            <span>{statusMsg.text}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default Login;