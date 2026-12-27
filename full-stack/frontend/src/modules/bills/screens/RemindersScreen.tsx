import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAppStore, formatMoney, formatDateShort } from '@data/store/useAppStore';
import { EmptyState } from '@components/common/CommonUI';
import { ROUTES } from '@app/router/routes';
import { computeCashflowForecast } from '@utils/executiveInsights';

function daysLeftLabel(dateStr: string) {
  if (!dateStr) return { text: 'No date set', days: 9999, isOverdue: false, isToday: false, isUrgent: false };
  const target = new Date(dateStr + (dateStr.length <= 10 ? 'T00:00:00' : '')).getTime();
  const today = new Date(new Date().toDateString()).getTime();
  const days = Math.round((target - today) / 86400000);

  if (days < 0) {
    return {
      text: `${Math.abs(days)}d overdue`,
      days,
      isOverdue: true,
      isToday: false,
      isUrgent: true,
    };
  }
  if (days === 0) {
    return {
      text: 'Due Today',
      days: 0,
      isOverdue: false,
      isToday: true,
      isUrgent: true,
    };
  }
  return {
    text: `${days}d left`,
    days,
    isOverdue: false,
    isToday: false,
    isUrgent: days <= 7,
  };
}

export function RemindersScreen() {
  const navigate = useNavigate();
  const {
    billsServices,
    gamesLib,
    billsCustomReminders,
    deleteBillReminder,
    logPayment,
    currency,
    dateFormat,
    openModal,
    fetchBillsFromDb,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<'All' | 'Overdue' | 'Week' | 'Month' | 'Custom'>('All');
  const [search, setSearch] = useState('');
  const [rollingId, setRollingId] = useState<string | null>(null);

  const cashflow = useMemo(
    () => computeCashflowForecast(billsServices, gamesLib),
    [billsServices, gamesLib]
  );

  const handleOneClickPaidAndRoll = async (svc: { id: string | number; name: string; cost: number; cycle: string; category: string }) => {
    const now = new Date();
    const payDate = now.toISOString().slice(0, 10);
    const monthName = now.toLocaleDateString('en-US', { month: 'long' });
    setRollingId(String(svc.id));
    try {
      await logPayment({
        service: svc.name,
        month: monthName,
        amount: svc.cost,
        status: 'Paid',
        date: payDate,
        paymentMethod: svc.category === 'OTT' ? 'Auto-debit' : 'UPI',
        cycle: svc.cycle,
        serviceStatus: 'Active',
        remark: 'Quick 1-Click Paid & Roll',
      });
      toast.success(`${svc.name} marked Paid (${formatMoney(svc.cost, currency)}) & next renewal rolled forward!`);
    } finally {
      setRollingId(null);
    }
  };

  useEffect(() => {
    fetchBillsFromDb();
  }, [fetchBillsFromDb]);

  // Normalized Automatic Service Reminders
  const serviceReminders = useMemo(() => {
    return billsServices.map((s) => {
      const dueStr = s.nextRenewal || s.renewalDate || '';
      const timing = daysLeftLabel(dueStr);
      return {
        id: s.id || s.name,
        name: s.name,
        category: s.category || 'Subscription',
        cost: Number(s.cost) || 0,
        cycle: s.cycle || 'Monthly',
        dueStr,
        timing,
        source: 'auto' as const,
        status: s.status || 'Active',
      };
    });
  }, [billsServices]);

  // Normalized Custom Reminders
  const customReminders = useMemo(() => {
    return billsCustomReminders.map((r, i) => {
      const timing = daysLeftLabel(r.date);
      return {
        id: `custom-${i}`,
        title: r.title,
        note: r.note,
        date: r.date,
        timing,
        source: 'custom' as const,
        idx: i,
      };
    });
  }, [billsCustomReminders]);

  // Urgency Counts & Financial Impact
  const overdueItems = serviceReminders.filter((s) => s.dueStr && s.timing.isOverdue);
  const overdueAmount = overdueItems.reduce((acc, s) => acc + s.cost, 0);

  const dueThisWeekItems = serviceReminders.filter((s) => s.dueStr && s.timing.days >= 0 && s.timing.days <= 7);
  const dueThisWeekAmount = dueThisWeekItems.reduce((acc, s) => acc + s.cost, 0);

  const dueThisMonthItems = serviceReminders.filter((s) => s.dueStr && s.timing.days >= 0 && s.timing.days <= 30);
  const dueThisMonthAmount = dueThisMonthItems.reduce((acc, s) => acc + s.cost, 0);

  const totalUpcomingOutflow = serviceReminders
    .filter((s) => s.dueStr && s.timing.days >= 0 && s.timing.days <= 60)
    .reduce((acc, s) => acc + s.cost, 0);

  // Tab Filtering
  const filteredServices = serviceReminders
    .filter((s) => {
      if (!search) return true;
      return s.name.toLowerCase().includes(search.toLowerCase()) || s.category.toLowerCase().includes(search.toLowerCase());
    })
    .filter((s) => {
      if (activeTab === 'Overdue') return s.timing.isOverdue || s.timing.isToday;
      if (activeTab === 'Week') return s.timing.days >= 0 && s.timing.days <= 7;
      if (activeTab === 'Month') return s.timing.days >= 0 && s.timing.days <= 30;
      if (activeTab === 'Custom') return false;
      return true;
    })
    .sort((a, b) => a.timing.days - b.timing.days);

  const filteredCustom = customReminders
    .filter((r) => {
      if (!search) return true;
      return r.title.toLowerCase().includes(search.toLowerCase()) || (r.note && r.note.toLowerCase().includes(search.toLowerCase()));
    })
    .filter(() => activeTab === 'All' || activeTab === 'Custom')
    .sort((a, b) => a.timing.days - b.timing.days);

  const totalFilteredCount = filteredServices.length + (activeTab !== 'Overdue' && activeTab !== 'Week' && activeTab !== 'Month' ? filteredCustom.length : 0);

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="page">
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
            🔔 Bill Reminders &amp; Due Dates
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 13 }}>
            Urgent subscription renewals, recharge countdowns &amp; scheduled bill alerts
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            className="mini-btn"
            style={{ padding: '6px 12px', fontSize: 13 }}
            onClick={() => fetchBillsFromDb()}
            title="Reload from PostgreSQL"
          >
            ↻ Sync DB
          </button>
          <button
            className="btn-primary"
            style={{ padding: '6px 16px', fontSize: 13, fontWeight: 700 }}
            onClick={() => openModal('addReminder', { kind: 'bills' })}
          >
            + Add Reminder
          </button>
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', marginBottom: 20 }}>
        <div
          className="kpi-card"
          style={{ cursor: 'pointer', borderLeft: overdueItems.length > 0 ? '3px solid #ef4444' : undefined }}
          onClick={() => setActiveTab('Overdue')}
        >
          <div className="kpi-label">🚨 Overdue / Today</div>
          <div className="kpi-val mono" style={{ color: overdueItems.length > 0 ? '#ef4444' : 'inherit' }}>
            {overdueItems.length}
          </div>
          <div className="kpi-sub" style={{ color: overdueItems.length > 0 ? '#ef4444' : 'var(--muted)' }}>
            {overdueItems.length > 0 ? `${formatMoney(overdueAmount, currency)} pending` : 'All caught up'}
          </div>
        </div>

        <div
          className="kpi-card"
          style={{ cursor: 'pointer', borderLeft: dueThisWeekItems.length > 0 ? '3px solid #f59e0b' : undefined }}
          onClick={() => setActiveTab('Week')}
        >
          <div className="kpi-label">⚡ Due in Next 7 Days</div>
          <div className="kpi-val mono" style={{ color: dueThisWeekItems.length > 0 ? '#f59e0b' : 'inherit' }}>
            {dueThisWeekItems.length}
          </div>
          <div className="kpi-sub">
            {dueThisWeekItems.length > 0 ? formatMoney(dueThisWeekAmount, currency) : 'No urgent dues'}
          </div>
        </div>

        <div
          className="kpi-card"
          style={{ cursor: 'pointer' }}
          onClick={() => setActiveTab('Month')}
        >
          <div className="kpi-label">📅 Due in 30 Days</div>
          <div className="kpi-val mono">{dueThisMonthItems.length}</div>
          <div className="kpi-sub">
            {formatMoney(dueThisMonthAmount, currency)} estimated
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">💰 60-Day Cash Outflow</div>
          <div className="kpi-val mono" style={{ color: 'var(--accent)' }}>
            {formatMoney(totalUpcomingOutflow, currency)}
          </div>
          <div className="kpi-sub">{serviceReminders.length} tracked services</div>
        </div>
      </div>

      {/* 30 / 60 / 90-DAY COMMITTED VS DISCRETIONARY CASHFLOW FORECAST */}
      <div
        className="chart-card"
        style={{
          marginBottom: 20,
          borderLeft: '4px solid #6366F1',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
              💳 30 / 60 / 90-Day Committed vs. Discretionary Cashflow
            </h3>
            <p className="sub" style={{ margin: '2px 0 0' }}>
              Separates fixed Must-Pay bills (Utilities &amp; Recharges) from Optional OTT subscriptions &amp; Radar wishlist games
            </p>
          </div>
          {cashflow.radarCount > 0 && (
            <span className="badge neutral" style={{ fontSize: 11.5 }}>
              🎯 Game Radar Pipeline: {formatMoney(cashflow.radarPipelineTotal, currency)} ({cashflow.radarCount} games)
            </span>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
          {[cashflow.w30, cashflow.w60, cashflow.w90].map((w) => (
            <div
              key={w.days}
              style={{
                padding: '12px 14px',
                borderRadius: 10,
                background: 'rgba(255,255,255,0.025)',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--muted)' }}>NEXT {w.days} DAYS</span>
                <span className="badge neutral" style={{ fontSize: 10.5 }}>{w.items.length} dues</span>
              </div>
              <div className="mono" style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)', marginTop: 4 }}>
                {formatMoney(w.totalBills, currency)}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 6, display: 'flex', justifyContent: 'space-between' }}>
                <span>🔒 Committed: <strong style={{ color: '#10b981' }}>{formatMoney(w.committed, currency)}</strong></span>
                <span>🎬 Optional OTT: <strong style={{ color: '#f59e0b' }}>{formatMoney(w.discretionary, currency)}</strong></span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FILTER TABS & SEARCH */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div className="tabs" style={{ margin: 0 }}>
          <button
            className={`tab ${activeTab === 'All' ? 'active' : ''}`}
            onClick={() => setActiveTab('All')}
          >
            All Dues ({serviceReminders.length + customReminders.length})
          </button>
          <button
            className={`tab ${activeTab === 'Overdue' ? 'active' : ''}`}
            onClick={() => setActiveTab('Overdue')}
          >
            🚨 Overdue ({overdueItems.length})
          </button>
          <button
            className={`tab ${activeTab === 'Week' ? 'active' : ''}`}
            onClick={() => setActiveTab('Week')}
          >
            ⚡ Next 7 Days ({dueThisWeekItems.length})
          </button>
          <button
            className={`tab ${activeTab === 'Month' ? 'active' : ''}`}
            onClick={() => setActiveTab('Month')}
          >
            📅 Next 30 Days ({dueThisMonthItems.length})
          </button>
          <button
            className={`tab ${activeTab === 'Custom' ? 'active' : ''}`}
            onClick={() => setActiveTab('Custom')}
          >
            🏷️ Custom Alarms ({customReminders.length})
          </button>
        </div>

        <div style={{ minWidth: 220 }}>
          <input
            className="search"
            style={{ marginBottom: 0 }}
            placeholder="Search service or bill..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* SECTION 1: SERVICE RENEWALS & BILL DUE DATES */}
      {activeTab !== 'Custom' && (
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <span style={{ fontSize: 16 }}>⚡</span>
            <span style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: 0.5 }}>
              Active Subscriptions &amp; Recharge Schedules
            </span>
            <span className="badge neutral" style={{ fontSize: 11 }}>{filteredServices.length} Services</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredServices.length > 0 ? (
              filteredServices.map((s) => {
                const isOverdue = s.timing.isOverdue;
                const isToday = s.timing.isToday;
                const isWeek = s.timing.days > 0 && s.timing.days <= 7;

                return (
                  <div
                    key={s.id}
                    style={{
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderLeft: isOverdue
                        ? '4px solid #ef4444'
                        : isToday
                        ? '4px solid #f59e0b'
                        : isWeek
                        ? '4px solid #3b82f6'
                        : '4px solid var(--border)',
                      borderRadius: 12,
                      padding: '14px 18px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span
                          style={{ fontWeight: 800, fontSize: 15, color: 'var(--text)', cursor: 'pointer' }}
                          onClick={() => navigate(ROUTES.billsServiceDetail.replace(':id', s.name))}
                        >
                          {s.name}
                        </span>
                        <span className="badge neutral" style={{ fontSize: 11 }}>{s.category}</span>
                        <span className="badge neutral" style={{ fontSize: 11 }}>{s.cycle}</span>
                        {isOverdue && (
                          <span className="badge danger" style={{ fontSize: 11 }}>
                            🚨 Overdue
                          </span>
                        )}
                        {isToday && (
                          <span className="badge warn" style={{ fontSize: 11 }}>
                            ⚠️ Due Today
                          </span>
                        )}
                        {isWeek && (
                          <span className="badge" style={{ fontSize: 11, background: 'rgba(59, 130, 246, 0.12)', color: '#3b82f6' }}>
                            ⚡ In {s.timing.days}d
                          </span>
                        )}
                      </div>

                      <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span>
                          Amount: <strong style={{ color: 'var(--text)' }}>{formatMoney(s.cost, currency)}</strong>
                        </span>
                        <span>·</span>
                        <span className="mono">
                          Due Date: <strong>{s.dueStr ? formatDateShort(s.dueStr, dateFormat) : 'Pending Schedule'}</strong> ({s.timing.text})
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        className="mini-btn"
                        style={{
                          padding: '6px 12px',
                          fontSize: 12,
                          fontWeight: 700,
                          background: 'rgba(16, 185, 129, 0.14)',
                          color: '#10b981',
                          border: '1px solid rgba(16, 185, 129, 0.35)',
                        }}
                        disabled={rollingId === String(s.id)}
                        onClick={() => handleOneClickPaidAndRoll(s)}
                        title={`1-Click: Log ${formatMoney(s.cost, currency)} paid today & roll next renewal`}
                      >
                        {rollingId === String(s.id) ? 'Rolling...' : '⚡ 1-Click Paid & Roll'}
                      </button>
                      <button
                        className="btn-primary"
                        style={{
                          padding: '6px 14px',
                          fontSize: 12.5,
                          fontWeight: 700,
                          background: isOverdue ? '#ef4444' : isToday ? '#f59e0b' : 'var(--accent)',
                          color: '#fff',
                        }}
                        onClick={() =>
                          openModal('logPayment', {
                            prefillService: s.name,
                            prefillDate: todayStr,
                          })
                        }
                      >
                        💳 Custom Log
                      </button>
                      <button
                        className="mini-btn"
                        style={{ padding: '6px 10px', fontSize: 12 }}
                        onClick={() => navigate(ROUTES.billsServiceDetail.replace(':id', s.name))}
                        title="View service invoice history"
                      >
                        History →
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 24,
                  textAlign: 'center',
                  color: 'var(--muted)',
                  fontSize: 13,
                }}
              >
                No service renewals found under this filter.
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 2: CUSTOM ALARMS & NOTES */}
      {(activeTab === 'All' || activeTab === 'Custom') && (
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <span style={{ fontSize: 16 }}>🏷️</span>
            <span style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: 0.5 }}>
              Custom Personal Reminders &amp; Notes
            </span>
            <span className="badge neutral" style={{ fontSize: 11 }}>{filteredCustom.length} Custom</span>
          </div>

          <div className="table-card">
            {filteredCustom.length > 0 ? (
              filteredCustom.map((r) => {
                const isOverdue = r.timing.isOverdue;
                const isToday = r.timing.isToday;

                return (
                  <div className="wl-row" key={r.id} style={{ padding: '14px 18px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ fontSize: 20 }}>🔔</span>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontWeight: 700, fontSize: 14 }}>{r.title}</span>
                          {isOverdue && <span className="badge danger" style={{ fontSize: 10.5 }}>Overdue</span>}
                          {isToday && <span className="badge warn" style={{ fontSize: 10.5 }}>Today</span>}
                        </div>
                        {r.note && <div className="wl-meta" style={{ marginTop: 2 }}>{r.note}</div>}
                      </div>
                    </div>

                    <div className="wl-actions" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span
                        className="mono"
                        style={{
                          fontWeight: 700,
                          fontSize: 12.5,
                          color: isOverdue ? 'var(--danger)' : isToday ? '#f59e0b' : 'var(--muted)',
                        }}
                      >
                        {formatDateShort(r.date, dateFormat)} · {r.timing.text}
                      </span>
                      <button
                        className="mini-btn"
                        style={{ color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                        onClick={() => deleteBillReminder(r.idx)}
                        title="Delete reminder"
                      >
                        ✕ Delete
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <EmptyState
                icon="🔔"
                heading="No custom bill reminders"
                sub="Click '+ Add Reminder' to set personal reminders, plan changes, or renewal alarms."
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
