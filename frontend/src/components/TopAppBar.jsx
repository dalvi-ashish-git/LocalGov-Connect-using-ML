import './TopAppBar.css';
import './theme-settings-menu.js';
import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { clearAuthSession, getCurrentUser } from '../api/client.js';

function TopAppBar({ isDrawerOpen, onMenuClick }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(Boolean(searchParams.get('q')));
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [imgError, setImgError] = useState(false);

  const menuRef = useRef(null);
  const searchInputRef = useRef(null);

  const user = getCurrentUser();
  const isGov = user?.user_type === 'gov';

  const displayName =
    user?.full_name && user.full_name !== 'Anonymous'
      ? user.full_name
      : user?.email?.split('@')[0] || 'Guest';

  const avatarUrl = !imgError
    ? user?.profile_photo_url || user?.auth_provider_photo_url || null
    : null;

  const initialLetter = user ? displayName.charAt(0).toUpperCase() : null;
  const homeRoute = isGov ? '/gov/dashboard' : '/citizen/home';
  const issuesRoute = isGov ? '/gov/issues' : '/citizen/report';

  useEffect(() => {
    const q = searchParams.get('q') || '';
    setSearchQuery(q);
    if (q) setSearchOpen(true);
  }, [searchParams]);

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `${issuesRoute}?q=${encodeURIComponent(trimmed)}` : issuesRoute);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    if (searchParams.get('q')) {
      navigate(issuesRoute);
    }
    searchInputRef.current?.focus();
  };

  const handleLogout = () => {
    setMenuOpen(false);
    const redirectPath = isGov ? '/gov/login' : '/citizen/login';
    clearAuthSession();
    navigate(redirectPath, { replace: true });
  };

  return (
    <header className="top-app-bar">
      <div className="start">
        <md-icon-button
          id="nav-menu"
          title={isDrawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-label="Toggle navigation menu"
          className="menu-button"
          toggle
          selected={!isDrawerOpen}
          onClick={onMenuClick}
        >
          <md-icon slot="selected">menu</md-icon>
          <md-icon>menu_open</md-icon>
        </md-icon-button>

        <md-icon-button
          title="Go to Dashboard"
          aria-label="Home"
          className="home-button"
          onClick={() => navigate(homeRoute)}
        >
          <md-icon>account_balance</md-icon>
        </md-icon-button>

        <Link to={homeRoute} className="brand-title">
          LocalGov Connect
        </Link>

        {user && (
          <span className={`portal-pill ${isGov ? 'portal-gov' : 'portal-citizen'}`}>
            {isGov ? 'Official Portal' : 'Citizen Portal'}
          </span>
        )}
      </div>

      <div className="end">
        {/* Expandable Search Pill */}
        {searchOpen ? (
          <form className="top-search-pill" onSubmit={handleSearchSubmit} role="search">
            <md-icon class="search-pill-icon">search</md-icon>
            <input
              ref={searchInputRef}
              type="text"
              className="top-search-input"
              placeholder={isGov ? 'Search issues, departments...' : 'Search civic issues...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setSearchOpen(false);
                }
              }}
              aria-label="Search civic issues"
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={handleClearSearch}
                title="Clear search"
                aria-label="Clear search"
              >
                <md-icon>close</md-icon>
              </button>
            )}
            <button
              type="button"
              className="search-close-btn"
              onClick={() => setSearchOpen(false)}
              title="Close search bar"
              aria-label="Close search bar"
            >
              <md-icon>keyboard_arrow_right</md-icon>
            </button>
          </form>
        ) : (
          <md-icon-button
            title="Search issues"
            aria-label="Search issues"
            className="search-button"
            onClick={() => setSearchOpen(true)}
          >
            <md-icon>search</md-icon>
          </md-icon-button>
        )}

        {/* Notifications Shortcut */}
        {user && (
          <md-icon-button
            title="Notifications"
            aria-label="Notifications"
            onClick={() => navigate(isGov ? '/gov/notifications' : '/citizen/notifications')}
          >
            <md-icon>{isGov ? 'insights' : 'notifications'}</md-icon>
          </md-icon-button>
        )}

        <theme-settings-menu></theme-settings-menu>

        {/* Circular User Avatar & Account Menu */}
        <div className="user-avatar-wrapper" ref={menuRef}>
          <button
            type="button"
            className="user-avatar-btn"
            onClick={() => (user ? setMenuOpen((prev) => !prev) : navigate('/citizen/login'))}
            title={user ? `${displayName} (${user.email})` : 'Sign In'}
            aria-expanded={menuOpen}
            aria-label="User account menu"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="user-avatar-img"
                onError={() => setImgError(true)}
              />
            ) : initialLetter ? (
              <span className="user-avatar-initial">{initialLetter}</span>
            ) : (
              <md-icon>person</md-icon>
            )}
            <md-ripple></md-ripple>
          </button>

          {user && menuOpen && (
            <div className="user-dropdown-card" role="menu">
              <div className="user-dropdown-header">
                <div className="dropdown-avatar-large">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={displayName} />
                  ) : (
                    <span>{initialLetter}</span>
                  )}
                </div>
                <div className="dropdown-user-meta">
                  <div className="dropdown-user-name">{displayName}</div>
                  <div className="dropdown-user-email">{user.email}</div>
                  <span className="dropdown-role-tag">
                    {isGov ? user.department || 'Gov Official' : 'Verified Citizen'}
                  </span>
                </div>
              </div>

              <md-divider></md-divider>

              <div className="user-dropdown-actions">
                <button
                  type="button"
                  className="dropdown-action-item"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate(homeRoute);
                  }}
                >
                  <md-icon>dashboard</md-icon>
                  <span>Dashboard</span>
                </button>

                {!isGov && (
                  <button
                    type="button"
                    className="dropdown-action-item"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate(isGov ? '/gov/profile' : '/citizen/profile');
                    }}
                  >
                    <md-icon>person</md-icon>
                    <span>My Profile</span>
                  </button>
                )}

                <button
                  type="button"
                  className="dropdown-action-item"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate(issuesRoute);
                  }}
                >
                  <md-icon>{isGov ? 'assignment' : 'fact_check'}</md-icon>
                  <span>{isGov ? 'Manage Issues' : 'My Reports'}</span>
                </button>

                <md-divider></md-divider>

                <button
                  type="button"
                  className="dropdown-action-item logout-action"
                  onClick={handleLogout}
                >
                  <md-icon>logout</md-icon>
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default TopAppBar;
