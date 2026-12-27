import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useAppStore,
  formatMoney,
  formatDateShort,
  BILL_CATEGORIES,
  colorAt,
} from '@data/store/useAppStore';
import { PageHead, ChartCard, StatList, InsightCard } from '@components/common/CommonUI';
import { LineChart, PieChart } from '@components/charts/Charts';
import { ROUTES } from '@app/router/routes';
import { computeBudgetProgress, computeSubscriptionAndGamingRoi } from '@utils/executiveInsights';

export const BILLS_YEARS = ['2026', '2027', '2028', '2029', '2030', '2031'];

export function getBillsYearData(
  billsServices: ReturnType<typeof useAppStore.getState>['billsServices'],
  billsLog?: ReturnType<typeof useAppStore.getState>['billsLog'],
) {
  const services: Record<string, Record<string, number | null>> = {};

  const actual2026: Record<string, number> = {};
  if (billsLog) {
    billsLog.forEach((b) => {
      if (b.date && b.date.startsWith('2026')) {
        actual2026[b.service] = (actual2026[b.service] || 0) + b.amount;
      }
    });
  }

  billsServices.forEach((s) => {
    services[s.name] = {
      '2026': actual2026[s.name] !== undefined ? Math.round(actual2026[s.name]) : 0,
    };
  });

  const categories: Record<string, Record<string, number | null>> = {};
  BILL_CATEGORIES.forEach((c) => {
    categories[c] = {};
    const svcInCat = billsServices.filter((s) => s.category === c);
    const vals = svcInCat.map((s) => services[s.name]?.['2026']).filter((v): v is number => v != null);
    categories[c]['2026'] = vals.length ? vals.reduce((a, b) => a + b, 0) : null;
  });

  const overall: Record<string, number | null> = {};
  const vals = BILL_CATEGORIES.map((c) => categories[c]?.['2026']).filter((v): v is number => v != null);
  overall['2026'] = vals.length ? vals.reduce((a, b) => a + b, 0) : null;

  return { services, categories, overall };
}

