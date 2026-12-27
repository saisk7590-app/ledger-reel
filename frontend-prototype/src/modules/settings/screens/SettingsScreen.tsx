import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  useAppStore,
  THEME_OPTIONS,
  CURRENCY_OPTIONS,
  DATE_FORMAT_OPTIONS,
  BudgetCaps,
  ExecutiveGoals,
} from '@data/store/useAppStore';
import { PageHead, StatList } from '@components/common/CommonUI';
import { computeDataHygiene } from '@utils/executiveInsights';

export function SettingsScreen() {
  const navigate = useNavigate();
  const {
    theme,
    setTheme,
    notifPrefs,
    toggleNotifPref,
    itemsPerPage,
    setItemsPerPage,
    currency,
    setCurrency,
    dateFormat,
    setDateFormat,
    budgetCaps,
    executiveGoals,
    setBudgetCaps,
    setExecutiveGoals,
    importAllData,
    trackerLib,
    notesTracker,
    gamesLib,
    gamesPurchases,
    gamesPlayLog,
    gamesComingSoon,
    notesGames,
    billsServices,
    billsLog,
    billsCustomReminders,
    gamesCustomReminders,
    offersList,
    masterData,
    dbConnected,
    dbStats,
    isSyncing,
    fetchBillsFromDb,
    fetchTrackerFromDb,
    fetchGamesFromDb,
  } = useAppStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [syncSuccessMsg, setSyncSuccessMsg] = useState<string | null>(null);
  const [draftCaps, setDraftCaps] = useState<BudgetCaps>(budgetCaps);
  const [draftGoals, setDraftGoals] = useState<ExecutiveGoals>(executiveGoals);

  // Supabase cloud backup state
  const [supaStatus, setSupaStatus] = useState<{
    configured: boolean;
    online: boolean;
    lastBackupAt: string | null;
    tableCount: number;
    totalRows: number;
    message?: string;
  } | null>(null);
  const [supaLoading, setSupaLoading] = useState(false);
  const [supaRestoring, setSupaRestoring] = useState(false);
  const [supaMsg, setSupaMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const fetchSupabaseStatus = async () => {
    try {
      const res = await fetch('/api/backup/supabase/status');
      const data = await res.json();
      setSupaStatus(data);
    } catch {
      setSupaStatus({
        configured: false,
        online: false,
        lastBackupAt: null,
        tableCount: 0,
        totalRows: 0,
        message: 'Backend offline — start python run.py to check Supabase status.',
      });
    }
  };

  useEffect(() => {
    fetchSupabaseStatus();
  }, []);

  const handleSupabaseBackup = async () => {
    setSupaLoading(true);
    setSupaMsg(null);
    try {
      const res = await fetch('/api/backup/supabase', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Backup failed');
      const msg = `Backed up ${data.tableCount} tables (${data.totalRows} rows) to Supabase!`;
      setSupaMsg({ type: 'ok', text: msg });
      toast.success(msg);
      await fetchSupabaseStatus();
    } catch (e: any) {
      const msg = e?.message || 'Could not back up to Supabase.';
      setSupaMsg({ type: 'err', text: msg });
      toast.error(msg);
    } finally {
      setSupaLoading(false);
    }
  };

  const handleSupabaseRestore = async () => {
    if (
      !confirm(
        'Restore from Supabase backup?\n\nThis will overwrite your local PostgreSQL tables with the latest backup stored in Supabase. Continue?'
      )
    ) {
      return;
    }
    setSupaRestoring(true);
    setSupaMsg(null);
    try {
      const res = await fetch('/api/backup/supabase/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: true }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Restore failed');
      await Promise.all([fetchBillsFromDb(), fetchTrackerFromDb(), fetchGamesFromDb()]);
      const msg = `Restored ${data.tableCount} tables (${data.totalRows} rows) from Supabase!`;
      setSupaMsg({ type: 'ok', text: msg });
      toast.success(msg);
    } catch (e: any) {
      const msg = e?.message || 'Could not restore from Supabase.';
      setSupaMsg({ type: 'err', text: msg });
      toast.error(msg);
    } finally {
      setSupaRestoring(false);
    }
  };

  useEffect(() => {
    setDraftCaps(budgetCaps);
  }, [budgetCaps]);

  useEffect(() => {
    setDraftGoals(executiveGoals);
  }, [executiveGoals]);

  const hygieneReport = useMemo(
    () => computeDataHygiene(trackerLib, billsServices, billsLog, gamesLib),
    [trackerLib, billsServices, billsLog, gamesLib]
  );

  const handleSaveBudgetsAndGoals = () => {
    setBudgetCaps(draftCaps);
    setExecutiveGoals(draftGoals);
    toast.success('Budget caps & CEO targets saved to PostgreSQL!');
  };

  const handleSyncAll = async () => {
    setSyncSuccessMsg(null);
    try {
      await Promise.all([
        fetchBillsFromDb(),
        fetchTrackerFromDb(),
        fetchGamesFromDb(),
      ]);
      setSyncSuccessMsg('All modules successfully synced with PostgreSQL (ledger_reel_db)!');
      setTimeout(() => setSyncSuccessMsg(null), 4000);
    } catch {
      setSyncSuccessMsg('Sync completed with local cached state.');
    }
  };

  const exportAllData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: '2.0.0',
      database: 'ledger_reel_db',
      trackerLib,
      notesTracker,
      gamesLib,
      gamesPurchases,
      gamesPlayLog,
      gamesComingSoon,
      notesGames,
      billsServices,
      billsLog,
      billsCustomReminders,
      gamesCustomReminders,
      offersList,
      masterData,
      theme,
      currency,
      dateFormat,
      itemsPerPage,
      notifPrefs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledger-reel-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportBillsCsv = () => {
    const headers = ['ID', 'Service', 'Month', 'Amount', 'Status', 'Date', 'PaymentMethod', 'NextRenewal'];
    const rows = billsLog.map((b) => [
      b.id,
      `"${b.service.replace(/"/g, '""')}"`,
      b.month,
      b.amount,
      b.status,
      b.date,
      b.paymentMethod || 'UPI',
      b.nextRenewal || '',
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledger-reel-bills-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportTrackerCsv = () => {
    const headers = ['ID', 'Title', 'Type', 'Format', 'Industry', 'Language', 'Status', 'Rating', 'ReleaseYear'];
    const rows = trackerLib.map((t) => [
      t.id,
      `"${t.title.replace(/"/g, '""')}"`,
      t.type,
      t.format || '',
      t.industry || '',
      t.language || '',
      t.status,
      t.rating || '',
      t.releaseYear || '',
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledger-reel-tracker-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        importAllData(data);
        alert('Import successful! Data restored into application state.');
      } catch (err) {
        alert('Could not read file. Ensure it is a valid JSON export from Ledger & Reel.');
      }
    };
    reader.readAsText(file);
    input.value = '';
  };

  return (
    <div className="page">
      <PageHead
        title="Settings &amp; System Configuration"
        subtitle="Manage database connectivity, visual theme, currencies, data backups, and alert preferences"
      />

      {/* PostgreSQL Database Health Center */}
      <div className="section-label">🐘 PostgreSQL Database Engine &amp; Health</div>
      <div
        className="chart-card"
        style={{
          marginBottom: 20,
          border: dbConnected ? '1px solid rgba(34, 197, 94, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)',
          background: dbConnected ? 'rgba(34, 197, 94, 0.03)' : 'rgba(239, 68, 68, 0.03)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: '50%',
                backgroundColor: dbConnected ? '#22c55e' : '#ef4444',
                boxShadow: dbConnected ? '0 0 10px rgba(34, 197, 94, 0.8)' : '0 0 10px rgba(239, 68, 68, 0.8)',
              }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, color: dbConnected ? '#15803d' : '#b91c1c' }}>
                {dbConnected ? 'PostgreSQL Connected (pgAdmin 4 · Production)' : 'PostgreSQL Offline (Cached Mode)'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                Host: <code>localhost:5432</code> · DB: <code>ledger_reel_db</code> · Schema: <code>public</code> · Engine: <code>SQLAlchemy 2.0</code>
              </div>
            </div>
          </div>

          <button
            className="mini-btn"
            onClick={handleSyncAll}
            disabled={isSyncing}
            style={{ padding: '8px 16px', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
          >
            {isSyncing ? 'Synchronizing...' : '🔄 Sync Entire App with DB'}
          </button>
        </div>

        {syncSuccessMsg && (
          <div style={{ marginTop: 12, padding: '8px 12px', borderRadius: 6, background: 'rgba(34,197,94,0.1)', color: '#15803d', fontSize: 12.5, fontWeight: 600 }}>
            ✓ {syncSuccessMsg}
          </div>
        )}

        <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)', fontSize: 12.5, color: 'var(--muted)', display: 'flex', gap: 20, flexWrap: 'wrap' }}>
          <span>📦 Services: <strong>{billsServices.length}</strong></span>
          <span>📋 Payments Logged: <strong>{billsLog.length}</strong></span>
          <span>🎬 Catalog Titles: <strong>{trackerLib.length}</strong></span>
          <span>🎮 Games: <strong>{gamesLib.length}</strong></span>
          <span>⏰ Active Reminders: <strong>{billsCustomReminders.length + gamesCustomReminders.length}</strong></span>
          <span>🕒 Last Sync: <strong>{dbStats.lastSynced || 'Active'}</strong></span>
        </div>
      </div>

      {/* Supabase Cloud Backup & Restore */}
      <div className="section-label">☁️ Supabase Cloud Backup (Off-Device Safety Net)</div>
      <div
        className="chart-card"
        style={{
          marginBottom: 20,
          border: supaStatus?.online ? '1px solid rgba(59, 130, 246, 0.35)' : '1px solid var(--border)',
          background: supaStatus?.online ? 'rgba(59, 130, 246, 0.03)' : undefined,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: '50%',
                backgroundColor: supaStatus?.online ? '#3b82f6' : '#9ca3af',
                boxShadow: supaStatus?.online ? '0 0 10px rgba(59, 130, 246, 0.7)' : 'none',
              }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>
                {supaStatus?.online
                  ? 'Supabase Connected (Backup Ready · RLS Locked)'
                  : supaStatus?.configured
                  ? 'Supabase Offline (Check internet or restore paused project)'
                  : 'Supabase Not Connected'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                {supaStatus?.lastBackupAt ? (
                  <>
                    Last backup:{' '}
                    <strong>{new Date(supaStatus.lastBackupAt).toLocaleString()}</strong> ·{' '}
                    <strong>{supaStatus.tableCount}</strong> tables ·{' '}
                    <strong>{supaStatus.totalRows}</strong> rows
                  </>
                ) : (
                  supaStatus?.message || 'Local pgAdmin stays primary; Supabase keeps your encrypted cloud copy.'
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className="btn-add"
              onClick={handleSupabaseBackup}
              disabled={supaLoading || supaRestoring || !supaStatus?.configured}
              style={{ padding: '8px 16px', fontSize: 13 }}
            >
              {supaLoading ? 'Backing up...' : '☁️ Backup to Supabase'}
            </button>
            <button
              className="mini-btn"
              onClick={handleSupabaseRestore}
              disabled={supaLoading || supaRestoring || !supaStatus?.online || !supaStatus?.lastBackupAt}
              style={{ padding: '8px 14px', fontSize: 13, fontWeight: 600 }}
              title="Overwrite local PostgreSQL with your latest Supabase backup"
            >
              {supaRestoring ? 'Restoring...' : '↩ Restore'}
            </button>
            <button
              className="mini-btn"
              onClick={fetchSupabaseStatus}
              disabled={supaLoading || supaRestoring}
              style={{ padding: '8px 12px', fontSize: 13 }}
              title="Refresh backup status"
            >
              ↻
            </button>
          </div>
        </div>

        {supaMsg && (
          <div
            style={{
              marginTop: 12,
              padding: '8px 12px',
              borderRadius: 6,
              background: supaMsg.type === 'ok' ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
              color: supaMsg.type === 'ok' ? '#15803d' : '#b91c1c',
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            {supaMsg.type === 'ok' ? '✓ ' : '⚠ '}
            {supaMsg.text}
          </div>
        )}

        <div style={{ marginTop: 12, fontSize: 12, color: 'var(--muted)' }}>
          Tip: Free-tier Supabase projects pause after 7 days of inactivity (data stays safe). Click{' '}
          <strong>Backup to Supabase</strong> once a week — or double-click <code>full-stack\backup_to_supabase.bat</code> — to keep it active.
        </div>
      </div>

      {/* Appearance & Themes */}
      <div className="section-label">🎨 Appearance &amp; Color Scheme</div>
      <div className="chart-card" style={{ marginBottom: 20 }}>
        <p className="sub" style={{ marginBottom: 12 }}>
          Choose your interface theme. Updates color palettes, backgrounds, card surfaces, and accents dynamically.
        </p>
        <div className="filter-row" style={{ marginBottom: 0 }}>
          {THEME_OPTIONS.map((t) => (
            <button
              key={t.key}
              className={`chip ${theme === t.key ? 'active' : ''}`}
              onClick={() => setTheme(t.key)}
              style={{ fontSize: 13, padding: '6px 14px' }}
            >
              {theme === t.key ? '✓ ' : ''}{t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Regional Formatting & Preferences */}
      <div className="section-label">🌐 Regional &amp; Formatting Preferences</div>
      <div className="chart-card" style={{ marginBottom: 20 }}>
        <div className="mrow2" style={{ marginBottom: 12 }}>
          <div className="mfield">
            <label>Currency Format</label>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>
          </div>

          <div className="mfield">
            <label>Date Format</label>
            <select value={dateFormat} onChange={(e) => setDateFormat(e.target.value)}>
              {DATE_FORMAT_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mfield" style={{ marginBottom: 0, maxWidth: 320 }}>
          <label>Default Items Per Page (Tables)</label>
          <select value={itemsPerPage} onChange={(e) => setItemsPerPage(parseInt(e.target.value))}>
            {[10, 25, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n} items per page
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Budget Caps & CEO Targets */}
      <div className="section-label">🎯 Budget Caps &amp; Executive Targets (PostgreSQL Synced)</div>
      <div className="chart-card" style={{ marginBottom: 20 }}>
        <p className="sub" style={{ marginBottom: 14 }}>
          Configure your monthly spending ceilings per category and yearly CEO targets. Live progress bars appear on Home, Bills, Gaming, and Reports.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 16 }}>
          {(['OTT', 'Recharges', 'Utilities', 'Gaming'] as const).map((cat) => (
            <div className="mfield" key={cat} style={{ margin: 0 }}>
              <label>{cat} Monthly Cap</label>
              <input
                type="number"
                min={0}
                value={draftCaps.monthly[cat]}
                onChange={(e) =>
                  setDraftCaps({
                    ...draftCaps,
                    monthly: { ...draftCaps.monthly, [cat]: Math.max(0, Number(e.target.value) || 0) },
                  })
                }
              />
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 14 }}>
          <div className="mfield" style={{ margin: 0 }}>
            <label>Annual Outflow Ceiling</label>
            <input
              type="number"
              min={0}
              value={draftGoals.annualOutflowCap}
              onChange={(e) =>
                setDraftGoals({ ...draftGoals, annualOutflowCap: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </div>
          <div className="mfield" style={{ margin: 0 }}>
            <label>Max Active OTTs</label>
            <input
              type="number"
              min={1}
              value={draftGoals.maxActiveOtt}
              onChange={(e) =>
                setDraftGoals({ ...draftGoals, maxActiveOtt: Math.max(1, Number(e.target.value) || 1) })
              }
            />
          </div>
          <div className="mfield" style={{ margin: 0 }}>
            <label>Max Games Bought / Year</label>
            <input
              type="number"
              min={1}
              value={draftGoals.maxGamesPerYear}
              onChange={(e) =>
                setDraftGoals({ ...draftGoals, maxGamesPerYear: Math.max(1, Number(e.target.value) || 1) })
              }
            />
          </div>
          <div className="mfield" style={{ margin: 0 }}>
            <label>Target Watchlist Clear %</label>
            <input
              type="number"
              min={1}
              max={100}
              value={draftGoals.targetBacklogClearPct}
              onChange={(e) =>
                setDraftGoals({
                  ...draftGoals,
                  targetBacklogClearPct: Math.min(100, Math.max(1, Number(e.target.value) || 1)),
                })
              }
            />
          </div>
        </div>

        <button className="btn-primary" onClick={handleSaveBudgetsAndGoals} style={{ padding: '8px 16px', fontSize: 13 }}>
          💾 Save Budgets &amp; CEO Targets
        </button>
      </div>

      {/* Data Hygiene & Integrity Audit */}
      <div className="section-label">🩺 Data Hygiene &amp; Integrity Audit</div>
      <div className="chart-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 15 }}>Cross-Module Data Health Score</h3>
            <p className="sub" style={{ margin: '2px 0 0' }}>
              Checks missing completion dates, unlinked bill names, overdue renewals, and unpriced games
            </p>
          </div>
          <span
            className={`badge ${hygieneReport.scorePct >= 90 ? 'success' : hygieneReport.scorePct >= 75 ? 'warn' : 'danger'}`}
            style={{ fontSize: 13, padding: '4px 10px', fontWeight: 800 }}
          >
            {hygieneReport.scorePct}% Clean
          </span>
        </div>

        {hygieneReport.issues.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {hygieneReport.issues.map((issue) => (
              <div
                key={issue.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  borderLeft: `4px solid ${
                    issue.severity === 'high' ? '#ef4444' : issue.severity === 'medium' ? '#f59e0b' : '#3b82f6'
                  }`,
                }}
              >
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>
                    [{issue.module}] {issue.title}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{issue.detail}</div>
                </div>
                <button
                  className="mini-btn"
                  style={{ padding: '5px 10px', fontSize: 12, whiteSpace: 'nowrap' }}
                  onClick={() => navigate(issue.route)}
                >
                  Open →
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: 13, color: '#10b981', fontWeight: 600 }}>
            ✅ Zero integrity issues detected across Bills, Tracker, and Games!
          </div>
        )}
      </div>

      {/* Notification Rules & Alert Channels */}
      <div className="section-label">🔔 Notification Channels &amp; Urgency Rules</div>
      <div className="chart-card" style={{ marginBottom: 20 }}>
        <div className="mfield" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <input
            type="checkbox"
            checked={notifPrefs.enabled}
            onChange={() => toggleNotifPref('enabled')}
            style={{ width: 'auto', transform: 'scale(1.2)' }}
          />
          <label style={{ margin: 0, fontWeight: 700, fontSize: 14 }}>Enable Notification System &amp; Bell Alerts</label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12, paddingLeft: 24 }}>
          <div className="mfield" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
            <input
              type="checkbox"
              checked={notifPrefs.bills}
              onChange={() => toggleNotifPref('bills')}
              style={{ width: 'auto' }}
            />
            <label style={{ margin: 0 }}>Bill Overdue &amp; Price Change Alerts</label>
          </div>

          <div className="mfield" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
            <input
              type="checkbox"
              checked={notifPrefs.renewals}
              onChange={() => toggleNotifPref('renewals')}
              style={{ width: 'auto' }}
            />
            <label style={{ margin: 0 }}>Upcoming Renewal Reminders (&le; 3 Days)</label>
          </div>

          <div className="mfield" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
            <input
              type="checkbox"
              checked={notifPrefs.releases}
              onChange={() => toggleNotifPref('releases')}
              style={{ width: 'auto' }}
            />
            <label style={{ margin: 0 }}>Game Release Windows &amp; Radar Alarms</label>
          </div>

          <div className="mfield" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
            <input
              type="checkbox"
              checked={notifPrefs.offers}
              onChange={() => toggleNotifPref('offers')}
              style={{ width: 'auto' }}
            />
            <label style={{ margin: 0 }}>Special Offers, Sales &amp; Bundles</label>
          </div>
        </div>
      </div>

      {/* Data Management & Export/Import */}
      <div className="section-label">💾 Data Management, Backups &amp; Exports</div>
      <div className="chart-card" style={{ marginBottom: 20 }}>
        <h3>Full Database Backup &amp; Excel CSV Exports</h3>
        <p className="sub" style={{ marginBottom: 16 }}>
          Export full JSON archives for cold storage, or export CSV spreadsheets compatible with Microsoft Excel and Google Sheets.
        </p>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn-add" onClick={exportAllData}>
            📥 Export Full Backup (.json)
          </button>
          <button className="btn-ghost" onClick={exportBillsCsv}>
            📊 Export Bills (.csv)
          </button>
          <button className="btn-ghost" onClick={exportTrackerCsv}>
            🎬 Export Catalog (.csv)
          </button>
          <button className="btn-ghost" onClick={() => fileInputRef.current?.click()}>
            📤 Restore Backup (.json)
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          style={{ display: 'none' }}
          onChange={(e) => handleImportFile(e.target)}
        />
      </div>

      {/* About & System Telemetry */}
      <div className="section-label">ℹ️ System Information</div>
      <StatList
        rows={[
          ['Application', 'Ledger & Reel — Personal Media & Expenditure Tracker'],
          ['Version', '2.0.0 Production'],
          ['Backend Architecture', 'Flask REST API + PostgreSQL 17 (pgAdmin 4) + SQLAlchemy ORM'],
          ['Frontend Stack', 'React 18 + TypeScript + Vite + Zustand Store'],
        ]}
      />

      <div className="section-label" style={{ marginTop: 20 }}>
        ⌨️ Keyboard Shortcuts
      </div>
      <StatList
        rows={[
          ['Ctrl/Cmd + N', 'Open Quick Add Title modal'],
          ['Ctrl/Cmd + F', 'Focus global search input in header'],
          ['Esc', 'Close any open drawer, modal or popover'],
        ]}
      />
    </div>
  );
}
