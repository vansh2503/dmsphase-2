/**
 * Customer Verification Center
 * KYC document upload — one form, one submit, one API request.
 * Route: /customer-verification
 */
import { useState, useRef } from 'react';
import { customerVerificationService } from '../services/customerVerificationService';
import {
  Upload, FileText, User, Phone, Mail, Hash,
  CheckCircle, AlertCircle, Download, Eye, X,
  ShieldCheck, Fingerprint, Camera, Car,
} from 'lucide-react';

// ── File slot component ───────────────────────────────────────────────────────
const FileSlot = ({ label, icon: Icon, fieldName, accept, file, onChange, error, color = '#002C5F' }) => {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);

  const handleChange = (e) => {
    const selected = e.target.files[0];
    if (!selected) return;

    // Client-side validation
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    const maxSize = 5 * 1024 * 1024; // 5 MB

    if (!allowedTypes.includes(selected.type)) {
      onChange(fieldName, null, 'Invalid file type. Allowed: JPG, PNG, PDF.');
      return;
    }
    if (selected.size > maxSize) {
      onChange(fieldName, null, `File too large (${(selected.size / 1024 / 1024).toFixed(1)} MB). Max: 5 MB.`);
      return;
    }

    // Generate preview for images
    if (selected.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (ev) => setPreview(ev.target.result);
      reader.readAsDataURL(selected);
    } else {
      setPreview(null);
    }

    onChange(fieldName, selected, null);
  };

  const handleRemove = () => {
    setPreview(null);
    onChange(fieldName, null, null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div style={{
      border: `2px dashed ${error ? '#FCA5A5' : file ? color : '#CBD5E1'}`,
      borderRadius: 10,
      padding: '1.25rem',
      backgroundColor: file ? color + '08' : error ? '#FEF2F2' : '#F8FAFC',
      transition: 'all 0.15s',
      cursor: 'pointer',
    }}
      onClick={() => !file && inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        style={{ display: 'none' }}
        onChange={handleChange}
      />

      {!file ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', textAlign: 'center' }}>
          <div style={{
            width: 44, height: 44, borderRadius: 10,
            backgroundColor: color + '15',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Icon style={{ width: 22, height: 22, color }} />
          </div>
          <div>
            <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0F172A', marginBottom: 2 }}>{label}</p>
            <p style={{ fontSize: '0.75rem', color: '#94A3B8' }}>JPG, PNG or PDF · Max 5 MB</p>
          </div>
          <button
            type="button"
            onClick={e => { e.stopPropagation(); inputRef.current?.click(); }}
            style={{
              marginTop: 4, padding: '0.375rem 0.875rem',
              backgroundColor: color, color: '#fff',
              border: 'none', borderRadius: 6,
              fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer',
            }}
          >
            <Upload style={{ width: 12, height: 12, display: 'inline', marginRight: 4 }} />
            Choose File
          </button>
          {error && (
            <p style={{ fontSize: '0.75rem', color: '#DC2626', marginTop: 4 }}>
              <AlertCircle style={{ width: 12, height: 12, display: 'inline', marginRight: 3 }} />
              {error}
            </p>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {preview ? (
            <img src={preview} alt="preview"
              style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 6, border: '1px solid #E2E8F0' }} />
          ) : (
            <div style={{
              width: 52, height: 52, borderRadius: 6,
              backgroundColor: '#EFF6FF',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <FileText style={{ width: 24, height: 24, color: '#1D4ED8' }} />
            </div>
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#0F172A', marginBottom: 2 }}
              className="truncate">{file.name}</p>
            <p style={{ fontSize: '0.75rem', color: '#64748B' }}>
              {(file.size / 1024).toFixed(0)} KB · {label}
            </p>
          </div>
          <button
            type="button"
            onClick={e => { e.stopPropagation(); handleRemove(); }}
            style={{
              width: 28, height: 28, borderRadius: '50%',
              backgroundColor: '#FEF2F2', border: '1px solid #FECACA',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', flexShrink: 0,
            }}
            title="Remove file"
          >
            <X style={{ width: 14, height: 14, color: '#DC2626' }} />
          </button>
        </div>
      )}
    </div>
  );
};

// ── Submission history row ────────────────────────────────────────────────────
const HistoryRow = ({ doc, downloadUrl }) => (
  <tr>
    <td className="td-primary">{doc.customerName}</td>
    <td>
      <span style={{
        padding: '2px 8px', borderRadius: 4, fontSize: '0.6875rem', fontWeight: 700,
        backgroundColor: '#EFF6FF', color: '#1D4ED8', textTransform: 'uppercase',
      }}>
        {doc.documentCategory?.replace(/_/g, ' ')}
      </span>
    </td>
    <td>{doc.originalFileName}</td>
    <td>
      {doc.compressed ? (
        <span style={{ fontSize: '0.75rem', color: '#15803D', fontWeight: 600 }}>
          ✓ {Math.round(doc.fileSize / 1024)} KB
        </span>
      ) : (
        <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
          {Math.round(doc.fileSize / 1024)} KB
        </span>
      )}
    </td>
    <td>
      <a
        href={downloadUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-secondary btn-sm"
        style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
      >
        <Download style={{ width: 13, height: 13 }} /> Download
      </a>
    </td>
  </tr>
);

// ── Main Page ─────────────────────────────────────────────────────────────────
const CustomerVerification = () => {
  // Form fields
  const [form, setForm] = useState({
    customerName: '', customerPhone: '', customerEmail: '', customerRefId: '',
  });
  const [formErrors, setFormErrors] = useState({});

  // Files
  const [files, setFiles] = useState({
    aadhaarPhoto: null, profilePhoto: null, licenseOrPanDoc: null,
  });
  const [fileErrors, setFileErrors] = useState({});

  // Used to force-remount FileSlot components after successful submit (clears previews)
  const [formKey, setFormKey] = useState(0);

  // UI state
  const [loading, setLoading]     = useState(false);
  const [result, setResult]       = useState(null);
  const [submitError, setSubmitError] = useState('');

  // History
  const [history, setHistory]     = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded]   = useState(false);

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleFormChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setFormErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleFileChange = (fieldName, file, error) => {
    setFiles(prev => ({ ...prev, [fieldName]: file }));
    setFileErrors(prev => ({ ...prev, [fieldName]: error || '' }));
  };

  const validateForm = () => {
    const errors = {};
    if (!form.customerName.trim()) errors.customerName = 'Customer name is required.';
    if (!form.customerPhone.trim()) errors.customerPhone = 'Phone number is required.';
    else if (!/^\d{10}$/.test(form.customerPhone.replace(/\D/g, '')))
      errors.customerPhone = 'Enter a valid 10-digit phone number.';
    if (form.customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customerEmail))
      errors.customerEmail = 'Enter a valid email address.';

    const hasFile = files.aadhaarPhoto || files.profilePhoto || files.licenseOrPanDoc;
    if (!hasFile) errors._files = 'Please upload at least one document.';

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setResult(null);

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setLoading(true);
    try {
      const res = await customerVerificationService.submitVerification(form, files);
      setResult(res.data || res);
      // Reset form
      setForm({ customerName: '', customerPhone: '', customerEmail: '', customerRefId: '' });
      setFiles({ aadhaarPhoto: null, profilePhoto: null, licenseOrPanDoc: null });
      setFormErrors({});
      setFileErrors({});
      setFormKey(k => k + 1); // force FileSlot remount to clear previews
      // Refresh history if it was loaded
      if (historyLoaded) loadHistory();
    } catch (err) {
      setSubmitError(err.response?.data?.message || err.message || 'Submission failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await customerVerificationService.getAllDocuments();
      setHistory(res.data || []);
      setHistoryLoaded(true);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div>
      {/* Page Header */}
      <div className="page-header" style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
          <div style={{
            width: 44, height: 44, borderRadius: 10,
            backgroundColor: '#002C5F', flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <ShieldCheck style={{ width: 22, height: 22, color: '#fff' }} />
          </div>
          <div>
            <h1 className="page-title">Customer Verification Center</h1>
            <p className="page-subtitle">KYC document upload · Identity verification · Onboarding workflow</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {['Multipart Upload', 'Image Compression', 'File Validation', 'Metadata Storage'].map(tag => (
            <span key={tag} className="badge badge-primary">{tag}</span>
          ))}
        </div>
      </div>

      {/* Success result */}
      {result && (
        <div style={{
          backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0',
          borderLeft: '4px solid #22C55E', borderRadius: 8,
          padding: '1rem 1.25rem', marginBottom: '1.5rem',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.75rem' }}>
            <CheckCircle style={{ width: 18, height: 18, color: '#15803D', flexShrink: 0 }} />
            <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#15803D' }}>
              Verification submitted successfully!
            </p>
          </div>
          <p style={{ fontSize: '0.8125rem', color: '#166534', marginBottom: '0.5rem' }}>
            Submission ID: <code style={{ backgroundColor: '#DCFCE7', padding: '1px 6px', borderRadius: 3 }}>{result.submissionId}</code>
          </p>
          <p style={{ fontSize: '0.8125rem', color: '#166534', marginBottom: '0.75rem' }}>
            {result.totalDocuments} document(s) uploaded for <strong>{result.customerName}</strong>
          </p>
          {result.documents?.map((doc, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              fontSize: '0.8125rem', color: '#166534', marginBottom: 4,
            }}>
              <CheckCircle style={{ width: 13, height: 13 }} />
              <span>{doc.documentCategory?.replace(/_/g, ' ')} — {doc.originalFileName}</span>
              {doc.compressed && (
                <span style={{ color: '#15803D', fontWeight: 600, fontSize: '0.75rem' }}>
                  ({doc.compressionSummary})
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Submit error */}
      {submitError && (
        <div className="alert-banner danger" style={{ marginBottom: '1.5rem' }}>
          <AlertCircle style={{ width: 16, height: 16, color: '#DC2626', flexShrink: 0 }} />
          <p style={{ fontSize: '0.8125rem', color: '#DC2626' }}>{submitError}</p>
        </div>
      )}

      {/* ── Main Form ── */}
      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', alignItems: 'start' }}>

          {/* Left: Customer Details */}
          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                <User style={{ width: 16, height: 16, color: '#002C5F' }} />
                <h3 className="card-title">Customer Details</h3>
              </div>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

              <div className="form-group">
                <label className="form-label">
                  <User style={{ width: 13, height: 13, display: 'inline', marginRight: 4 }} />
                  Customer Name <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <input
                  className={`input-field ${formErrors.customerName ? 'is-invalid' : ''}`}
                  value={form.customerName}
                  onChange={e => handleFormChange('customerName', e.target.value)}
                  placeholder="e.g. Arjun Sharma"
                />
                {formErrors.customerName && (
                  <p className="form-error">{formErrors.customerName}</p>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">
                  <Phone style={{ width: 13, height: 13, display: 'inline', marginRight: 4 }} />
                  Phone Number <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <input
                  className={`input-field ${formErrors.customerPhone ? 'is-invalid' : ''}`}
                  value={form.customerPhone}
                  onChange={e => handleFormChange('customerPhone', e.target.value)}
                  placeholder="e.g. 9876543210"
                  inputMode="numeric"
                />
                {formErrors.customerPhone && (
                  <p className="form-error">{formErrors.customerPhone}</p>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">
                  <Mail style={{ width: 13, height: 13, display: 'inline', marginRight: 4 }} />
                  Email Address
                </label>
                <input
                  className={`input-field ${formErrors.customerEmail ? 'is-invalid' : ''}`}
                  type="email"
                  value={form.customerEmail}
                  onChange={e => handleFormChange('customerEmail', e.target.value)}
                  placeholder="e.g. arjun@example.com"
                />
                {formErrors.customerEmail && (
                  <p className="form-error">{formErrors.customerEmail}</p>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">
                  <Hash style={{ width: 13, height: 13, display: 'inline', marginRight: 4 }} />
                  Customer Reference ID
                  <span style={{ fontSize: '0.6875rem', color: '#94A3B8', marginLeft: 6 }}>(optional)</span>
                </label>
                <input
                  className="input-field"
                  value={form.customerRefId}
                  onChange={e => handleFormChange('customerRefId', e.target.value)}
                  placeholder="e.g. CUST-2026-001"
                />
              </div>

              {/* Feature info box */}
              <div style={{
                backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE',
                borderRadius: 8, padding: '0.875rem', marginTop: '0.5rem',
              }}>
                <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#1D4ED8', marginBottom: 6 }}>
                  What happens on submit:
                </p>
                {[
                  'All fields + files sent in ONE API request',
                  'Images auto-compressed (JPEG ~82% quality)',
                  'File metadata stored in database',
                  'Documents downloadable after upload',
                ].map((item, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: 3 }}>
                    <CheckCircle style={{ width: 12, height: 12, color: '#1D4ED8', flexShrink: 0 }} />
                    <p style={{ fontSize: '0.75rem', color: '#1E40AF' }}>{item}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Document Upload */}
          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                <Upload style={{ width: 16, height: 16, color: '#002C5F' }} />
                <h3 className="card-title">KYC Documents</h3>
              </div>
              <span className="badge badge-default">Max 5 MB each</span>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

              <FileSlot
                key={`aadhaar-${formKey}`}
                label="Aadhaar ID Photo"
                icon={Fingerprint}
                fieldName="aadhaarPhoto"
                accept="image/jpeg,image/jpg,image/png,application/pdf"
                file={files.aadhaarPhoto}
                onChange={handleFileChange}
                error={fileErrors.aadhaarPhoto}
                color="#7C3AED"
              />

              <FileSlot
                key={`profile-${formKey}`}
                label="Profile / Passport Photo"
                icon={Camera}
                fieldName="profilePhoto"
                accept="image/jpeg,image/jpg,image/png"
                file={files.profilePhoto}
                onChange={handleFileChange}
                error={fileErrors.profilePhoto}
                color="#0891B2"
              />

              <FileSlot
                key={`license-${formKey}`}
                label="Driving License / PAN / Vehicle Doc"
                icon={Car}
                fieldName="licenseOrPanDoc"
                accept="image/jpeg,image/jpg,image/png,application/pdf"
                file={files.licenseOrPanDoc}
                onChange={handleFileChange}
                error={fileErrors.licenseOrPanDoc}
                color="#D97706"
              />

              {formErrors._files && (
                <div className="alert-banner danger">
                  <AlertCircle style={{ width: 14, height: 14, color: '#DC2626', flexShrink: 0 }} />
                  <p style={{ fontSize: '0.8125rem', color: '#DC2626' }}>{formErrors._files}</p>
                </div>
              )}

              {/* ONE submit button */}
              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary btn-lg"
                style={{ justifyContent: 'center', marginTop: '0.5rem' }}
              >
                {loading ? (
                  <><span className="spinner spinner-sm" /> Uploading all documents...</>
                ) : (
                  <><Upload style={{ width: 16, height: 16 }} /> Submit Verification — One Request</>
                )}
              </button>

              <p style={{ fontSize: '0.75rem', color: '#94A3B8', textAlign: 'center' }}>
                All files and form data are submitted together in a single multipart/form-data request
              </p>
            </div>
          </div>
        </div>
      </form>

      {/* ── Submission History ── */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <FileText style={{ width: 16, height: 16, color: '#002C5F' }} />
            <h3 className="card-title">Uploaded Documents</h3>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={loadHistory}
            disabled={historyLoading}
          >
            {historyLoading
              ? <><span className="spinner spinner-sm" /> Loading...</>
              : <><Eye style={{ width: 13, height: 13 }} /> {historyLoaded ? 'Refresh' : 'Load History'}</>}
          </button>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {!historyLoaded ? (
            <div className="table-empty" style={{ padding: '2rem' }}>
              <FileText style={{ width: 32, height: 32, margin: '0 auto 0.75rem', opacity: 0.3 }} />
              <p style={{ fontSize: '0.875rem', color: '#94A3B8' }}>
                Click "Load History" to view previously uploaded documents
              </p>
            </div>
          ) : history.length === 0 ? (
            <div className="table-empty" style={{ padding: '2rem' }}>
              <p style={{ fontSize: '0.875rem', color: '#94A3B8' }}>No documents uploaded yet.</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Document Type</th>
                    <th>File Name</th>
                    <th>Size</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map(doc => (
                    <HistoryRow
                      key={doc.id}
                      doc={doc}
                      downloadUrl={customerVerificationService.getDownloadUrl(doc.id)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomerVerification;