export function BillsDashboardScreen() {
  const navigate = useNavigate();
  const {
    billsServices,
    billsLog,
    gamesLib,
    gamesPurchases,
    trackerLib,
    budgetCaps,
    currency,
    dateFormat,
    dbConnected,
    fetchBillsFromDb,
  } = useAppStore();
  const [selectedYear, setSelectedYear] = useState('2026');

  useEffect(() => {
    fetchBillsFromDb();
  }, []);

  const availableYears = React.useMemo(() => {
    const s = new Set<string>(['2026']);
    billsLog.forEach((b) => {
      if (b.date && /^\d{4}/.test(b.date)) s.add(b.date.slice(0, 4));
    });
    return Array.from(s).sort((a, b) => b.localeCompare(a));
  }, [billsLog]);

  const yd = getBillsYearData(billsServices, billsLog);
  const yearLogs = billsLog.filter((b) => b.date && b.date.startsWith(selectedYear));
  const totalYearLogged = yearLogs.reduce((s, b) => s + b.amount, 0);
  const thisYear = totalYearLogged > 0 ? totalYearLogged : (selectedYear === '2026' ? (yd.overall['2026'] || 0) : 0);

  // Monthly spend map (for selectedYear)
  const map: Record<string, number> = {};
  yearLogs.forEach((b) => {
    const d = new Date(b.date + (b.date.length <= 10 ? 'T00:00:00' : ''));
    if (!isNaN(d.getTime())) {
      const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      map[key] = (map[key] || 0) + b.amount;
    }
  });
  const keys = Object.keys(map).sort();
  const monthLabels = keys.map((k) => {
    const parts = k.split('-');
    return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, 1).toLocaleDateString('en-US', { month: 'short' });
  });
  const monthlyValues = keys.map((k) => Math.round(map[k]));

  // Find current / latest active month spending dynamically
  const nowYm = new Date().toISOString().slice(0, 7);
  const activeYm = yearLogs.some((b) => b.date.startsWith(nowYm))
    ? nowYm
    : (keys[keys.length - 1] || `${selectedYear}-${String(new Date().getMonth() + 1).padStart(2, '0')}`);
  const activeYmParts = activeYm.split('-');
  const activeMonthLabel =
    activeYmParts.length === 2
      ? new Date(parseInt(activeYmParts[0], 10), parseInt(activeYmParts[1], 10) - 1, 1).toLocaleDateString('en-US', {
          month: 'short',
          year: 'numeric',
        })
      : selectedYear;

  const currentMonthLogs = yearLogs.filter((b) => b.date && b.date.startsWith(activeYm));
  const currentMonthPaid = currentMonthLogs.reduce((s, b) => s + b.amount, 0);
  const currentMonthServices =
    currentMonthLogs.length > 0
      ? Array.from(new Set(currentMonthLogs.map((b) => b.service))).join(' + ')
      : 'No bills logged yet';

  const normKey = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  // Compute actuals per service from real payment logs in selectedYear
  const actualByService: Record<string, number> = {};
  yearLogs.forEach((b) => {
    const k = normKey(b.service);
    actualByService[k] = (actualByService[k] || 0) + b.amount;
  });

  // Highest OTT Platform
  const ottServices = billsServices.filter((s) => s.category === 'OTT');
  let highestOTT = { name: ottServices[0]?.name || 'None', amount: 0 };
  ottServices.forEach((s) => {
    const amt = actualByService[normKey(s.name)] || 0;
    if (amt > highestOTT.amount) {
      highestOTT = { name: s.name, amount: amt };
    }
  });

  // Highest Recharge / Bill Service
  const nonOttServices = billsServices.filter((s) => s.category !== 'OTT');
  let highestBill = { name: nonOttServices[0]?.name || 'None', amount: 0 };
  nonOttServices.forEach((s) => {
    const amt = actualByService[normKey(s.name)] || 0;
    if (amt > highestBill.amount) {
      highestBill = { name: s.name, amount: amt };
    }
  });

  // Highest spending month
  let highestMonthName = 'No payments';
  let highestMonthAmt = 0;
  let highestMonthKey = '';
  keys.forEach((k) => {
    if (map[k] > highestMonthAmt) {
      highestMonthAmt = Math.round(map[k]);
      highestMonthKey = k;
      const parts = k.split('-');
      highestMonthName = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, 1).toLocaleDateString('en-US', { month: 'long' });
    }
  });
  const highestMonthServicesList = highestMonthKey
    ? Array.from(
        new Set(
          yearLogs
            .filter((b) => b.date && b.date.startsWith(highestMonthKey))
            .map((b) => b.service),
        ),
      ).join(', ')
    : 'No payments';

  // Actual category spending
  const actualByCategory: Record<string, number> = {};
  yearLogs.forEach((b) => {
    const k = normKey(b.service);
    const svc = billsServices.find((s) => normKey(s.name) === k);
    const cat = svc?.category || (k.includes('act') || k.includes('tata') ? 'Utilities' : k.includes('jio') || k === 'airtel' ? 'Recharges' : 'OTT');
    actualByCategory[cat] = (actualByCategory[cat] || 0) + b.amount;
  });

  const sortedCategories = BILL_CATEGORIES.map((c) => ({
    name: c,
    amount: actualByCategory[c] || 0,
  })).sort((a, b) => b.amount - a.amount);
  const topCategory = sortedCategories[0] || { name: 'Utilities', amount: actualByCategory['Utilities'] || 0 };

  // Upcoming renewals sorted by days left
  const today = new Date();
  const upcoming = billsServices
    .slice()
    .map((s) => {
      const renStr = s.nextRenewal || s.renewalDate || '';
      const renDate = renStr ? new Date(renStr + (renStr.length <= 10 ? 'T00:00:00' : '')) : new Date('2099-01-01');
      const daysLeft = renStr ? Math.round((renDate.getTime() - new Date(today.toDateString()).getTime()) / 86400000) : 9999;
      return { ...s, daysLeft, renewalDate: renStr };
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const dueNext7 = upcoming.filter((s) => s.daysLeft >= 0 && s.daysLeft <= 7).length;
  const dueNext7List = upcoming.filter((s) => s.daysLeft >= 0 && s.daysLeft <= 7);

  // Near-term upcoming renewals (<= 60 days to strictly guarantee 2-digit days only)
  const upcomingNearTerm = upcoming.filter((s) => s.daysLeft >= 0 && s.daysLeft <= 60);

  const catDist = BILL_CATEGORIES.map((c, i) => ({
    n: c,
    v: Math.round(
      billsServices
        .filter((s) => s.category === c)
        .reduce((a, x) => {
          const mult = x.cycle === 'Monthly' ? 12 : x.cycle === 'Quarterly' ? 4 : 1;
          return a + x.cost * mult;
        }, 0),
    ),
    c: colorAt(i),
  })).sort((a, b) => b.v - a.v);

  const budgetProgress = useMemo(
    () => computeBudgetProgress(billsLog, billsServices, gamesPurchases, budgetCaps, { monthYm: activeYm }),
    [billsLog, billsServices, gamesPurchases, budgetCaps, activeYm]
  );

  const roiAudit = useMemo(
    () => computeSubscriptionAndGamingRoi(billsServices, billsLog, trackerLib, gamesLib, gamesPurchases, selectedYear),
    [billsServices, billsLog, trackerLib, gamesLib, gamesPurchases, selectedYear]
  );

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <PageHead
          title="Bills dashboard"
          subtitle="Real recurring costs, 2026 highest metrics, and near-term upcoming renewals"
        />

        {/* Year Dropdown matching Excel Dashboard Cell B2 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>📅 Pick a Year:</span>
          <select
            className="inline-select"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            style={{ fontWeight: 700, padding: '6px 12px', fontSize: 13, borderRadius: 6 }}
          >
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr} (Actual Paid)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* PostgreSQL Database Status Notice */}
      {!dbConnected && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 16px',
            borderRadius: 8,
            marginBottom: 16,
            backgroundColor: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.25)',
            fontSize: 13,
            color: '#b91c1c',
          }}
        >
          <div>
            <strong>⚠️ PostgreSQL Backend Offline:</strong> Showing cached 2026 bills records. To sync live with pgAdmin 4 (<code>ledger_reel_db</code>), start the backend with <code>python run.py</code> in <code>full-stack/backend</code>.
          </div>
          <button
            className="mini-btn"
            onClick={() => fetchBillsFromDb()}
            style={{ fontSize: 11, padding: '4px 10px', marginLeft: 12, whiteSpace: 'nowrap' }}
          >
            🔄 Retry DB
          </button>
        </div>
      )}

      {/* Top Hero Banner */}
      <div className="chart-card" style={{ marginBottom: 16 }}>
        <div className="kpi-label">{selectedYear} Actual Spending Recorded</div>
        <div className="kpi-val" style={{ fontSize: 32, marginTop: 6, color: '#1E9E6B' }}>
          {formatMoney(thisYear, currency)}
        </div>
        <div className="kpi-delta up" style={{ fontSize: 13, marginTop: 4 }}>
          Exact payments and verified financial records for {selectedYear} across OTT, Recharges, and Utilities.
        </div>
      </div>

      {/* 1st Row of KPI Cards: Spending & Highest Metrics */}
      <div className="kpi-grid" style={{ marginBottom: 16 }}>
        <div className="kpi-card" title={`Actual payments logged for ${activeMonthLabel}`}>
          <div className="kpi-label">This Month ({activeMonthLabel})</div>
          <div className="kpi-val">{formatMoney(currentMonthPaid, currency)}</div>
          <div className="kpi-delta">{currentMonthServices}</div>
        </div>

        <div className="kpi-card" title={`Highest spending month in ${selectedYear}`}>
          <div className="kpi-label">Highest Month ({selectedYear})</div>
          <div className="kpi-val">{highestMonthName}</div>
          <div className="kpi-delta" style={{ color: '#E0483E', fontWeight: 700 }}>
            {formatMoney(highestMonthAmt, currency)} ({highestMonthServicesList})
          </div>
        </div>

        <div className="kpi-card" title={`Highest OTT platform cash spend in ${selectedYear}`}>
          <div className="kpi-label">Highest OTT Platform</div>
          <div className="kpi-val">{highestOTT.name}</div>
          <div className="kpi-delta" style={{ color: '#4F46E5', fontWeight: 700 }}>
            {formatMoney(highestOTT.amount, currency)} paid in {selectedYear}
          </div>
        </div>

        <div className="kpi-card" title={`Highest recharge / bill service cash spend in ${selectedYear}`}>
          <div className="kpi-label">Highest Bill / Service</div>
          <div className="kpi-val">{highestBill.name}</div>
          <div className="kpi-delta" style={{ color: '#1E9E6B', fontWeight: 700 }}>
            {formatMoney(highestBill.amount, currency)} paid in {selectedYear}
          </div>
        </div>
      </div>

      {/* 2nd Row of KPI Cards: Operational & Category Metrics (Replaces duplicate upcoming renewal cards) */}
      <div className="kpi-grid" style={{ marginBottom: 16 }}>
        <div className="kpi-card" title="Active subscriptions currently being tracked">
          <div className="kpi-label">Active Services</div>
          <div className="kpi-val">{billsServices.length}</div>
          <div className="kpi-delta">
            Active ({billsServices.filter((s) => s.category === 'OTT').length} OTT, {billsServices.filter((s) => s.category === 'Recharges').length} Mobile, {billsServices.filter((s) => s.category === 'Utilities').length} Utilities)
          </div>
        </div>

        <div className="kpi-card" title="Subscriptions due within the next 7 days">
          <div className="kpi-label">Due Next 7 Days</div>
          <div className="kpi-val" style={{ color: dueNext7 > 0 ? '#D98C1D' : 'inherit' }}>
            {dueNext7}
          </div>
          <div className="kpi-delta">
            {dueNext7List.length > 0
              ? dueNext7List.map((s) => `${s.name} in ${s.daysLeft}d`).join(', ')
              : '0 Bills due'}
          </div>
        </div>

        <div className="kpi-card" title="Highest spending category in 2026">
          <div className="kpi-label">Top Category</div>
          <div className="kpi-val">{topCategory.name}</div>
          <div className="kpi-delta" style={{ color: '#D98C1D', fontWeight: 700 }}>
            {formatMoney(Math.round(topCategory.amount), currency)} · highest spend
          </div>
        </div>

        <div className="kpi-card" title="Average monthly spending across 2026">
          <div className="kpi-label">Monthly Average</div>
          <div className="kpi-val">{formatMoney(Math.round(thisYear / 12), currency)} / mo</div>
          <div className="kpi-delta">2026 average cash flow</div>
        </div>
      </div>

      {/* Insights from live DB */}
      <div style={{ marginBottom: 16 }}>
        <InsightCard
          text={`Highest spending recorded in ${highestMonthName} ${selectedYear} at ${formatMoney(highestMonthAmt, currency)} (${highestMonthServicesList}). Top category is ${topCategory.name} at ${formatMoney(Math.round(topCategory.amount), currency)}, and ${activeMonthLabel} stands at ${formatMoney(currentMonthPaid, currency)}.`}
        />
      </div>

      {/* Category Budget Caps vs. Actuals & Subscription ROI */}
      <div className="chart-row" style={{ marginBottom: 16 }}>
        <div className="chart-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 15 }}>🎯 Budget Caps vs. Actuals ({activeMonthLabel})</h3>
              <p className="sub" style={{ margin: '2px 0 0' }}>
                Monthly variance &amp; burn rate · Total {formatMoney(budgetProgress.totalActual, currency)} / {formatMoney(budgetProgress.totalCap, currency)} ({budgetProgress.totalPct}%)
              </p>
            </div>
            <button className="mini-btn" style={{ padding: '4px 10px', fontSize: 11.5 }} onClick={() => navigate(ROUTES.settings)}>
              ⚙️ Edit Caps
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {budgetProgress.categories.map((c) => {
              const barColor = c.status === 'over' ? '#ef4444' : c.status === 'warn' ? '#f59e0b' : '#10b981';
              return (
                <div key={c.category}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                    <span style={{ fontWeight: 700 }}>{c.category}</span>
                    <span className="mono" style={{ color: barColor, fontWeight: 700 }}>
                      {formatMoney(c.actual, currency)} / {formatMoney(c.cap, currency)} ({c.pctUsed}% ·{' '}
                      {c.variance >= 0 ? `${formatMoney(c.variance, currency)} left` : `${formatMoney(Math.abs(c.variance), currency)} over`})
                    </span>
                  </div>
                  <div style={{ height: 8, borderRadius: 6, background: 'var(--border)', overflow: 'hidden' }}>
                    <div style={{ width: `${c.pctUsed > 0 ? Math.max(4, Math.min(100, c.pctUsed)) : 0}%`, height: '100%', background: barColor }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="chart-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 15 }}>📺 OTT ROI &amp; Zombie / Review Audit ({selectedYear})</h3>
              <p className="sub" style={{ margin: '2px 0 0' }}>
                OTT Paid: {formatMoney(roiAudit.ottPaidTotal, currency)} ÷ {roiAudit.completedTitlesCount} watched ={' '}
                <strong>{formatMoney(roiAudit.ottCostPerCompletedTitle, currency)}/title</strong>
              </p>
            </div>
            <span className="badge neutral">{roiAudit.zombieCandidates.length} to review</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 210, overflowY: 'auto' }}>
            {roiAudit.serviceRoiList
              .filter((s) => s.category === 'OTT')
              .map((s) => (
                <div
                  key={s.name}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    borderLeft: `3px solid ${s.isReviewCandidate ? '#f59e0b' : '#10b981'}`,
                    fontSize: 12.5,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      {s.name}{' '}
                      <span className="badge neutral" style={{ fontSize: 10, marginLeft: 4 }}>
                        {s.cycle}
                      </span>
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                      {s.reviewReason || `Active · ${s.paymentsCount} payments in ${selectedYear}`}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="mono" style={{ fontWeight: 700 }}>
                      {formatMoney(s.annualRunRate, currency)}/yr
                    </div>
                    <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
                      {formatMoney(s.dailyCost, currency)}/day
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* 3rd Row: Single Non-Duplicated Upcoming Renewals Queue (Near-term 60d) */}
      <ChartCard
        title="Upcoming renewals queue"
        sub={`Near-term dues within 60 days (${upcomingNearTerm.length} services · 2-digit days only)`}
      >
        {upcomingNearTerm.length > 0 ? (
          <StatList
            rows={upcomingNearTerm.map((s) => [
              s.name,
              `${formatMoney(s.cost, currency)} · ${formatDateShort(s.renewalDate, dateFormat)} (in ${s.daysLeft}d)`,
            ])}
          />
        ) : (
          <div style={{ padding: 12, color: 'var(--muted)', fontSize: 13 }}>
            No subscriptions due within the next 60 days.
          </div>
        )}
      </ChartCard>

      {/* Charts with Tooltips */}
      <div className="chart-row" style={{ marginTop: 16 }}>
        <ChartCard title="2026 Monthly Spend Trend" sub="Hover points to view monthly total tooltip">
          <LineChart
            labels={monthLabels}
            values={monthlyValues}
            color="#4F46E5"
          />
        </ChartCard>

        <ChartCard title="Annual Commitment by Category" sub="Hover slices or legend for breakdown tooltips">
          <PieChart
            slices={catDist.map((x) => ({
              n: x.n,
              v: x.v,
              vl: formatMoney(x.v, currency),
              c: x.c,
            }))}
          />
        </ChartCard>
      </div>
    </div>
  );
}
