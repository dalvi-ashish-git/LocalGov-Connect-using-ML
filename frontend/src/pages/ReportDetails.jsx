import { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import "@material/web/button/filled-button.js";
import "@material/web/button/filled-tonal-button.js";
import "@material/web/button/outlined-button.js";
import "@material/web/button/text-button.js";
import "@material/web/iconbutton/icon-button.js";
import "@material/web/textfield/outlined-text-field.js";
import "@material/web/icon/icon.js";
import "@material/web/progress/circular-progress.js";
import LocationMap from "../components/LocationMap";
import { apiFetch, getCurrentUser } from "../api/client.js";
import "./ReportDetails.css";

const STATUS_STEPS = [
  { key: "pending", label: "Reported & Triaged", icon: "flag" },
  { key: "in-progress", label: "In Progress", icon: "engineering" },
  { key: "resolved", label: "Resolved", icon: "check_circle" },
];

function ReportDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentUser = getCurrentUser();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showMap, setShowMap] = useState(false);

  const [commentText, setCommentText] = useState("");
  const [commentLoading, setCommentLoading] = useState(false);
  const [voteLoading, setVoteLoading] = useState(false);

  const fetchReport = async () => {
    try {
      const data = await apiFetch(`/api/issues/${id}`);
      setReport(data);
      if (data?.latitude && data?.longitude && (data.latitude !== 0 || data.longitude !== 0)) {
        setShowMap(true);
      }
    } catch (err) {
      setError(err?.message || "Failed to load report");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [id]);

  const voteStats = useMemo(() => {
    const list = report?.votes || [];
    let upvotes = 0;
    let downvotes = 0;
    let userVote = null;

    list.forEach((v) => {
      if (v.vote_type === "upvote") upvotes++;
      if (v.vote_type === "downvote") downvotes++;
      if (currentUser?.id && v.citizen_id === currentUser.id) {
        userVote = v.vote_type;
      }
    });

    return { upvotes, downvotes, userVote };
  }, [report?.votes, currentUser?.id]);

  const handleDelete = async () => {
    if (!window.confirm("Delete this report permanently?")) return;
    try {
      await apiFetch(`/api/issues/${id}`, { method: "DELETE" });
      navigate("/citizen/report");
    } catch (err) {
      alert("Failed to delete report: " + (err?.message || err));
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    if (!currentUser) {
      alert("Please sign in to post comments");
      return;
    }

    setCommentLoading(true);
    try {
      const newComment = await apiFetch(`/api/issues/${id}/comments`, {
        method: "POST",
        body: JSON.stringify({ content: commentText.trim() }),
      });

      setReport((prev) => ({
        ...prev,
        comments: [...(prev?.comments || []), newComment],
      }));
      setCommentText("");
    } catch (err) {
      alert("Failed to post comment: " + (err?.message || err));
    } finally {
      setCommentLoading(false);
    }
  };

  const handleVote = async (type) => {
    if (!currentUser) {
      alert("Please sign in to vote");
      return;
    }
    setVoteLoading(true);
    try {
      await apiFetch(`/api/issues/${id}/votes`, {
        method: "POST",
        body: JSON.stringify({ vote_type: type }),
      });
      await fetchReport();
    } catch (err) {
      alert("Failed to vote: " + (err?.message || err));
    } finally {
      setVoteLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="report-details-loading">
        <md-circular-progress indeterminate></md-circular-progress>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="report-details-error">
        <h2>Report not found</h2>
        {error && <p>{error}</p>}
        <md-text-button onClick={() => navigate(-1)}>
          <md-icon slot="icon">arrow_back</md-icon> Back
        </md-text-button>
      </div>
    );
  }

  const hasCoords =
    typeof report.latitude === "number" &&
    typeof report.longitude === "number" &&
    (report.latitude !== 0 || report.longitude !== 0);

  const isOwner = currentUser?.id && report.citizen_id === currentUser.id;
  const activeStepIndex = STATUS_STEPS.findIndex((s) => s.key === report.status);
  const comments = report.comments || [];

  return (
    <div className="report-details-container">
      <div className="details-top-nav">
        <md-text-button className="back-btn" onClick={() => navigate("/citizen/report")}>
          <md-icon slot="icon">arrow_back</md-icon> All Reports
        </md-text-button>
      </div>

      <div className="report-details-card">
        <header className="report-header">
          <div className="report-header-left">
            <span className={`status-badge status-${report.status}`}>
              {report.status?.replace("-", " ")}
            </span>
            <h2>{report.title}</h2>
            <p className="report-submeta">
              Reported on {new Date(report.created_at).toLocaleDateString()}
              {report.citizen?.full_name ? ` by ${report.citizen.full_name}` : ""}
              {report.address ? ` • ${report.address}` : ""}
            </p>
          </div>

          <div className="report-header-right">
            {hasCoords && (
              <md-icon-button
                className="map-icon"
                onClick={() => setShowMap((prev) => !prev)}
                aria-label="Toggle map"
                title={showMap ? "Hide map" : "Show map"}
              >
                <md-icon>{showMap ? "layers_clear" : "map"}</md-icon>
              </md-icon-button>
            )}
            {isOwner && (
              <md-icon-button
                className="delete-icon"
                onClick={handleDelete}
                aria-label="Delete report"
                title="Delete report"
              >
                <md-icon>delete</md-icon>
              </md-icon-button>
            )}
          </div>
        </header>

        {/* Visual Progress Timeline */}
        <section className="status-timeline" aria-label="Issue resolution progress">
          {STATUS_STEPS.map((step, idx) => {
            const isCompleted = activeStepIndex >= idx;
            const isCurrent = activeStepIndex === idx;
            return (
              <div
                key={step.key}
                className={`timeline-step ${isCompleted ? "completed" : ""} ${
                  isCurrent ? "current" : ""
                }`}
              >
                <div className="timeline-dot">
                  <md-icon>{step.icon}</md-icon>
                </div>
                <span className="timeline-label">{step.label}</span>
              </div>
            );
          })}
        </section>

        {/* AI Triage & Assignment Grid */}
        <section className="report-info-grid">
          <div className="info-tile">
            <label>Assigned Department</label>
            <strong>{report.assigned_department || "Municipal Administration"}</strong>
          </div>

          <div className="info-tile">
            <label>Category</label>
            <strong>
              {report.category}
              {report.category_confidence != null &&
                ` (${Math.round(report.category_confidence * 100)}% AI match)`}
            </strong>
          </div>

          <div className="info-tile">
            <label>Severity Level</label>
            <span className={`sev-pill sev-${(report.severity || "medium").toLowerCase()}`}>
              {report.severity || "Medium"}
              {report.severity_score ? ` (${report.severity_score}/4)` : ""}
            </span>
          </div>

          <div className="info-tile">
            <label>Assigned Official</label>
            <strong>
              {report.official
                ? `${report.official.full_name} (${report.official.designation})`
                : "Awaiting Officer Assignment"}
            </strong>
          </div>
        </section>

        {/* Resolution Banner (Shown when Gov Official adds resolution notes) */}
        {(report.resolution_notes || report.status === "resolved") && (
          <section className="resolution-banner">
            <div className="resolution-banner-head">
              <md-icon>verified</md-icon>
              <h3>Official Resolution Update</h3>
            </div>
            <p>
              {report.resolution_notes ||
                "This civic issue has been marked as resolved by the assigned department."}
            </p>
            {report.last_status_changed_at && (
              <span className="resolution-time">
                Updated on {new Date(report.last_status_changed_at).toLocaleString()}
              </span>
            )}
          </section>
        )}

        {/* Photo Gallery */}
        {report.image_urls?.length > 0 && (
          <section className="report-images">
            {report.image_urls.map((url, idx) => (
              <a key={idx} href={url} target="_blank" rel="noreferrer">
                <img src={url} alt={`Issue evidence ${idx + 1}`} />
              </a>
            ))}
          </section>
        )}

        {/* Interactive Location Map */}
        {hasCoords && showMap && (
          <section className="report-map-box">
            <h3>Reported Location</h3>
            <LocationMap
              lat={report.latitude}
              lng={report.longitude}
              label={report.address || report.title}
            />
          </section>
        )}

        {/* Description */}
        <section className="report-description">
          <h3>Issue Description</h3>
          <p>{report.description}</p>
        </section>

        {/* Community Support Voting */}
        <section className="vote-section">
          <div>
            <h3>Community Priority Support</h3>
            <p className="vote-hint">Upvote to help officials prioritize urgent local issues</p>
          </div>
          <div className="vote-row">
            {voteStats.userVote === "upvote" ? (
              <md-filled-button disabled={voteLoading} onClick={() => handleVote("upvote")}>
                <md-icon slot="icon">thumb_up</md-icon> Upvoted ({voteStats.upvotes})
              </md-filled-button>
            ) : (
              <md-filled-tonal-button disabled={voteLoading} onClick={() => handleVote("upvote")}>
                <md-icon slot="icon">thumb_up</md-icon> Upvote ({voteStats.upvotes})
              </md-filled-tonal-button>
            )}

            {voteStats.userVote === "downvote" ? (
              <md-filled-button disabled={voteLoading} onClick={() => handleVote("downvote")}>
                <md-icon slot="icon">thumb_down</md-icon> Downvoted ({voteStats.downvotes})
              </md-filled-button>
            ) : (
              <md-outlined-button disabled={voteLoading} onClick={() => handleVote("downvote")}>
                <md-icon slot="icon">thumb_down</md-icon> Downvote ({voteStats.downvotes})
              </md-outlined-button>
            )}
          </div>
        </section>

        {/* Discussion Thread (Citizens + Gov Officials) */}
        <section className="comments-section">
          <h3>Updates & Discussion ({comments.length})</h3>

          <div className="comment-container">
            {comments.length === 0 ? (
              <p className="empty-comment">No comments or official updates yet.</p>
            ) : (
              comments.map((c) => {
                const isOfficialReply = Boolean(c.official);
                return (
                  <div
                    key={c.id}
                    className={`comment-item ${isOfficialReply ? "official-comment" : ""}`}
                  >
                    <div className="comment-top">
                      <div className="comment-author-row">
                        <strong>
                          {isOfficialReply
                            ? c.official.full_name
                            : c.citizen?.full_name || "Anonymous Citizen"}
                        </strong>
                        {isOfficialReply && (
                          <span className="official-reply-badge">
                            {c.official.designation || "Gov Official"}
                          </span>
                        )}
                      </div>
                      <span className="comment-time">
                        {new Date(c.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p>{c.content}</p>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleCommentSubmit} className="comment-form">
            <md-outlined-text-field
              label="Add a comment or follow-up"
              value={commentText}
              onInput={(e) => setCommentText(e.target.value)}
              disabled={commentLoading}
              style={{ flex: 1 }}
            ></md-outlined-text-field>
            <md-filled-button
              type="submit"
              disabled={commentLoading || !commentText.trim()}
            >
              <md-icon slot="icon">send</md-icon> Post
            </md-filled-button>
          </form>
        </section>
      </div>
    </div>
  );
}

export default ReportDetails;
