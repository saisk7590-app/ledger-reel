import React, { useState, useEffect } from 'react';
import {
  useAppStore,
  formatMoney,
  BILL_CATEGORIES,
  colorAt,
} from '@data/store/useAppStore';
import { PageHead, ChartCard } from '@components/common/CommonUI';
import { LineChart, BarsChart, PieChart } from '@components/charts/Charts';

export function BillsAnalyticsScreen() {
  const { billsServices, billsLog, currency, fetchBillsFromDb } = useAppStore();

  useEffect(() => {
    fetchBillsFromDb();
  }, []);

  const [bYearRange, setBYearRange] = useState<'1Y' | '3Y' | '5Y' | '10Y'>('5Y');
  const [bYearCategory, setBYearCategory] = useState<'All' | 'OTT Only'>('All');
  const [bCatTrendSel, setBCatTrendSel] = useState('OTT');
  const [bSvcTrendSel, setBSvcTrendSel] = useState(billsServices[0]?.name || '');

  // Monthly spend map
  const map: Record<string, number> = {};
  billsLog.forEach((b) => {
    const d = new Date(b.date);
    const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    map[key] = (map[key] || 0) + b.amount;
  });
  const keys = Object.keys(map).sort();
  const monthlyMonths = keys.map((k) => {
    const parts = k.split('-');
    return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, 1).toLocaleDateString('en-US', { month: 'short' });
  });
  const monthlyValues = keys.map((k) => map[k]);

  // Dynamic 2026 actuals from live billsLog
  const actual2026Total = billsLog
    .filter((b) => b.date && b.date.startsWith('2026'))
    .reduce((s, b) => s + b.amount, 0);

  const normKey = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const actual2026Ott = billsLog
    .filter((b) => {
      if (!b.date || !b.date.startsWith('2026')) return false;
      const k = normKey(b.service);
      const svc = billsServices.find((s) => normKey(s.name) === k);
      return svc ? svc.category === 'OTT' : false;
    })
    .reduce((s, b) => s + b.amount, 0);

  // Dynamic annual recurring projections from active services
  const projAnnualAll = billsServices
    .filter((s) => s.status === 'Active')
    .reduce((sum, s) => {
      const mult = s.cycle === 'Monthly' ? 12 : s.cycle === 'Quarterly' ? 4 : 1;
      return sum + s.cost * mult;
    }, 0);

  const projAnnualOtt = billsServices
    .filter((s) => s.status === 'Active' && s.category === 'OTT')
    .reduce((sum, s) => {
      const mult = s.cycle === 'Monthly' ? 12 : s.cycle === 'Quarterly' ? 4 : 1;
      return sum + s.cost * mult;
    }, 0);

  const dynamicYearlyAll: Record<string, number> = {
    '2026': Math.round(actual2026Total),
  };
  const dynamicYearlyOtt: Record<string, number> = {
    '2026': Math.round(actual2026Ott),
  };
  for (let y = 2027; y <= 2035; y++) {
    dynamicYearlyAll[String(y)] = Math.round(projAnnualAll);
    dynamicYearlyOtt[String(y)] = Math.round(projAnnualOtt);
  }

  // Yearly spending (1Y: 2026, 3Y: 2026-2028, 5Y: 2026-2030, 10Y: 2026-2035)
  const allYears = Object.keys(dynamicYearlyAll).sort();
  const rangeN = { '1Y': 1, '3Y': 3, '5Y': 5, '10Y': 10 }[bYearRange];
  const shownYears = allYears.slice(0, rangeN);
  const activeYearlyDataSource = bYearCategory === 'OTT Only' ? dynamicYearlyOtt : dynamicYearlyAll;

  const catDist = BILL_CATEGORIES.map((c, i) => ({
    n: c,
    v: billsServices.filter((s) => s.category === c).reduce((a, x) => a + x.cost, 0),
    c: colorAt(i),
  }));

  // Category monthly series calculated dynamically from billsLog (all logged years or current year)
  const activeLogYear = React.useMemo(() => {
    const yrs = billsLog
      .map((b) => (b.date ? b.date.slice(0, 4) : ''))
      .filter((y) => /^\d{4}$/.test(y))
      .sort();
    return yrs[yrs.length - 1] || '2026';
  }, [billsLog]);

  const catMonthMap: Record<number, number> = {};
  for (let m = 1; m <= 12; m++) catMonthMap[m] = 0;

  billsLog.forEach((b) => {
    if (!b.date || !b.date.startsWith(activeLogYear)) return;
    const k = normKey(b.service);
    const svc = billsServices.find((s) => normKey(s.name) === k);
    const cat = svc?.category || (k.includes('act') || k.includes('tata') ? 'Utilities' : k.includes('jio') || k.includes('airtel') ? 'Recharges' : 'OTT');
    if (cat === bCatTrendSel) {
      const m = parseInt(b.date.split('-')[1], 10);
      if (m >= 1 && m <= 12) {
        catMonthMap[m] = (catMonthMap[m] || 0) + b.amount;
      }
    }
  });

  const catMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const catValues = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => Math.round(catMonthMap[m] || 0));

  // Service trends
  const svc = billsServices.find((s) => s.name === bSvcTrendSel) || billsServices[0];
  const hist = svc?.priceHistory && svc.priceHistory.length ? svc.priceHistory : [{ date: '2026-01-01', price: svc?.cost || 0 }];
  const svcEntries = billsLog
    .filter((b) => normKey(b.service) === normKey(svc?.name || '') || b.service === svc?.name)
    .slice()
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const svcMonthlyMonths = svcEntries.map((e) => e.month ? e.month.slice(0, 3) : (e.date ? e.date.slice(5, 7) : ''));
  const svcMonthlyValues = svcEntries.map((e) => e.amount);

  return (
    <div className="page">
      <PageHead title="Bills analytics" subtitle="Deeper trends across your bills" />

      <div className="chart-row">
        <ChartCard title="Monthly spend trend" sub="Overall spending, recent months">
          <LineChart labels={monthlyMonths} values={monthlyValues} color="#4F46E5" />
        </ChartCard>

        <ChartCard title="Top services" sub="Which services cost the most">
          <BarsChart
            labels={billsServices.map((s) => s.name)}
            values={billsServices.map((s) => s.cost)}
            color="#D98C1D"
          />
        </ChartCard>
      </div>

      <div className="chart-row" style={{ marginTop: 16 }}>
        <div className="chart-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h3 style={{ margin: 0 }}>Yearly spending</h3>
              <div style={{ display: 'flex', gap: 6, marginTop: 4, alignItems: 'center' }}>
                <span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600 }}>Filter:</span>
                {(['All', 'OTT Only'] as const).map((cat) => (
                  <button
                    key={cat}
                    className={`chip ${bYearCategory === cat ? 'active' : ''}`}
                    style={{ padding: '2px 8px', fontSize: 11, cursor: 'pointer' }}
                    onClick={() => setBYearCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
            <div className="year-toggle">
              {(['1Y', '3Y', '5Y', '10Y'] as const).map((r) => (
                <button
                  key={r}
                  className={bYearRange === r ? 'active' : ''}
                  onClick={() => setBYearRange(r)}
                  style={{ minWidth: 38, fontWeight: 600 }}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <BarsChart
            labels={shownYears}
            values={shownYears.map((y) => activeYearlyDataSource[y] ?? 0)}
            color={bYearCategory === 'OTT Only' ? '#4F46E5' : '#1E9E6B'}
          />
        </div>

        <ChartCard title="Category distribution" sub="Where your spending goes right now">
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

      <div className="chart-card" style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
          <h3 style={{ margin: 0 }}>Category spending trend</h3>
          <select
            className="inline-select"
            value={bCatTrendSel}
            onChange={(e) => setBCatTrendSel(e.target.value)}
          >
            {BILL_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <p className="sub" style={{ marginBottom: 14 }}>
          How {bCatTrendSel} spending has changed month by month (actual 2026 logs)
        </p>
        <LineChart labels={catMonths} values={catValues} color="#1E9E6B" />
      </div>

      <div className="chart-row" style={{ marginTop: 16 }}>
        <div className="chart-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
            <h3 style={{ margin: 0 }}>Service price trend — yearly</h3>
            <select
              className="inline-select"
              value={bSvcTrendSel}
              onChange={(e) => setBSvcTrendSel(e.target.value)}
            >
              {billsServices.map((s) => (
                <option key={s.name}>{s.name}</option>
              ))}
            </select>
          </div>
          <p className="sub" style={{ marginBottom: 14 }}>
            How {svc?.name}'s price has changed since you started tracking it
          </p>
          <LineChart
            labels={hist.map((h) => String(new Date(h.date).getFullYear()))}
            values={hist.map((h) => h.price)}
            color="#D98C1D"
          />
        </div>

        <div className="chart-card">
          <h3 style={{ margin: '0 0 2px' }}>Service price trend — monthly</h3>
          <p className="sub" style={{ marginBottom: 14 }}>
            {svc?.name}'s actual logged payments, month by month
            {svcMonthlyMonths.length < 2 ? ' (log more months to see a fuller trend)' : ''}
          </p>
          {svcMonthlyMonths.length ? (
            <LineChart labels={svcMonthlyMonths} values={svcMonthlyValues} color="#D98C1D" />
          ) : (
            <div className="empty">No payments logged for {svc?.name} yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}
