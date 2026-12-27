import React, { useState, useEffect, useMemo } from 'react';
import {
  useAppStore,
  formatMoney,
  colorAt,
} from '@data/store/useAppStore';
import { PageHead, ChartCard, InsightCard } from '@components/common/CommonUI';
import { GroupedBarsChart, PieChart, BarsChart } from '@components/charts/Charts';

export function AnalyticsScreen() {
  const {
    billsLog,
    billsServices,
    gamesPurchases,
    trackerLib,
    currency,
    fetchBillsFromDb,
    fetchTrackerFromDb,
    fetchGamesFromDb,
  } = useAppStore();

  const [timeRange, setTimeRange] = useState<'2026' | 'All'>('2026');

  useEffect(() => {
    fetchBillsFromDb();
    fetchTrackerFromDb();
    fetchGamesFromDb();
  }, []);

  // Filter logs by selected timeRange
  const relevantBills = useMemo(() => {
    if (timeRange === '2026') {
      return billsLog.filter((b) => b.date && b.date.startsWith('2026'));
    }
    return billsLog;
  }, [billsLog, timeRange]);

  const relevantGamesPurchases = useMemo(() => {
    if (timeRange === '2026') {
      return gamesPurchases.filter((p) => p.date && p.date.startsWith('2026'));
    }
    return gamesPurchases;
  }, [gamesPurchases, timeRange]);

  // Total Outflow
  const totalBills = relevantBills.reduce((s, b) => s + b.amount, 0);
  const totalGames = relevantGamesPurchases.reduce((s, p) => s + p.price, 0);
  const totalSpend = totalBills + totalGames;
  const gamesSharePct = totalSpend > 0 ? Math.round((totalGames / totalSpend) * 100) : 0;
  const billsSharePct = 100 - gamesSharePct;

  // Monthly Outflow Comparison: Bills vs Games (Dynamic across ALL logged months)
  const monthlyData = useMemo(() => {
    const ymSet = new Set<string>();
    relevantBills.forEach((b) => {
      if (b.date && /^\d{4}-\d{2}/.test(b.date)) ymSet.add(b.date.slice(0, 7));
    });
    relevantGamesPurchases.forEach((p) => {
      if (p.date && /^\d{4}-\d{2}/.test(p.date)) ymSet.add(p.date.slice(0, 7));
    });

    const monthKeys = Array.from(ymSet).sort();
    const billsVals = monthKeys.map(() => 0);
    const gamesVals = monthKeys.map(() => 0);

    relevantBills.forEach((b) => {
      if (b.date) {
        const idx = monthKeys.indexOf(b.date.slice(0, 7));
        if (idx !== -1) billsVals[idx] += b.amount;
      }
    });

    relevantGamesPurchases.forEach((p) => {
      if (p.date) {
        const idx = monthKeys.indexOf(p.date.slice(0, 7));
        if (idx !== -1) gamesVals[idx] += p.price;
      }
    });

    const labels = monthKeys.map((ym) => {
      const [yr, mo] = ym.split('-');
      return new Date(parseInt(yr, 10), parseInt(mo, 10) - 1, 1).toLocaleDateString('en-US', { month: 'short' });
    });

    return { labels, bills: billsVals, games: gamesVals };
  }, [relevantBills, relevantGamesPurchases]);

  // Spending by Service / Channel (Dynamic from relevantBills + relevantGamesPurchases)
  const serviceSpendBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    relevantBills.forEach((b) => {
      map[b.service] = (map[b.service] || 0) + b.amount;
    });
    relevantGamesPurchases.forEach((p) => {
      const title = p.title || (p as any).gameTitle || 'Game Purchase';
      map[title] = (map[title] || 0) + p.price;
    });

    const sorted = Object.entries(map).sort((a, b) => b[1] - a[1]);
    return {
      labels: sorted.map(([k]) => k),
      values: sorted.map(([, v]) => Math.round(v)),
    };
  }, [relevantBills, relevantGamesPurchases]);

  const topBillEntry = useMemo(() => {
    const map: Record<string, number> = {};
    relevantBills.forEach((b) => {
      map[b.service] = (map[b.service] || 0) + b.amount;
    });
    const top = Object.entries(map).sort((a, b) => b[1] - a[1])[0];
    return top ? `${top[0]} (${formatMoney(top[1], currency)})` : 'your subscriptions';
  }, [relevantBills, currency]);

  const topGameEntry = useMemo(() => {
    const map: Record<string, number> = {};
    relevantGamesPurchases.forEach((p) => {
      const title = p.title || (p as any).gameTitle || 'Gaming';
      map[title] = (map[title] || 0) + p.price;
    });
    const top = Object.entries(map).sort((a, b) => b[1] - a[1])[0];
    return top ? `${top[0]} (${formatMoney(top[1], currency)})` : 'none logged';
  }, [relevantGamesPurchases, currency]);

  // Category Distribution Slices
  const categorySlices = useMemo(() => {
    const catMap: Record<string, number> = {};
    relevantBills.forEach((b) => {
      const svc = billsServices.find((s) => s.name.toLowerCase() === b.service.toLowerCase());
      const cat = svc?.category || 'Broadband & Utilities';
      catMap[cat] = (catMap[cat] || 0) + b.amount;
    });
    if (totalGames > 0) {
      catMap['Gaming (PC)'] = totalGames;
    }

    return Object.entries(catMap).map(([cat, val], i) => ({
      n: cat,
      v: val,
      vl: formatMoney(val, currency),
      c: colorAt(i),
    }));
  }, [relevantBills, billsServices, totalGames, currency]);

  // Library Format Composition (Movies vs Series vs Anime)
  const formatSlices = useMemo(() => {
    const formatMap: Record<string, number> = {};
    trackerLib.forEach((t) => {
      const type = t.type || 'Movie';
      formatMap[type] = (formatMap[type] || 0) + 1;
    });
    return Object.entries(formatMap).map(([type, count], i) => ({
      n: type,
      v: count,
      vl: `${count} titles`,
      c: colorAt(i + 3),
    }));
  }, [trackerLib]);

  return (
    <div className="page">
      <PageHead
        title="Visual Analytics &amp; Graphs"
        subtitle="Dynamic chart intelligence tracking expenditure patterns and entertainment volume"
      />

      {/* Range Filter Controls */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          padding: '10px 16px',
          borderRadius: 10,
          background: 'var(--card)',
          border: '1px solid var(--border)',
          marginBottom: 20,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--muted)' }}>
            📊 Analysis Period:
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className={`chip ${timeRange === '2026' ? 'active' : ''}`}
              onClick={() => setTimeRange('2026')}
            >
              2026 (Year-to-Date)
            </button>
            <button
              className={`chip ${timeRange === 'All' ? 'active' : ''}`}
              onClick={() => setTimeRange('All')}
            >
              All Time History
            </button>
          </div>
        </div>

        <div style={{ fontSize: 13, color: 'var(--muted)' }}>
          Total Analyzed Outflow: <strong style={{ color: '#10B981' }}>{formatMoney(totalSpend, currency)}</strong>
        </div>
      </div>

      <InsightCard
        text={`In ${timeRange === '2026' ? '2026' : 'all recorded logs'}, Subscriptions & Bills represent ${billsSharePct}% (${formatMoney(
          totalBills,
          currency,
        )}) and Gaming acquisitions represent ${gamesSharePct}% (${formatMoney(
          totalGames,
          currency,
        )}). Top allocations: ${topBillEntry}${totalGames > 0 ? ` and ${topGameEntry}` : ''}.`}
      />

      {/* GRAPH ROW 1: Monthly Comparison & Category Distribution */}
      <div className="chart-row" style={{ marginTop: 20, marginBottom: 20 }}>
        <ChartCard
          title="Monthly Expenditure: Bills vs Gaming"
          sub="Direct comparison of monthly subscription obligations vs gaming purchases"
        >
          <GroupedBarsChart
            labels={monthlyData.labels}
            series={[
              { name: 'Bills & Subscriptions', color: '#10B981', values: monthlyData.bills },
              { name: 'Gaming Acquisitions', color: '#F59E0B', values: monthlyData.games },
            ]}
          />
        </ChartCard>

        <ChartCard
          title="Expenditure Share by Category"
          sub="Proportion of capital spent across OTT, Broadband, Utilities & Gaming"
        >
          <PieChart slices={categorySlices} />
        </ChartCard>
      </div>

      {/* GRAPH ROW 2: Service Level Allocation & Library Format Composition */}
      <div className="chart-row" style={{ marginBottom: 20 }}>
        <ChartCard
          title="Top Capital Outflows by Provider & Title"
          sub="Absolute spending across individual services and purchased titles"
        >
          <BarsChart
            labels={serviceSpendBreakdown.labels}
            values={serviceSpendBreakdown.values}
            color="#6366F1"
          />
        </ChartCard>

        <ChartCard
          title="Entertainment Library Composition"
          sub="Catalog distribution across Web Series, Movies and Anime"
        >
          <PieChart slices={formatSlices} />
        </ChartCard>
      </div>
    </div>
  );
}
