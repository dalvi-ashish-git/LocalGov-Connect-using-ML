import './ReportForm.css';
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import '@material/web/button/filled-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/button/filled-tonal-button.js';
import '@material/web/button/text-button.js';
import '@material/web/textfield/outlined-text-field.js';
import '@material/web/select/outlined-select.js';
import '@material/web/select/select-option.js';
import '@material/web/icon/icon.js';
import '@material/web/progress/circular-progress.js';
import LocationMap from '../components/LocationMap';
import categories from '../utils/selectCategories.js';
import { apiFetch } from '../api/client.js';

function ReportForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState(null); // { lat, lng }
  const [locating, setLocating] = useState(false);

  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusState, setStatusState] = useState({ type: '', text: '' });
  const [aiResult, setAiResult] = useState(null);

  useEffect(() => {
    const preselected = searchParams.get('category');
    if (preselected) {
      setCategory(preselected);
    }
  }, [searchParams]);

  // Clean up object URLs to prevent memory leaks
  useEffect(() => {
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previews]);

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []).slice(0, 5);
    previews.forEach((url) => URL.revokeObjectURL(url));
    setFiles(selected);
    setPreviews(selected.map((file) => URL.createObjectURL(file)));
  };

  const removeImageAt = (index) => {
    URL.revokeObjectURL(previews[index]);
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
    setPreviews((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleCaptureLocation = () => {
    if (!navigator.geolocation) {
      setStatusState({ type: 'error', text: 'Geolocation is not supported by your browser.' });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setLocating(false);
      },
      (err) => {
        setStatusState({
          type: 'error',
          text: `Unable to fetch GPS location (${err.message}). You can still enter an address manually.`,
        });
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusState({ type: '', text: '' });
    setAiResult(null);

    if (!title.trim() || !description.trim() || !category) {
      setStatusState({ type: 'error', text: 'Please fill in title, description, and category.' });
      return;
    }

    setLoading(true);
    setStatusState({
      type: 'processing',
      text: 'Uploading evidence & running Tri-Modal AI classification...',
    });

    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('description', description.trim());
      fd.append('category', category);
      if (address.trim()) fd.append('address', address.trim());
      if (coords) {
        fd.append('latitude', String(coords.lat));
        fd.append('longitude', String(coords.lng));
      }
      files.forEach((file) => fd.append('images', file));

      const response = await apiFetch('/api/issues', {
        method: 'POST',
        body: fd,
      });

      const createdIssue = response?.data || response;
      setAiResult(createdIssue);
      setStatusState({
        type: 'success',
        text: 'Issue submitted and automatically triaged by AI!',
      });

      setTitle('');
      setDescription('');
      setCategory('');
      setAddress('');
      previews.forEach((url) => URL.revokeObjectURL(url));
      setFiles([]);
      setPreviews([]);
    } catch (err) {
      setStatusState({
        type: 'error',
        text: err.message || 'Failed to report issue. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };
  
  const handleReset = () => {
    setTitle('');
    setDescription('');
    setCategory('');
    setAddress('');
    setCoords(null);
    previews.forEach((url) => URL.revokeObjectURL(url));
    setFiles([]);
    setPreviews([]);
    setStatusState({ type: '', text: '' });
    setAiResult(null);
  };

  return (
    <div className="form-container">
      <div className="form-top-bar">
        <md-text-button onClick={() => navigate('/citizen/report')} aria-label="Back to list">
          <md-icon slot="icon">arrow_back</md-icon>
          Back to Reports
        </md-text-button>
      </div>

      <div className="form-card">
        <div className="form-header">
          <span className="form-eyebrow">AI-Assisted Civic Reporting</span>
          <h1>Report a Local Issue</h1>
          <p>
            Provide clear details and photos. Our Tri-Modal AI model will evaluate severity
            and route your report to the responsible department.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <md-outlined-text-field
            label="Issue Title"
            maxlength="100"
            supporting-text="*required (e.g., Deep pothole near Main Chowk)"
            value={title}
            onInput={(e) => setTitle(e.target.value)}
            required
          >
            <md-icon slot="leading-icon">title</md-icon>
          </md-outlined-text-field>

          <md-outlined-text-field
            rows="4"
            label="Detailed Description"
            maxlength="1000"
            type="textarea"
            supporting-text="*required — include landmarks, hazards, or how long it has persisted"
            value={description}
            onInput={(e) => setDescription(e.target.value)}
            required
          ></md-outlined-text-field>

          <md-outlined-select
            label="Issue Category"
            supporting-text="*required"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          >
            {categories.map((cat) => (
              <md-select-option key={cat} value={cat}>
                <div slot="headline">{cat}</div>
              </md-select-option>
            ))}
          </md-outlined-select>

          {/* Location & GPS Section */}
          <div className="location-box">
            <div className="location-input-row">
              <md-outlined-text-field
                label="Street Address / Landmark"
                placeholder="e.g., Near Railway Station Road, Ward 4"
                value={address}
                onInput={(e) => setAddress(e.target.value)}
              >
                <md-icon slot="leading-icon">location_on</md-icon>
              </md-outlined-text-field>

              <md-filled-tonal-button
                type="button"
                onClick={handleCaptureLocation}
                disabled={locating}
              >
                <md-icon slot="icon">my_location</md-icon>
                {locating ? 'Locating...' : coords ? 'Update GPS' : 'Use Current GPS'}
              </md-filled-tonal-button>
            </div>

            {coords && (
              <div className="gps-badge-row">
                <md-icon>check_circle</md-icon>
                <span>
                  GPS Locked: {coords.lat}, {coords.lng}
                </span>
              </div>
            )}

            {coords && (
              <LocationMap lat={coords.lat} lng={coords.lng} label="Issue Location" />
            )}
          </div>

          {/* Photo Evidence Upload & Thumbnail Previews */}
          <div className="file-upload-section">
            <input
              id="fileInput"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              multiple
              hidden
            />
            <div className="file-upload-header">
              <md-filled-tonal-button
                type="button"
                onClick={() => document.getElementById('fileInput').click()}
              >
                <md-icon slot="icon">add_a_photo</md-icon>
                {files.length > 0 ? 'Change Photos' : 'Upload Photos (Up to 5)'}
              </md-filled-tonal-button>
              <span className="file-count-hint">
                {files.length === 0
                  ? 'Photos boost AI severity & department accuracy'
                  : `${files.length} photo${files.length > 1 ? 's' : ''} attached`}
              </span>
            </div>

            {previews.length > 0 && (
              <div className="preview-grid">
                {previews.map((src, idx) => (
                  <div key={src} className="preview-thumb-card">
                    <img src={src} alt={`Preview ${idx + 1}`} />
                    <button
                      type="button"
                      className="remove-thumb-btn"
                      onClick={() => removeImageAt(idx)}
                      title="Remove photo"
                    >
                      <md-icon>close</md-icon>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {statusState.text && (
            <div className={`message-box ${statusState.type}`}>
              {loading ? (
                <md-circular-progress
                  indeterminate
                  style={{ width: '20px', height: '20px' }}
                ></md-circular-progress>
              ) : (
                <md-icon>
                  {statusState.type === 'success'
                    ? 'check_circle'
                    : statusState.type === 'error'
                    ? 'error'
                    : 'info'}
                </md-icon>
              )}
              <span>{statusState.text}</span>
            </div>
          )}

          <div className="row">
            <md-filled-button type="submit" disabled={loading}>
              <md-icon slot="icon">send</md-icon>
              {loading ? 'Submitting...' : 'Submit Report'}
            </md-filled-button>
            <md-outlined-button type="button" onClick={handleReset} disabled={loading}>
              Reset
            </md-outlined-button>
          </div>
        </form>

        {/* Live AI Triage Summary Card shown after successful submission */}
        {aiResult && (
          <div className="ai-result-card">
            <div className="ai-result-header">
              <md-icon>psychology</md-icon>
              <div>
                <h3>AI Triage & Routing Summary</h3>
                <span>Automatically processed by Civic Tri-Modal Model</span>
              </div>
            </div>

            <div className="ai-result-grid">
              <div className="ai-metric">
                <label>Assigned Department</label>
                <strong>{aiResult.assigned_department || 'Municipal Administration'}</strong>
              </div>
              <div className="ai-metric">
                <label>AI Detected Category</label>
                <strong>
                  {aiResult.predicted_category || aiResult.category}
                  {aiResult.category_confidence != null &&
                    ` (${Math.round(aiResult.category_confidence * 100)}%)`}
                </strong>
              </div>
              <div className="ai-metric">
                <label>Assessed Severity</label>
                <span className={`sev-badge sev-${(aiResult.severity || 'medium').toLowerCase()}`}>
                  {aiResult.severity || 'Medium'} (Level {aiResult.severity_score || 2}/4)
                </span>
              </div>
              <div className="ai-metric">
                <label>Analysis Mode</label>
                <strong>{aiResult.mode_used || 'text_only'}</strong>
              </div>
            </div>

            {aiResult.needs_manual_review && (
              <p className="manual-review-note">
                <md-icon>visibility</md-icon> Flagged for human verification due to moderate confidence.
              </p>
            )}

            <div className="ai-result-actions">
              <md-filled-button onClick={() => navigate(`/citizen/report/${aiResult.id}`)}>
                View Submitted Report
              </md-filled-button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ReportForm;
