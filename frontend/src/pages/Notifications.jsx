import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import '@material/web/button/filled-tonal-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/button/text-button.js';
import '@material/web/icon/icon.js';
import '@material/web/progress/circular-progress.js';
import { apiFetch, getCurrentUser } from '../api/client.js';
import './Notifications.css';

function Notifications() {
  const navigate = useNavigate();
  const currentUser = getCurrentUser();
  const isGov = currentUser?.user_type === 'gov';

  const storageKey = `localgov_read_notifs_${currentUser?.id || 'guest'}`;

  const [issues, setIssues] = useState([]);
  const [filter, setFilter] = useState('all');
  const [readIds, setReadIds] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const persistReadIds = (nextList) => {
    setReadIds(nextList);
    localStorage.setItem(storageKey, JSON.stringify(nextList));
  };

  const fetchActivity = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/api/issues');
      setIssues(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivity();
  }, []);

  const notifications = useMemo(() => {
    const list = [];

    issues.forEach((issue) => {
      const eventTime =
        issue.last_status_changed_at || issue.updated_at || issue.created_at;

      if (isGov) {
        const isMyDept =
          !currentUser?.department ||
          issue.assigned_department === currentUser.department;

        if (!isMyDept) return;

        const isUrgent =
          issue.severity === 'Critical' ||
          issue.severity === 'High' ||
          (issue.severity_score || 0) >= 3;

        if (issue.status === 'pending') {
          list.push({
            id: `gov-new-${issue.id}`,
            issueId: issue.id,
            title: isUrgent
              ? `Urgent ${issue.severity} Priority Case`
              : 'New Case Routed to Your Department',
            message: `"${issue.title}" requires triage and officer assignment.`,
            category: issue.assigned_department || issue.category,
            time: issue.created_at,
            icon: isUrgent ? 'warning' : 'assignment_late',
            tone: isUrgent ? 'urgent' : 'info',
            isPriority: isUrgent || Boolean(issue.needs_manual_review),
          });
        }

        if (issue.needs_manual_review && issue.status !== 'resolved') {
          list.push({
            id: `gov-audit-${issue.id}`,
            issueId: issue.id,
            title: 'AI Confidence Audit Requested',
            message: `"${issue.title}" had moderate AI confidence and is flagged for verification.`,
            category: 'Manual Audit',
            time: issue.created_at,
            icon: 'visibility',
            tone: 'warning',
            isPriority: true,
          });
        }
      } else {
        const isMine = currentUser?.id && issue.citizen_id === currentUser.id;
        if (!isMine) return;

        if (issue.status === 'resolved') {
          list.push({
            id: `cit-res-${issue.id}`,
            issueId: issue.id,
            title: 'Your Issue Has Been Resolved!',
            message:
              issue.resolution_notes ||
              `"${issue.title}" was marked resolved by ${
                issue.assigned_department || 'the municipal department'
              }.`,
            category: issue.assigned_department || issue.category,
            time: eventTime,
            icon: 'check_circle',
            tone: 'success',
            isPriority: true,
          });
        } else if (issue.status === 'in-progress') {
          list.push({
            id: `cit-prog-${issue.id}`,
            issueId: issue.id,
            title: 'Work In Progress on Your Report',
            message: `"${issue.title}" is actively being handled by ${
              issue.official?.full_name || issue.assigned_department || 'an officer'
            }.`,
            category: issue.assigned_department || issue.category,
            time: eventTime,
            icon: 'engineering',
            tone: 'info',
            isPriority: false,
          });
        } else {
          list.push({
            id: `cit-sub-${issue.id}`,
            issueId: issue.id,
            title: 'Report Submitted & Routed by AI',
            message: `"${issue.title}" was routed to ${
              issue.assigned_department || issue.category
            }.`,
            category: issue.assigned_department || issue.category,
            time: issue.created_at,
            icon: 'send',
            tone: 'neutral',
            isPriority: false,
          });
        }

        (issue.comments || []).forEach((c) => {
          if (c.official) {
            list.push({
              id: `cit-cmt-${c.id}`,
              issueId: issue.id,
              title: `Official Reply from ${c.official.full_name}`,
              message: `On "${issue.title}": ${c.content}`,
              category: c.official.designation || 'Official Response',
              time: c.created_at,
              icon: 'forum',
              tone: 'info',
              isPriority: true,
            });
          }
        });
      }
    });

    return list.sort((a, b) => new Date(b.time) - new Date(a.time));
  }, [issues, isGov, currentUser]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readIds.includes(n.id)).length,
    [notifications, readIds]
  );

  const visibleNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (filter === 'unread') return !readIds.includes(n.id);
      if (filter === 'priority') return n.isPriority;
      return true;
    });
  }, [notifications, filter, readIds]);

  const handleOpenNotification = (notif) => {
    if (!readIds.includes(notif.id)) {
      persistReadIds([...readIds, notif.id]);
    }
    navigate(
      isGov ? `/govlayout/issues/${notif.issueId}` : `/citizen/report/${notif.issueId}`
    );
  };

  const handleMarkAllRead = () => {
    const allIds = notifications.map((n) => n.id);
    persistReadIds(Array.from(new Set([...readIds, ...allIds])));
  };

  return (
    <div className="notifications-page">
      <header className="notifications-header">
        <div>
          <span className="notif-eyebrow">
            {isGov ? 'Department Alerts & Triage Feed' : 'Personal Civic Alerts'}
          </span>
          <h1>
            Notifications{' '}
            {unreadCount > 0 && <span className="unread-pill">{unreadCount} new</span>}
          </h1>
          <p className="notif-subtitle">
            {isGov
              ? 'Incoming reports, high-severity hazards, and AI manual audit alerts for your unit'
              : 'Status changes, officer assignments, and official replies on your submitted reports'}
          </p>
        </div>

        <div className="notif-header-actions">
          {unreadCount > 0 && (
            <md-filled-tonal-button onClick={handleMarkAllRead}>
              <md-icon slot="icon">done_all</md-icon>
              Mark All Read
            </md-filled-tonal-button>
          )}
          <md-outlined-button onClick={fetchActivity} disabled={loading}>
            <md-icon slot="icon">refresh</md-icon>
            Refresh
          </md-outlined-button>
        </div>
      </header>

      <div className="notif-filter-row" role="tablist">
        <button
          type="button"
          className={`notif-tab ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All ({notifications.length})
        </button>
        <button
          type="button"
          className={`notif-tab ${filter === 'unread' ? 'active' : ''}`}
          onClick={() => setFilter('unread')}
        >
          Unread ({unreadCount})
        </button>
        <button
          type="button"
          className={`notif-tab ${filter === 'priority' ? 'active' : ''}`}
          onClick={() => setFilter('priority')}
        >
          {isGov ? 'Urgent & Audits' : 'Resolutions & Replies'}
        </button>
      </div>

      {loading ? (
        <div className="notif-loading-box">
          <md-circular-progress indeterminate></md-circular-progress>
          <p>Checking latest alerts...</p>
        </div>
      ) : error ? (
        <div className="notif-empty-box">
          <md-icon>error_outline</md-icon>
          <p>{error}</p>
        </div>
      ) : visibleNotifications.length === 0 ? (
        <div className="notif-empty-box">
          <md-icon>notifications_paused</md-icon>
          <h3>You're all caught up!</h3>
          <p>No notifications match the selected filter right now.</p>
        </div>
      ) : (
        <div className="notif-cards-list">
          {visibleNotifications.map((item) => {
            const isUnread = !readIds.includes(item.id);
            return (
              <article
                key={item.id}
                className={`notif-card ${isUnread ? 'unread' : ''}`}
                onClick={() => handleOpenNotification(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleOpenNotification(item);
                }}
              >
                <div className={`notif-icon-badge tone-${item.tone}`}>
                  <md-icon>{item.icon}</md-icon>
                </div>

                <div className="notif-body">
                  <div className="notif-top-line">
                    <div className="notif-title-group">
                      {isUnread && <span className="unread-dot" aria-label="Unread"></span>}
                      <h3>{item.title}</h3>
                    </div>
                    <span className="notif-time">
                      {new Date(item.time).toLocaleString()}
                    </span>
                  </div>

                  <p className="notif-message">{item.message}</p>

                  <div className="notif-footer-line">
                    <span className="notif-cat-tag">{item.category}</span>
                    <span className="notif-open-cue">View Case →</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Notifications;
