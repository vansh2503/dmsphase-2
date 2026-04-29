/**
 * Advanced Features Demo Page — /advanced-features
 *
 * Demonstrates three enterprise patterns:
 *   1. Transient Variables  (@Transient computed fields)
 *   2. Optimistic Locking   (@Version — concurrent edit conflict demo)
 *   3. Pivot / Transpose Reporting (in-memory row→column transformation)
 */
import { useState } from 'react';
import { analyticsService } from '../services/analyticsService';
import {
  Database, Lock, BarChart3, AlertCircle, CheckCircle,
  RefreshCw, ChevronRight, AlertTriangle, Zap,
} from 'lucide-react';

// ── Shared helpers ────────────────────────────────────────────────────────────
const SectionHeader = ({ icon: Icon, title, subtitle, color = '#002C5F' }) => (
  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.875rem', marginBottom: '1.25rem' }}>
    <div style={{
      width: 40, height: 40, borderRadius: 10, flexShrink: 0,
      backgroundColor: color + '15',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <Icon style={{ width: 20, height: 20, color }} />
    </div>
    <div>
      <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#0F172A', marginBottom: 2 }}>{title}</h2>
      <p style={{ fontSize: '0.8125rem', color: '#64748B', lineHeight: 1.5 }}>{subtitle}</p>
    </div>
  </div>
);

const ConceptBadge = ({ label }) => (
  <span style={{
    display: 'inline-block', padding: '2px 8px', borderRadius: 4,
    backgroundColor: '#EFF6FF', color: '#1D4ED8',
    fontSize: '0.6875rem', fontWeight: 700, letterSpacing: '0.04em',
    textTransform: 'uppercase', marginRight: 4,
  }}>{label}</span>
);

const StatusBadge = ({ value, trueLabel = 'Yes', falseLabel = 'No' }) => (
  <span style={{
    padding: '2px 8px', borderRadius: 4, fontSize: '0.75rem', fontWeight: 600,
    backgroundColor: value ? '#FEF2F2' : '#F0FDF4',
    color: value ? '#DC2626' : '#15803D',
  }}>{value ? trueLabel : falseLabel}</span>
);

// ── Section 1: Transient Variables ───────────────────────────────────────────
const TransientDemo = () => {
  const [bookings, setBookings] = useState(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const res = await analyticsService.getBookingsWithTransientFields(8);
      setBookings(res.data || []);
    } catch (e) {
      setError(e.response?.data?.message || e.message);
    } finally { setLoading(false); }
  };

  return (
    <div className="card" style={{ marginBottom: '1.5rem' }}>
      <div className="card-header">
        <SectionHeader
          icon={Zap} color="#D97706"
          title="Transient Variables"
          subtitle="@Transient fields computed in Java — never stored in DB. remainingAmount, deliveryOverdue, daysSinceBooking are calculated on entity load."
        />
        <ConceptBadge label="@Transient" />
        <ConceptBadge label="Computed Fields" />
      </div>
      <div className="card-body">
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          {[
            { field: 'remainingAmount', formula: 'totalAmount − bookingAmount', color: '#7C3AED' },
            { field: 'deliveryOverdue', formula: 'expectedDelivery < today && !COMPLETED', color: '#DC2626' },
            { field: 'daysSinceBooking', formula: 'today − bookingDate (days)', color: '#0891B2' },
          ].map(({ field, formula, color }) => (
            <div key={field} style={{
              padding: '0.625rem 0.875rem', borderRadius: 8,
              backgroundColor: color + '10', border: `1px solid ${color}30`,
              fontSize: '0.8125rem',
            }}>
              <span style={{ fontWeight: 700, color }}>{field}</span>
              <span style={{ color: '#64748B', marginLeft: 6 }}>= {formula}</span>
            </div>
          ))}
        </div>

        <button className="btn btn-primary" onClick={load} disabled={loading} style={{ marginBottom: '1rem' }}>
          {loading ? <><span className="spinner spinner-sm" /> Loading...</> : <><Database style={{ width: 14, height: 14 }} /> Load Bookings with Transient Fields</>}
        </button>

        {error && <div className="alert-banner danger"><AlertCircle style={{ width: 15, height: 15, color: '#DC2626' }} /><p style={{ fontSize: '0.8125rem', color: '#DC2626' }}>{error}</p></div>}

        {bookings !== null && (
          <div className="table-wrapper">
            <table className="data-table">
              <thead><tr>
                <th>Booking #</th><th>Customer</th><th>Total</th><th>Deposit</th>
                <th style={{ color: '#7C3AED' }}>⚡ Remaining</th>
                <th style={{ color: '#DC2626' }}>⚡ Overdue?</th>
                <th style={{ color: '#0891B2' }}>⚡ Days Old</th>
                <th>Status</th>
              </tr></thead>
              <tbody>
                {bookings.length === 0
                  ? <tr><td colSpan={8} className="table-empty">No bookings found</td></tr>
                  : bookings.map(b => (
                    <tr key={b.bookingId}>
                      <td className="td-primary">{b.bookingNumber}</td>
                      <td>{b.customerName}</td>
                      <td>₹{b.totalAmount?.toLocaleString('en-IN') || '—'}</td>
                      <td>₹{b.bookingAmount?.toLocaleString('en-IN') || '—'}</td>
                      <td style={{ color: '#7C3AED', fontWeight: 600 }}>
                        ₹{b.remainingAmount?.toLocaleString('en-IN') || '0'}
                      </td>
                      <td><StatusBadge value={b.deliveryOverdue} trueLabel="OVERDUE" falseLabel="On Track" /></td>
                      <td style={{ color: '#0891B2', fontWeight: 600 }}>{b.daysSinceBooking}d</td>
                      <td><span className="badge badge-default">{b.status}</span></td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

// ── Section 3: Optimistic Locking ────────────────────────────────────────────
const OptimisticLockDemo = () => {
  const [bookingId, setBookingId] = useState('');
  const [booking, setBooking]     = useState(null);
  const [version, setVersion]     = useState('');
  const [remarks, setRemarks]     = useState('');
  const [result, setResult]       = useState(null);
  const [error, setError]         = useState('');
  const [loading, setLoading]     = useState(false);
  const [log, setLog]             = useState([]);

  const addLog = (msg, type = 'info') => {
    setLog(prev => [...prev, { msg, type, ts: new Date().toLocaleTimeString() }]);
  };

  const fetchBooking = async () => {
    if (!bookingId) return;
    setLoading(true); setError(''); setResult(null);
    try {
      const res = await analyticsService.getBookingForLockDemo(bookingId);
      setBooking(res.data);
      setVersion(String(res.data.version));
      setRemarks(res.data.remarks || '');
      addLog(`Fetched booking #${res.data.bookingNumber} — current version: ${res.data.version}`, 'success');
    } catch (e) {
      setError(e.response?.data?.message || e.message);
      addLog(`Error: ${e.response?.data?.message || e.message}`, 'error');
    } finally { setLoading(false); }
  };

  const doUpdate = async () => {
    if (!booking) return;
    setLoading(true); setError(''); setResult(null);
    try {
      const res = await analyticsService.updateBookingWithVersion(
        booking.bookingId, parseInt(version), remarks);
      setResult(res.data);
      setBooking(res.data);
      addLog(`✅ Update SUCCESS — version ${version} → ${res.data.version}`, 'success');
    } catch (e) {
      const msg = e.response?.data?.message || e.message;
      setError(msg);
      addLog(`❌ Update FAILED (409) — ${msg}`, 'error');
    } finally { setLoading(false); }
  };

  return (
    <div className="card" style={{ marginBottom: '1.5rem' }}>
      <div className="card-header">
        <SectionHeader
          icon={Lock} color="#DC2626"
          title="Optimistic Locking Demo"
          subtitle="@Version field — every UPDATE includes WHERE version = ?. Stale updates fail with HTTP 409 Conflict."
        />
        <ConceptBadge label="@Version" />
        <ConceptBadge label="HTTP 409" />
      </div>
      <div className="card-body">
        {/* Instructions */}
        <div style={{
          backgroundColor: '#FFFBEB', border: '1px solid #FDE68A',
          borderLeft: '4px solid #F59E0B', borderRadius: 8,
          padding: '0.875rem', marginBottom: '1.25rem',
        }}>
          <p style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#92400E', marginBottom: 4 }}>
            Demo Steps:
          </p>
          <ol style={{ fontSize: '0.8125rem', color: '#78350F', paddingLeft: '1.25rem', lineHeight: 1.8 }}>
            <li>Enter a booking ID and click <strong>Fetch</strong> — note the current version</li>
            <li>Click <strong>Update</strong> — succeeds, version increments</li>
            <li>Change the version back to the old number and click <strong>Update</strong> again</li>
            <li>→ HTTP 409: "Record was modified by another user"</li>
          </ol>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '0.75rem', marginBottom: '1rem', alignItems: 'end' }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Booking ID</label>
            <input className="input-field" type="number" value={bookingId}
              onChange={e => setBookingId(e.target.value)} placeholder="e.g. 1" />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Version (for conflict demo)</label>
            <input className="input-field" type="number" value={version}
              onChange={e => setVersion(e.target.value)} placeholder="auto-filled on fetch" />
          </div>
          <button className="btn btn-secondary" onClick={fetchBooking} disabled={loading || !bookingId}>
            <RefreshCw style={{ width: 14, height: 14 }} /> Fetch
          </button>
        </div>

        {booking && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.75rem', marginBottom: '1rem', alignItems: 'end' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Remarks (will be updated)</label>
              <input className="input-field" value={remarks}
                onChange={e => setRemarks(e.target.value)} placeholder="Enter new remarks" />
            </div>
            <button className="btn btn-primary" onClick={doUpdate} disabled={loading}>
              {loading ? <><span className="spinner spinner-sm" /> Updating...</> : <><ChevronRight style={{ width: 14, height: 14 }} /> Update</>}
            </button>
          </div>
        )}

        {booking && (
          <div style={{
            display: 'flex', gap: '1rem', padding: '0.875rem',
            backgroundColor: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0',
            marginBottom: '1rem', flexWrap: 'wrap',
          }}>
            {[
              { label: 'Booking #', value: booking.bookingNumber },
              { label: 'Current Version', value: <strong style={{ color: '#002C5F', fontSize: '1.125rem' }}>{booking.version}</strong> },
              { label: 'Status', value: <span className="badge badge-default">{booking.status}</span> },
              { label: 'Remaining', value: `₹${booking.remainingAmount?.toLocaleString('en-IN') || 0}` },
            ].map(({ label, value }) => (
              <div key={label} style={{ minWidth: 120 }}>
                <p style={{ fontSize: '0.6875rem', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>{label}</p>
                <p style={{ fontSize: '0.875rem', color: '#0F172A' }}>{value}</p>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="alert-banner danger" style={{ marginBottom: '1rem' }}>
            <AlertTriangle style={{ width: 15, height: 15, color: '#DC2626', flexShrink: 0 }} />
            <div>
              <p style={{ fontSize: '0.875rem', fontWeight: 700, color: '#DC2626' }}>HTTP 409 — Optimistic Lock Conflict</p>
              <p style={{ fontSize: '0.8125rem', color: '#B91C1C' }}>{error}</p>
            </div>
          </div>
        )}

        {result && !error && (
          <div className="alert-banner success" style={{ marginBottom: '1rem' }}>
            <CheckCircle style={{ width: 15, height: 15, color: '#15803D', flexShrink: 0 }} />
            <p style={{ fontSize: '0.8125rem', color: '#15803D' }}>
              Update successful. Version is now <strong>{result.version}</strong>.
            </p>
          </div>
        )}

        {/* Activity log */}
        {log.length > 0 && (
          <div style={{ backgroundColor: '#0F172A', borderRadius: 8, padding: '0.875rem', maxHeight: 160, overflowY: 'auto' }}>
            {log.map((entry, i) => (
              <p key={i} style={{
                fontSize: '0.75rem', fontFamily: 'monospace',
                color: entry.type === 'error' ? '#FCA5A5' : entry.type === 'success' ? '#86EFAC' : '#94A3B8',
                marginBottom: 2,
              }}>
                [{entry.ts}] {entry.msg}
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ── Section 4: Pivot Reports ──────────────────────────────────────────────────
const PivotReports = () => {
  const [activeReport, setActiveReport] = useState('monthly');
  const [year, setYear]   = useState(new Date().getFullYear());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const loadReport = async () => {
    setLoading(true); setError(''); setReport(null);
    try {
      let res;
      if (activeReport === 'monthly')    res = await analyticsService.getMonthlyBookingsPivot(year);
      else if (activeReport === 'roles') res = await analyticsService.getRoleDistribution();
      else                               res = await analyticsService.getBookingStatusTimeSeries(year);
      setReport(res.data);
    } catch (e) {
      setError(e.response?.data?.message || e.message);
    } finally { setLoading(false); }
  };

  return (
    <div className="card">
      <div className="card-header">
        <SectionHeader
          icon={BarChart3} color="#0891B2"
          title="Pivot / Transpose Reporting"
          subtitle="Row-based DB data transformed to column-based pivot layout in Java — no SQL PIVOT, no external frameworks."
        />
        <ConceptBadge label="PIVOT" />
        <ConceptBadge label="TIMESERIES" />
        <ConceptBadge label="CROSSTAB" />
      </div>
      <div className="card-body">
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {[
            { key: 'monthly',   label: 'Monthly Bookings (Pivot)' },
            { key: 'timeseries',label: 'Booking Status (Time Series)' },
            { key: 'roles',     label: 'Role Distribution (Cross-Tab)' },
          ].map(({ key, label }) => (
            <button key={key}
              className={`btn ${activeReport === key ? 'btn-primary' : 'btn-secondary'} btn-sm`}
              onClick={() => setActiveReport(key)}>
              {label}
            </button>
          ))}
          {activeReport !== 'roles' && (
            <input type="number" className="input-field" value={year}
              onChange={e => setYear(parseInt(e.target.value))}
              style={{ width: 90 }} />
          )}
          <button className="btn btn-primary btn-sm" onClick={loadReport} disabled={loading}>
            {loading ? <><span className="spinner spinner-sm" /> Loading...</> : <><BarChart3 style={{ width: 13, height: 13 }} /> Generate</>}
          </button>
        </div>

        {error && <div className="alert-banner danger"><AlertCircle style={{ width: 15, height: 15, color: '#DC2626' }} /><p style={{ fontSize: '0.8125rem', color: '#DC2626' }}>{error}</p></div>}

        {report && (
          <>
            <div style={{ marginBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#0F172A' }}>{report.reportTitle}</h3>
              <span className="badge badge-info" style={{ marginTop: 4 }}>{report.reportType}</span>
            </div>
            <div className="table-wrapper" style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    {report.columns.map(col => (
                      <th key={col} style={{
                        backgroundColor: col === report.columns[0] ? '#F1F5F9' : undefined,
                        color: col === 'Total' ? '#002C5F' : undefined,
                        fontWeight: col === 'Total' ? 800 : undefined,
                      }}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row, i) => (
                    <tr key={i}>
                      {report.columns.map(col => (
                        <td key={col} style={{
                          fontWeight: col === report.columns[0] || col === 'Total' ? 600 : 400,
                          color: col === 'Total' ? '#002C5F' : undefined,
                          backgroundColor: col === report.columns[0] ? '#F8FAFC' : undefined,
                        }}>
                          {row[col] ?? 0}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {/* Totals row */}
                  {report.totals && (
                    <tr style={{ backgroundColor: '#F1F5F9', borderTop: '2px solid #E2E8F0' }}>
                      {report.columns.map(col => (
                        <td key={col} style={{ fontWeight: 700, color: '#0F172A' }}>
                          {report.totals[col] ?? 0}
                        </td>
                      ))}
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// ── Main Page ─────────────────────────────────────────────────────────────────
const AdvancedFeatures = () => (
  <div>
    {/* Page Header */}
    <div className="page-header" style={{ marginBottom: '1.75rem' }}>
      <div>
        <h1 className="page-title">Advanced Features Demo</h1>
        <p className="page-subtitle">
          Enterprise patterns: Transient Variables · Optimistic Locking · Pivot Reporting
        </p>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        {['@Transient', '@Version', 'Pivot Reports'].map(tag => (
          <span key={tag} className="badge badge-primary">{tag}</span>
        ))}
      </div>
    </div>

    <TransientDemo />
    <OptimisticLockDemo />
    <PivotReports />
  </div>
);

export default AdvancedFeatures;
