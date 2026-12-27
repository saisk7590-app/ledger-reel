import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useAppStore,
  formatMoney,
  formatDateShort,
  normalizeStatus,
  isMovieType,
  colorAt,
} from '@data/store/useAppStore';
import { PageHead, ChartCard, InsightCard, StatList } from '@components/common/CommonUI';
import { BarsChart, PieChart, GroupedBarsChart } from '@components/charts/Charts';
import { ROUTES } from '@app/router/routes';
import { computeBudgetProgress, getCycleAnnualMultiplier } from '@utils/executiveInsights';

export type ReportGranularity = 'quarterly' | 'half-yearly' | 'yearly';
export type ReportViewMode = 'summary' | 'reports';

interface ReportsScreenProps {
  mode?: ReportViewMode;
  defaultTab?: ReportGranularity;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getQuarterForMonth(m: number): number {
  if (m <= 3) return 1;
  if (m <= 6) return 2;
  if (m <= 9) return 3;
  return 4;
}

function getHalfForMonth(m: number): number {
  return m <= 6 ? 1 : 2;
}

function formatDurationBreakdown(totalDays: number): string {
  if (!isFinite(totalDays) || totalDays <= 0) return '0 days';
  const years = Math.floor(totalDays / 365);
  const remAfterYears = totalDays % 365;
  const months = Math.floor(remAfterYears / 30);
  const days = remAfterYears % 30;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} yr${years > 1 ? 's' : ''}`);
  if (months > 0) parts.push(`${months} mo${months > 1 ? 's' : ''}`);
  if (days > 0 || parts.length === 0) parts.push(`${days} day${days !== 1 ? 's' : ''}`);
  return parts.join(' · ');
}

export function ReportsScreen({ mode = 'summary', defaultTab = 'quarterly' }: ReportsScreenProps) {
  const navigate = useNavigate();
  const {
    trackerLib,
    billsServices,
    billsLog,
    gamesLib,
    gamesPurchases,
    budgetCaps,
    currency,
    dateFormat,
    dbConnected,
    isSyncing,
    fetchBillsFromDb,
    fetchTrackerFromDb,
    fetchGamesFromDb,
  } = useAppStore();

  const [granularity, setGranularity] = useState<ReportGranularity>(defaultTab);
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [simPausedOtt, setSimPausedOtt] = useState<string[]>([]);
  const [simExtraTitlesPerMonth, setSimExtraTitlesPerMonth] = useState<number>(2);
  const [simFreezeGames, setSimFreezeGames] = useState<boolean>(false);

  const currentMonth = new Date().getMonth() + 1;
  const [selectedQuarter, setSelectedQuarter] = useState<number>(getQuarterForMonth(currentMonth));
  const [selectedHalf, setSelectedHalf] = useState<number>(getHalfForMonth(currentMonth));

  useEffect(() => {
    fetchBillsFromDb();
    fetchTrackerFromDb();
    fetchGamesFromDb();
  }, [fetchBillsFromDb, fetchTrackerFromDb, fetchGamesFromDb]);

  // Available years dynamically from bills, games, tracker + next year (for YoY planning)
  const availableYears = useMemo(() => {
    const yrs = new Set<string>(['2025', '2026', '2027']);
    billsLog.forEach((b) => {
      if (b.date && /^\d{4}/.test(b.date)) yrs.add(b.date.slice(0, 4));
    });
    gamesPurchases.forEach((p) => {
      if (p.date && /^\d{4}/.test(p.date)) yrs.add(p.date.slice(0, 4));
    });
    trackerLib.forEach((t) => {
      if (t.completedDate && /^\d{4}/.test(t.completedDate)) yrs.add(t.completedDate.slice(0, 4));
      if (t.addedDate && /^\d{4}/.test(t.addedDate)) yrs.add(t.addedDate.slice(0, 4));
    });
    return Array.from(yrs).sort((a, b) => b.localeCompare(a));
  }, [billsLog, gamesPurchases, trackerLib]);

  const normKey = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  const getCategoryForService = (svcName: string) => {
    const k = normKey(svcName);
    const svc = billsServices.find((s) => normKey(s.name) === k);
    if (svc) return svc.category;
    if (k.includes('act') || k.includes('tata')) return 'Utilities';
    if (k === 'airtel' || k === 'jio') return 'Recharges';
    return 'OTT';
  };

  // Period matching helper
  const matchesPeriod = (
    dateStr: string | null | undefined,
    yr: string,
    gran: ReportGranularity,
    q: number,
    h: number
  ): boolean => {
    if (!dateStr || dateStr.length < 7) return false;
    if (!dateStr.startsWith(yr)) return false;
    const month = parseInt(dateStr.slice(5, 7), 10);
    if (isNaN(month) || month < 1 || month > 12) return false;
    if (gran === 'quarterly') return getQuarterForMonth(month) === q;
    if (gran === 'half-yearly') return getHalfForMonth(month) === h;
    return true;
  };

  // Determine previous period coordinates (e.g. Q4 2026 -> Q3 2026, Q1 2027 -> Q4 2026, FY 2027 -> FY 2026)
  const prevCoords = useMemo(() => {
    const yrNum = parseInt(selectedYear, 10) || 2026;
    if (granularity === 'quarterly') {
      if (selectedQuarter > 1) {
        return { year: selectedYear, q: selectedQuarter - 1, h: selectedHalf, label: `Q${selectedQuarter - 1} ${selectedYear}` };
      }
      return { year: String(yrNum - 1), q: 4, h: 2, label: `Q4 ${yrNum - 1}` };
    }
    if (granularity === 'half-yearly') {
      if (selectedHalf === 2) {
        return { year: selectedYear, q: selectedQuarter, h: 1, label: `H1 ${selectedYear}` };
      }
      return { year: String(yrNum - 1), q: selectedQuarter, h: 2, label: `H2 ${yrNum - 1}` };
    }
    return { year: String(yrNum - 1), q: selectedQuarter, h: selectedHalf, label: `FY ${yrNum - 1}` };
  }, [granularity, selectedYear, selectedQuarter, selectedHalf]);

  const activePeriodLabel =
    granularity === 'quarterly'
      ? `Q${selectedQuarter} ${selectedYear}`
      : granularity === 'half-yearly'
      ? `H${selectedHalf} ${selectedYear}`
      : `FY ${selectedYear}`;

  const activeMonthsRange = useMemo(() => {
    if (granularity === 'quarterly') {
      const start = (selectedQuarter - 1) * 3 + 1;
      return [start, start + 1, start + 2];
    }
    if (granularity === 'half-yearly') {
      const start = selectedHalf === 1 ? 1 : 7;
      return [start, start + 1, start + 2, start + 3, start + 4, start + 5];
    }
    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  }, [granularity, selectedQuarter, selectedHalf]);

  // Active Period Datasets
  const periodBills = useMemo(
    () =>
      billsLog
        .filter((b) => matchesPeriod(b.date, selectedYear, granularity, selectedQuarter, selectedHalf))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [billsLog, selectedYear, granularity, selectedQuarter, selectedHalf]
  );

  const periodGames = useMemo(
    () =>
      gamesPurchases
        .filter((p) => matchesPeriod(p.date, selectedYear, granularity, selectedQuarter, selectedHalf))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [gamesPurchases, selectedYear, granularity, selectedQuarter, selectedHalf]
  );

  const periodCompletedTitles = useMemo(
    () =>
      trackerLib
        .filter(
          (t) =>
            normalizeStatus(t.status) === 'watched' &&
            matchesPeriod(t.completedDate, selectedYear, granularity, selectedQuarter, selectedHalf)
        )
        .sort((a, b) => (b.completedDate || '').localeCompare(a.completedDate || '')),
    [trackerLib, selectedYear, granularity, selectedQuarter, selectedHalf]
  );

  const periodAddedTitles = useMemo(
    () =>
      trackerLib
        .filter((t) => matchesPeriod(t.addedDate, selectedYear, granularity, selectedQuarter, selectedHalf))
        .sort((a, b) => (b.addedDate || '').localeCompare(a.addedDate || '')),
    [trackerLib, selectedYear, granularity, selectedQuarter, selectedHalf]
  );

  // Previous Period Datasets (for Spending & Watch Comparison)
  const prevPeriodStats = useMemo(() => {
    const pBills = billsLog.filter((b) =>
      matchesPeriod(b.date, prevCoords.year, granularity, prevCoords.q, prevCoords.h)
    );
    const pGames = gamesPurchases.filter((p) =>
      matchesPeriod(p.date, prevCoords.year, granularity, prevCoords.q, prevCoords.h)
    );
    const pComp = trackerLib.filter(
      (t) =>
        normalizeStatus(t.status) === 'watched' &&
        matchesPeriod(t.completedDate, prevCoords.year, granularity, prevCoords.q, prevCoords.h)
    );
    const pAdded = trackerLib.filter((t) =>
      matchesPeriod(t.addedDate, prevCoords.year, granularity, prevCoords.q, prevCoords.h)
    );

    const billsAmt = pBills.reduce((s, b) => s + (b.amount || 0), 0);
    const gamesAmt = pGames.reduce((s, p) => s + (p.price || 0), 0);
    return {
      billsAmt,
      gamesAmt,
      totalOutflow: billsAmt + gamesAmt,
      billsCount: pBills.length,
      gamesCount: pGames.length,
      completedCount: pComp.length,
      addedCount: pAdded.length,
    };
  }, [billsLog, gamesPurchases, trackerLib, prevCoords, granularity]);

  // Core Aggregates
  const billsSpend = periodBills.reduce((s, b) => s + (b.amount || 0), 0);
  const gamesSpend = periodGames.reduce((s, p) => s + (p.price || 0), 0);
  const totalOutflow = billsSpend + gamesSpend;

  const spendDelta = totalOutflow - prevPeriodStats.totalOutflow;
  const spendDeltaPct =
    prevPeriodStats.totalOutflow > 0
      ? Math.round((spendDelta / prevPeriodStats.totalOutflow) * 100)
      : null;

  const billsDelta = billsSpend - prevPeriodStats.billsAmt;
  const completedDelta = periodCompletedTitles.length - prevPeriodStats.completedCount;

  // =========================================================================
  // BACKLOG STACK / PILE CLEARANCE FORECAST (Live from PostgreSQL)
  // =========================================================================
  const backlogForecast = useMemo(() => {
    const pendingList = trackerLib.filter((t) => {
      const ns = normalizeStatus(t.status);
      return ns === 'watchlist' || ns === 'watching' || ns === 'paused' || ns === 'library';
    });
    const pendingTotal = pendingList.length;
    const watchingNow = pendingList.filter((t) => normalizeStatus(t.status) === 'watching').length;
    const queuedOnly = pendingTotal - watchingNow;
    const pendingMovies = pendingList.filter(
      (t) => (t.format || '').toLowerCase() === 'movie' || isMovieType(t.type)
    ).length;
    const pendingSeries = pendingTotal - pendingMovies;
    const pendingEpisodes = pendingList
      .filter((t) => (t.format || '').toLowerCase() !== 'movie' && !isMovieType(t.type))
      .reduce((sum, t) => sum + Math.max(0, (t.epT || 1) - (t.epW || 0)), 0);

    const allCompleted = trackerLib.filter((t) => normalizeStatus(t.status) === 'watched');
    const datedCompleted = allCompleted
      .filter((t) => t.completedDate && /^\d{4}-\d{2}-\d{2}/.test(t.completedDate))
      .sort((a, b) => (a.completedDate || '').localeCompare(b.completedDate || ''));

    // Measure actual completion velocity from dated history (use period if >=3 completions, else overall active window)
    const calcRateFromList = (list: typeof datedCompleted) => {
      if (list.length === 0) return 0;
      const firstMs = new Date((list[0].completedDate || '').slice(0, 10) + 'T00:00:00').getTime();
      const lastMs = new Date((list[list.length - 1].completedDate || '').slice(0, 10) + 'T00:00:00').getTime();
      const spanDays = Math.max(1, Math.round((lastMs - firstMs) / 86400000) + 1);
      return list.length / spanDays;
    };

    const periodPace = periodCompletedTitles.length >= 3 ? calcRateFromList([...periodCompletedTitles].reverse()) : 0;
    const overallPace = calcRateFromList(datedCompleted);
    const titlesPerDay = periodPace > 0 ? periodPace : overallPace;
    const titlesPerWeek = titlesPerDay * 7;
    const titlesPerMonth = titlesPerDay * 30.4375;

    const daysToClear = titlesPerDay > 0 ? Math.ceil(pendingTotal / titlesPerDay) : 0;
    const clearDateObj = new Date();
    clearDateObj.setDate(clearDateObj.getDate() + daysToClear);
    const estClearDateStr =
      daysToClear > 0
        ? clearDateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : 'N/A';

    const netPileChange = periodAddedTitles.length - periodCompletedTitles.length;

    return {
      totalLibrary: trackerLib.length,
      totalCompleted: allCompleted.length,
      pendingTotal,
      watchingNow,
      queuedOnly,
      pendingMovies,
      pendingSeries,
      pendingEpisodes,
      titlesPerDay,
      titlesPerWeek,
      titlesPerMonth,
      daysToClear,
      durationText: formatDurationBreakdown(daysToClear),
      estClearDateStr,
      netPileChange,
    };
  }, [trackerLib, periodCompletedTitles, periodAddedTitles]);

  // Category breakdown for active period
  const categoryBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    periodBills.forEach((b) => {
      const cat = getCategoryForService(b.service);
      map[cat] = (map[cat] || 0) + (b.amount || 0);
    });
    if (gamesSpend > 0) {
      map['Gaming'] = (map['Gaming'] || 0) + gamesSpend;
    }
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([name, val], i) => ({
        n: name,
        v: Math.round(val * 100) / 100,
        vl: formatMoney(Math.round(val * 100) / 100, currency),
        c: colorAt(i),
      }));
  }, [periodBills, gamesSpend, billsServices, currency]);

  // Current vs Previous Period Month/Slice Chart
  const periodMonthlyChart = useMemo(() => {
    const labels = activeMonthsRange.map((m) => MONTH_NAMES[m - 1]);
    const currentVals = activeMonthsRange.map((m) => {
      const ym = `${selectedYear}-${String(m).padStart(2, '0')}`;
      const bAmt = periodBills.filter((b) => b.date.startsWith(ym)).reduce((s, b) => s + (b.amount || 0), 0);
      const gAmt = periodGames.filter((p) => p.date.startsWith(ym)).reduce((s, p) => s + (p.price || 0), 0);
      return Math.round(bAmt + gAmt);
    });
    return { labels, currentVals };
  }, [activeMonthsRange, selectedYear, periodBills, periodGames]);

  // Side-by-side comparison rows
  const comparisonRows = useMemo(() => {
    const computeSlice = (label: string, yr: string, q: number, h: number, gran: ReportGranularity, isCurrent: boolean, isPrev: boolean) => {
      const bList = billsLog.filter((b) => matchesPeriod(b.date, yr, gran, q, h));
      const gList = gamesPurchases.filter((p) => matchesPeriod(p.date, yr, gran, q, h));
      const cList = trackerLib.filter(
        (t) => normalizeStatus(t.status) === 'watched' && matchesPeriod(t.completedDate, yr, gran, q, h)
      );
      const aList = trackerLib.filter((t) => matchesPeriod(t.addedDate, yr, gran, q, h));

      const ott = bList.filter((b) => getCategoryForService(b.service) === 'OTT').reduce((s, b) => s + b.amount, 0);
      const rech = bList.filter((b) => getCategoryForService(b.service) === 'Recharges').reduce((s, b) => s + b.amount, 0);
      const util = bList.filter((b) => getCategoryForService(b.service) === 'Utilities').reduce((s, b) => s + b.amount, 0);
      const gam = gList.reduce((s, p) => s + p.price, 0);
      const total = ott + rech + util + gam;

      return {
        label,
        isCurrent,
        isPrev,
        ott,
        rech,
        util,
        gam,
        total,
        billsCount: bList.length,
        completedCount: cList.length,
        addedCount: aList.length,
        netPile: aList.length - cList.length,
      };
    };

    if (granularity === 'quarterly') {
      const rangeLabels = ['Jan–Mar', 'Apr–Jun', 'Jul–Sep', 'Oct–Dec'];
      return [1, 2, 3, 4].map((q) =>
        computeSlice(
          `Q${q} ${selectedYear} (${rangeLabels[q - 1]})`,
          selectedYear,
          q,
          selectedHalf,
          'quarterly',
          q === selectedQuarter,
          prevCoords.year === selectedYear && prevCoords.q === q
        )
      );
    }

    if (granularity === 'half-yearly') {
      const rangeLabels = ['Jan–Jun', 'Jul–Dec'];
      return [1, 2].map((h) =>
        computeSlice(
          `H${h} ${selectedYear} (${rangeLabels[h - 1]})`,
          selectedYear,
          selectedQuarter,
          h,
          'half-yearly',
          h === selectedHalf,
          prevCoords.year === selectedYear && prevCoords.h === h
        )
      );
    }

    // Yearly mode: show multi-year YoY rows (Prev year, Current year, Next year)
    const yrNum = parseInt(selectedYear, 10) || 2026;
    const yearsToShow = [yrNum - 1, yrNum, yrNum + 1];
    return yearsToShow.map((yr) =>
      computeSlice(
        `FY ${yr}`,
        String(yr),
        1,
        1,
        'yearly',
        String(yr) === selectedYear,
        String(yr) === prevCoords.year
      )
    );
  }, [granularity, selectedYear, selectedQuarter, selectedHalf, prevCoords, billsLog, gamesPurchases, trackerLib, billsServices]);

  // Monthly breakdown inside selected year (for Yearly Reports tab)
  const yearlyMonthsBreakdown = useMemo(() => {
    return MONTH_NAMES.map((mName, idx) => {
      const mNum = idx + 1;
      const ym = `${selectedYear}-${String(mNum).padStart(2, '0')}`;
      const bList = billsLog.filter((b) => b.date?.startsWith(ym));
      const gList = gamesPurchases.filter((p) => p.date?.startsWith(ym));
      const cList = trackerLib.filter((t) => normalizeStatus(t.status) === 'watched' && t.completedDate?.startsWith(ym));
      const aList = trackerLib.filter((t) => t.addedDate?.startsWith(ym));
      const ott = bList.filter((b) => getCategoryForService(b.service) === 'OTT').reduce((s, b) => s + b.amount, 0);
      const rech = bList.filter((b) => getCategoryForService(b.service) === 'Recharges').reduce((s, b) => s + b.amount, 0);
      const util = bList.filter((b) => getCategoryForService(b.service) === 'Utilities').reduce((s, b) => s + b.amount, 0);
      const gam = gList.reduce((s, p) => s + p.price, 0);
      return {
        label: `${mName} ${selectedYear}`,
        ott,
        rech,
        util,
        gam,
        total: ott + rech + util + gam,
        completedCount: cList.length,
        addedCount: aList.length,
      };
    });
  }, [selectedYear, billsLog, gamesPurchases, trackerLib, billsServices]);

  const topProvider = useMemo(() => {
    const map: Record<string, number> = {};
    periodBills.forEach((b) => {
      map[b.service] = (map[b.service] || 0) + (b.amount || 0);
    });
    const top = Object.entries(map).sort((a, b) => b[1] - a[1])[0];
    return top ? { name: top[0], amount: top[1] } : null;
  }, [periodBills]);

  const periodMultiplier = granularity === 'quarterly' ? 3 : granularity === 'half-yearly' ? 6 : 12;

  const periodBudgetStatus = useMemo(
    () =>
      computeBudgetProgress(periodBills, billsServices, periodGames, budgetCaps, {
        multiplier: periodMultiplier,
      }),
    [periodBills, billsServices, periodGames, budgetCaps, periodMultiplier]
  );

  const ottServicesList = useMemo(
    () => billsServices.filter((s) => s.category === 'OTT' && (s.status || 'Active') === 'Active'),
    [billsServices]
  );

  const whatIfResult = useMemo(() => {
    const annualOttSaved = ottServicesList
      .filter((s) => simPausedOtt.includes(s.name))
      .reduce((sum, s) => sum + (Number(s.cost) || 0) * getCycleAnnualMultiplier(s.cycle), 0);
    const annualGameSaved = simFreezeGames ? (budgetCaps.monthly.Gaming || 0) * 12 : 0;
    const totalAnnualSaved = Math.round(annualOttSaved + annualGameSaved);

    const newMonthlyPace = Math.max(0.1, backlogForecast.titlesPerMonth + simExtraTitlesPerMonth);
    const newPerDay = newMonthlyPace / 30.4375;
    const newDaysToClear =
      backlogForecast.pendingTotal > 0 ? Math.ceil(backlogForecast.pendingTotal / newPerDay) : 0;
    const daysSaved =
      backlogForecast.daysToClear > 0 ? Math.max(0, backlogForecast.daysToClear - newDaysToClear) : 0;

    const simDate = new Date();
    simDate.setDate(simDate.getDate() + newDaysToClear);
    const simDateStr =
      newDaysToClear > 0
        ? simDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : 'Now';

    return {
      totalAnnualSaved,
      annualOttSaved: Math.round(annualOttSaved),
      annualGameSaved: Math.round(annualGameSaved),
      newMonthlyPace,
      newDaysToClear,
      daysSaved,
      newDurationText: formatDurationBreakdown(newDaysToClear),
      simDateStr,
    };
  }, [ottServicesList, simPausedOtt, simFreezeGames, budgetCaps, backlogForecast, simExtraTitlesPerMonth]);

  // CSV Exporter
  const handleExportCsv = () => {
    const lines: string[] = [
      `Ledger & Reel ${mode === 'summary' ? 'Executive Summary' : 'Detailed Report'},${activePeriodLabel}`,
      `Compared Against,${prevCoords.label}`,
      `Generated On,${new Date().toISOString().slice(0, 10)}`,
      '',
      'SPENDING & PERIOD COMPARISON',
      `Active Period Outflow,${totalOutflow.toFixed(2)}`,
      `Previous Period (${prevCoords.label}) Outflow,${prevPeriodStats.totalOutflow.toFixed(2)}`,
      `Spending Change,${spendDelta.toFixed(2)}`,
      `Bills Spend,${billsSpend.toFixed(2)}`,
      `Gaming Spend,${gamesSpend.toFixed(2)}`,
      '',
      'ENTERTAINMENT & BACKLOG PILE FORECAST',
      `Watched in ${activePeriodLabel},${periodCompletedTitles.length}`,
      `Added in ${activePeriodLabel},${periodAddedTitles.length}`,
      `Total Pending Backlog Stack,${backlogForecast.pendingTotal}`,
      `Current Pace (Titles/Month),${backlogForecast.titlesPerMonth.toFixed(1)}`,
      `Estimated Time to Clear All Pending,${backlogForecast.durationText} (${backlogForecast.daysToClear} days)`,
      `Estimated Clear Date,${backlogForecast.estClearDateStr}`,
      '',
      'COMPARISON BREAKDOWN',
      'Period,OTT,Recharges,Utilities,Gaming,Total Spend,Completed,Added,Net Pile Change',
      ...comparisonRows.map(
        (r) =>
          `"${r.label}",${r.ott.toFixed(2)},${r.rech.toFixed(2)},${r.util.toFixed(2)},${r.gam.toFixed(2)},${r.total.toFixed(2)},${r.completedCount},${r.addedCount},${r.netPile}`
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Ledger_Reel_${mode}_${activePeriodLabel.replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page" style={{ paddingBottom: 52 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <PageHead
          title={mode === 'summary' ? `📋 Quick-Glance Summary · ${activePeriodLabel}` : `📑 Detailed Reports · ${activePeriodLabel}`}
          subtitle={
            mode === 'summary'
              ? `Spend comparison vs ${prevCoords.label} & Entertainment Backlog Pile clearance forecast`
              : `Full period ledger, YoY / QoQ / HoH matrices, receipts & completions for ${activePeriodLabel}`
          }
        />

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
          <button
            className="mini-btn"
            onClick={() => navigate(mode === 'summary' ? ROUTES.reportsDetailed : ROUTES.reportsSummary)}
            style={{ padding: '7px 12px', fontSize: 12.5, fontWeight: 700 }}
          >
            {mode === 'summary' ? '📑 Open Full Reports →' : '📋 Open Quick Summary →'}
          </button>
          <button
            className="mini-btn"
            onClick={() => {
              fetchBillsFromDb();
              fetchTrackerFromDb();
              fetchGamesFromDb();
            }}
            disabled={isSyncing}
            style={{ padding: '7px 12px', fontSize: 12.5 }}
          >
            {isSyncing ? 'Syncing...' : '🔄 Refresh DB'}
          </button>
          <button
            className="mini-btn"
            onClick={handleExportCsv}
            style={{ padding: '7px 12px', fontSize: 12.5, background: 'rgba(99,102,241,0.12)', color: 'var(--accent)', fontWeight: 700 }}
          >
            ⬇ Export CSV
          </button>
          <button className="mini-btn" onClick={() => window.print()} style={{ padding: '7px 12px', fontSize: 12.5 }}>
            🖨️ Print
          </button>
        </div>
      </div>

      {/* Period Filter Controls (Quarterly / Half-Yearly / Yearly + Year Selector) */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          padding: '12px 16px',
          borderRadius: 12,
          background: 'var(--card)',
          border: '1px solid var(--border)',
          marginBottom: 20,
        }}
      >
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            className={`chip ${granularity === 'quarterly' ? 'active' : ''}`}
            onClick={() => setGranularity('quarterly')}
          >
            📅 Quarterly
          </button>
          <button
            className={`chip ${granularity === 'half-yearly' ? 'active' : ''}`}
            onClick={() => setGranularity('half-yearly')}
          >
            🌓 Half-Yearly
          </button>
          <button
            className={`chip ${granularity === 'yearly' ? 'active' : ''}`}
            onClick={() => setGranularity('yearly')}
          >
            🗓️ Yearly
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {granularity === 'quarterly' && (
            <div style={{ display: 'flex', gap: 4 }}>
              {[1, 2, 3, 4].map((q) => (
                <button
                  key={q}
                  className={`chip ${selectedQuarter === q ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: 12, fontWeight: 700 }}
                  onClick={() => setSelectedQuarter(q)}
                >
                  Q{q}
                </button>
              ))}
            </div>
          )}

          {granularity === 'half-yearly' && (
            <div style={{ display: 'flex', gap: 4 }}>
              {[1, 2].map((h) => (
                <button
                  key={h}
                  className={`chip ${selectedHalf === h ? 'active' : ''}`}
                  style={{ padding: '4px 12px', fontSize: 12, fontWeight: 700 }}
                  onClick={() => setSelectedHalf(h)}
                >
                  H{h} ({h === 1 ? 'Jan–Jun' : 'Jul–Dec'})
                </button>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>Year:</span>
            <select
              className="inline-select"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              style={{ fontWeight: 700, padding: '5px 10px', fontSize: 13 }}
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SUMMARY MODE ONLY: KPI CARDS, FORECAST, BUDGET CHECK & SIMULATOR  */}
      {/* ================================================================= */}
      {mode === 'summary' && (
        <>
          <div className="kpi-grid" style={{ marginBottom: 18 }}>
        <div className="kpi-card" style={{ borderLeft: '4px solid #10B981' }}>
          <div className="kpi-label">{activePeriodLabel} Total Spend</div>
          <div className="kpi-val" style={{ color: '#10B981' }}>
            {formatMoney(Math.round(totalOutflow * 100) / 100, currency)}
          </div>
          <div className="kpi-delta" style={{ color: spendDelta > 0 ? '#EF4444' : '#10B981', fontWeight: 600 }}>
            {prevPeriodStats.totalOutflow > 0
              ? `${spendDelta >= 0 ? '▲ +' : '▼ -'}${formatMoney(Math.abs(Math.round(spendDelta)), currency)} (${
                  spendDeltaPct !== null ? `${spendDeltaPct >= 0 ? '+' : ''}${spendDeltaPct}%` : '–'
                }) vs ${prevCoords.label}`
              : `${prevCoords.label}: ${formatMoney(0, currency)} logged`}
          </div>
        </div>

        <div className="kpi-card" style={{ borderLeft: '4px solid #6366F1' }}>
          <div className="kpi-label">Bills Paid ({activePeriodLabel})</div>
          <div className="kpi-val" style={{ color: '#6366F1' }}>
            {formatMoney(Math.round(billsSpend * 100) / 100, currency)}
          </div>
          <div className="kpi-delta">
            {periodBills.length} bills · Prev ({prevCoords.label}): {formatMoney(Math.round(prevPeriodStats.billsAmt), currency)} (
            {billsDelta >= 0 ? '+' : '-'}
            {formatMoney(Math.abs(Math.round(billsDelta)), currency)})
          </div>
        </div>

        <div className="kpi-card" style={{ borderLeft: '4px solid #EC4899' }}>
          <div className="kpi-label">Titles Watched ({activePeriodLabel})</div>
          <div className="kpi-val" style={{ color: '#EC4899' }}>
            {periodCompletedTitles.length}{' '}
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--muted)' }}>completed</span>
          </div>
          <div className="kpi-delta">
            Prev ({prevCoords.label}): {prevPeriodStats.completedCount} (
            {completedDelta >= 0 ? `+${completedDelta}` : completedDelta}) · Added: +{periodAddedTitles.length}
          </div>
        </div>

        <div className="kpi-card" style={{ borderLeft: '4px solid #F59E0B' }}>
          <div className="kpi-label">Pending Backlog Pile</div>
          <div className="kpi-val" style={{ color: '#F59E0B' }}>
            {backlogForecast.pendingTotal}{' '}
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--muted)' }}>titles left</span>
          </div>
          <div className="kpi-delta" style={{ fontWeight: 600 }}>
            ⏳ {backlogForecast.daysToClear > 0 ? `${backlogForecast.durationText} to clear` : 'Log dates to forecast'}
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* ROW 2: BACKLOG STACK / PILE CLEARANCE FORECAST CARD                */}
      {/* ================================================================= */}
      <div
        className="chart-card"
        style={{
          marginBottom: 20,
          borderLeft: '4px solid #F59E0B',
          background: 'var(--card)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              📚 Backlog Stack &amp; Time-to-Clear Forecast
            </h3>
            <p className="sub" style={{ margin: '4px 0 0' }}>
              As you keep adding new titles, your pending pile grows. Based on your actual completion speed, here is how long it will take to finish every pending title:
            </p>
          </div>
          <span
            className={`badge ${backlogForecast.netPileChange > 0 ? 'warning' : 'success'}`}
            style={{ fontSize: 12, padding: '4px 10px' }}
          >
            {backlogForecast.netPileChange > 0
              ? `📈 Stack grew +${backlogForecast.netPileChange} in ${activePeriodLabel} (${periodAddedTitles.length} added vs ${periodCompletedTitles.length} watched)`
              : backlogForecast.netPileChange < 0
              ? `📉 Stack shrank ${backlogForecast.netPileChange} in ${activePeriodLabel} (${periodCompletedTitles.length} watched vs ${periodAddedTitles.length} added)`
              : `⚖️ Stack balanced in ${activePeriodLabel}`}
          </span>
        </div>

        {/* 4 Mini Forecast Tiles */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: 12,
            marginBottom: 14,
          }}
        >
          <div style={{ padding: '12px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 600 }}>TOTAL STACKED PENDING</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#F59E0B', marginTop: 4 }}>
              {backlogForecast.pendingTotal} titles
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>
              {backlogForecast.pendingMovies} movies · {backlogForecast.pendingSeries} series ({backlogForecast.pendingEpisodes.toLocaleString()} eps left)
            </div>
          </div>

          <div style={{ padding: '12px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 600 }}>YOUR WATCHING PACE</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#6366F1', marginTop: 4 }}>
              {backlogForecast.titlesPerMonth.toFixed(1)} <span style={{ fontSize: 13, fontWeight: 600 }}>/ mo</span>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>
              ~{backlogForecast.titlesPerWeek.toFixed(1)} titles/week ({backlogForecast.titlesPerDay.toFixed(2)}/day)
            </div>
          </div>

          <div style={{ padding: '12px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 600 }}>TIME TO COMPLETE ALL PENDING</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#10B981', marginTop: 4 }}>
              {backlogForecast.daysToClear > 0 ? backlogForecast.durationText : '–'}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>
              {backlogForecast.daysToClear > 0 ? `${backlogForecast.daysToClear} total days at current pace` : 'Need dated completions'}
            </div>
          </div>

          <div style={{ padding: '12px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 600 }}>ESTIMATED CLEAR DATE</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#EC4899', marginTop: 4 }}>
              {backlogForecast.estClearDateStr}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>
              If no new titles are added to pile
            </div>
          </div>
        </div>

        {/* Visual Progress Bar: Completed vs Pending Stack */}
        {backlogForecast.totalLibrary > 0 && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
              <span style={{ color: '#10B981', fontWeight: 600 }}>
                ✅ Completed: {backlogForecast.totalCompleted} ({Math.round((backlogForecast.totalCompleted / backlogForecast.totalLibrary) * 100)}%)
              </span>
              <span style={{ color: '#F59E0B', fontWeight: 600 }}>
                ⏳ Pending Pile: {backlogForecast.pendingTotal} ({Math.round((backlogForecast.pendingTotal / backlogForecast.totalLibrary) * 100)}%)
              </span>
            </div>
            <div style={{ height: 10, borderRadius: 6, overflow: 'hidden', display: 'flex', background: 'var(--border)' }}>
              <div
                style={{
                  width: `${(backlogForecast.totalCompleted / backlogForecast.totalLibrary) * 100}%`,
                  background: '#10B981',
                }}
              />
              <div
                style={{
                  width: `${(backlogForecast.pendingTotal / backlogForecast.totalLibrary) * 100}%`,
                  background: '#F59E0B',
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* EXECUTIVE QUICK-GLANCE NARRATIVE */}
      <div style={{ marginBottom: 20 }}>
        <InsightCard
          text={`${activePeriodLabel} vs ${prevCoords.label}: You spent ${formatMoney(
            Math.round(totalOutflow * 100) / 100,
            currency
          )} compared to ${formatMoney(Math.round(prevPeriodStats.totalOutflow * 100) / 100, currency)} in ${
            prevCoords.label
          } (${
            prevPeriodStats.totalOutflow > 0
              ? `${spendDelta >= 0 ? '+' : '-'}${formatMoney(Math.abs(Math.round(spendDelta)), currency)}`
              : 'baseline period'
          }). On the Tracker side, you watched ${periodCompletedTitles.length} titles and added ${
            periodAddedTitles.length
          }; clearing all ${backlogForecast.pendingTotal} titles currently in your pending stack will take ${
            backlogForecast.durationText
          } (around ${backlogForecast.estClearDateStr}).`}
        />
      </div>

      {/* PERIOD BUDGET CHECK + WHAT-IF DECISION SIMULATOR */}
      <div className="chart-row" style={{ marginBottom: 20 }}>
        <div className="chart-card" style={{ borderLeft: '4px solid #6366F1' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
                🎯 Period Budget Check · {activePeriodLabel} ({periodMultiplier}x monthly cap)
              </h3>
              <p className="sub" style={{ margin: '2px 0 0' }}>
                Actual: <strong>{formatMoney(periodBudgetStatus.totalActual, currency)}</strong> / Budget Cap:{' '}
                <strong>{formatMoney(periodBudgetStatus.totalCap, currency)}</strong> ({periodBudgetStatus.totalPct}%)
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <span
                className={`badge ${periodBudgetStatus.totalVariance >= 0 ? 'success' : 'danger'}`}
                style={{ fontSize: 11, fontWeight: 700 }}
              >
                {periodBudgetStatus.totalVariance >= 0
                  ? `${formatMoney(periodBudgetStatus.totalVariance, currency)} left`
                  : `${formatMoney(Math.abs(periodBudgetStatus.totalVariance), currency)} over`}
              </span>
              <button className="mini-btn" style={{ padding: '4px 10px', fontSize: 11.5 }} onClick={() => navigate(ROUTES.settings)}>
                ⚙️ Edit Caps
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {periodBudgetStatus.categories.map((c) => {
              const barColor = c.status === 'over' ? '#ef4444' : c.status === 'warn' ? '#f59e0b' : '#10b981';
              return (
                <div
                  key={c.category}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: 'var(--bg)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
                    <span style={{ fontWeight: 700 }}>{c.category}</span>
                    <span className="mono" style={{ color: barColor, fontWeight: 700 }}>
                      {formatMoney(c.actual, currency)} / {formatMoney(c.cap, currency)} ({c.pctUsed}% ·{' '}
                      {c.variance >= 0 ? `${formatMoney(c.variance, currency)} left` : `${formatMoney(Math.abs(c.variance), currency)} over`})
                    </span>
                  </div>
                  <div style={{ height: 8, borderRadius: 5, background: 'var(--border)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${c.pctUsed > 0 ? Math.max(4, Math.min(100, c.pctUsed)) : 0}%`,
                        height: '100%',
                        background: barColor,
                        borderRadius: 5,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="chart-card" style={{ borderLeft: '4px solid #ec4899' }}>
          <h3 style={{ margin: '0 0 2px', fontSize: 15, fontWeight: 800 }}>
            🧪 “What-If” Decision Simulator
          </h3>
          <p className="sub" style={{ margin: '0 0 12px' }}>
            Test pausing OTTs, freezing new game buys, or boosting watch speed
          </p>

          {/* Toggle OTT pauses */}
          <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--muted)', marginBottom: 6 }}>
            Click active OTTs to simulate pausing:
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            {ottServicesList.map((svc) => {
              const active = simPausedOtt.includes(svc.name);
              return (
                <button
                  key={svc.name}
                  className={`chip ${active ? 'active' : ''}`}
                  style={{ fontSize: 11.5, padding: '4px 10px' }}
                  onClick={() =>
                    setSimPausedOtt((prev) =>
                      prev.includes(svc.name) ? prev.filter((x) => x !== svc.name) : [...prev, svc.name]
                    )
                  }
                >
                  {active ? `⏸️ Paused ${svc.name}` : svc.name}
                </button>
              );
            })}
            <button
              className={`chip ${simFreezeGames ? 'active' : ''}`}
              style={{ fontSize: 11.5, padding: '4px 10px' }}
              onClick={() => setSimFreezeGames((v) => !v)}
            >
              {simFreezeGames ? '🛑 Gaming Freeze ON' : '🎮 Freeze New Games'}
            </button>
          </div>

          {/* Extra Titles/Month Slider */}
          <div style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
              <span style={{ fontWeight: 600 }}>Extra Titles Watched / Month:</span>
              <span className="mono" style={{ fontWeight: 800, color: '#ec4899' }}>
                +{simExtraTitlesPerMonth} / mo ({whatIfResult.newMonthlyPace.toFixed(1)} total/mo)
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={12}
              step={1}
              value={simExtraTitlesPerMonth}
              onChange={(e) => setSimExtraTitlesPerMonth(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>

          {/* Simulation Output */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div style={{ padding: '9px 11px', borderRadius: 8, background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)' }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--muted)' }}>SIMULATED YEARLY SAVINGS</div>
              <div className="mono" style={{ fontSize: 17, fontWeight: 800, color: '#10b981', marginTop: 2 }}>
                {formatMoney(whatIfResult.totalAnnualSaved, currency)} / yr
              </div>
            </div>
            <div style={{ padding: '9px 11px', borderRadius: 8, background: 'rgba(236,72,153,0.08)', border: '1px solid rgba(236,72,153,0.25)' }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--muted)' }}>NEW PILE CLEAR DATE</div>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#ec4899', marginTop: 2 }}>
                {whatIfResult.simDateStr}
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--muted)' }}>
                {whatIfResult.newDurationText} ({whatIfResult.daysSaved}d faster)
              </div>
            </div>
          </div>
        </div>
      </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              padding: '14px 18px',
              borderRadius: 12,
              background: 'var(--card)',
              border: '1px solid var(--border)',
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>Want full charts, YoY/QoQ tables, and itemized receipts?</div>
              <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 2 }}>
                Open the Detailed Reports page for comparison matrices, category breakdown, and every transaction &amp; completion log.
              </div>
            </div>
            <button
              className="btn-primary"
              style={{ padding: '8px 16px', fontSize: 13 }}
              onClick={() => navigate(ROUTES.reportsDetailed)}
            >
              📑 Open Detailed Reports →
            </button>
          </div>
        </>
      )}

      {/* ================================================================= */}
      {/* REPORTS MODE ONLY: CHARTS, MATRICES, CATEGORY PIE & ITEMIZED LOGS */}
      {/* ================================================================= */}
      {mode === 'reports' && (
        <>
          {/* Compact Period Ledger Header Strip */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
              gap: 12,
              marginBottom: 20,
            }}
          >
            <div style={{ padding: '12px 16px', borderRadius: 10, background: 'var(--card)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)' }}>BILLS LEDGER ({activePeriodLabel})</div>
              <div className="mono" style={{ fontSize: 18, fontWeight: 800, color: '#6366F1', marginTop: 4 }}>
                {formatMoney(Math.round(billsSpend), currency)}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{periodBills.length} recorded invoices</div>
            </div>
            <div style={{ padding: '12px 16px', borderRadius: 10, background: 'var(--card)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)' }}>GAMING PURCHASES ({activePeriodLabel})</div>
              <div className="mono" style={{ fontSize: 18, fontWeight: 800, color: '#F59E0B', marginTop: 4 }}>
                {formatMoney(Math.round(gamesSpend), currency)}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{periodGames.length} game purchases</div>
            </div>
            <div style={{ padding: '12px 16px', borderRadius: 10, background: 'var(--card)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)' }}>COMBINED OUTFLOW</div>
              <div className="mono" style={{ fontSize: 18, fontWeight: 800, color: '#10B981', marginTop: 4 }}>
                {formatMoney(Math.round(totalOutflow), currency)}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                Top: {topProvider ? topProvider.name : 'None'}
              </div>
            </div>
            <div style={{ padding: '12px 16px', borderRadius: 10, background: 'var(--card)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)' }}>TRACKER THROUGHPUT</div>
              <div className="mono" style={{ fontSize: 18, fontWeight: 800, color: '#EC4899', marginTop: 4 }}>
                {periodCompletedTitles.length} watched · +{periodAddedTitles.length} added
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{backlogForecast.pendingTotal} currently in stack</div>
            </div>
          </div>

          <div className="chart-row" style={{ marginBottom: 20 }}>
        <ChartCard
          title={`${activePeriodLabel} Spend vs ${prevCoords.label}`}
          sub="Side-by-side cash outflow comparison across Bills & Gaming"
        >
          <GroupedBarsChart
            labels={['Bills', 'Gaming', 'Total Outflow']}
            series={[
              {
                name: prevCoords.label,
                color: '#94A3B8',
                values: [
                  Math.round(prevPeriodStats.billsAmt),
                  Math.round(prevPeriodStats.gamesAmt),
                  Math.round(prevPeriodStats.totalOutflow),
                ],
              },
              {
                name: activePeriodLabel,
                color: '#6366F1',
                values: [Math.round(billsSpend), Math.round(gamesSpend), Math.round(totalOutflow)],
              },
            ]}
          />
        </ChartCard>

        <ChartCard
          title={`${activePeriodLabel} Monthly Trend`}
          sub="Month-by-month spend across the active period"
        >
          <BarsChart
            labels={periodMonthlyChart.labels}
            values={periodMonthlyChart.currentVals}
            color="#10B981"
          />
        </ChartCard>
      </div>

      {/* COMPARISON MATRIX TABLE */}
      <div className="table-card" style={{ marginBottom: 22, overflowX: 'auto' }}>
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'rgba(255,255,255,0.02)',
          }}
        >
          <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700 }}>
            📊{' '}
            {granularity === 'quarterly'
              ? `Quarter-over-Quarter Comparison (${selectedYear})`
              : granularity === 'half-yearly'
              ? `Half-Yearly Comparison (${selectedYear})`
              : `Year-over-Year Comparison (${parseInt(selectedYear, 10) - 1} → ${selectedYear} → ${
                  parseInt(selectedYear, 10) + 1
                })`}
          </h3>
          <span className="badge neutral">{dbConnected ? 'Live PostgreSQL' : 'Cached'}</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Period</th>
              <th className="mono" style={{ textAlign: 'right' }}>OTT</th>
              <th className="mono" style={{ textAlign: 'right' }}>Recharges</th>
              <th className="mono" style={{ textAlign: 'right' }}>Utilities</th>
              <th className="mono" style={{ textAlign: 'right' }}>Gaming</th>
              <th className="mono" style={{ textAlign: 'right' }}>Total Spend</th>
              <th className="mono" style={{ textAlign: 'right' }}>Watched</th>
              <th className="mono" style={{ textAlign: 'right' }}>Added</th>
              <th className="mono" style={{ textAlign: 'right' }}>Net Pile</th>
            </tr>
          </thead>
          <tbody>
            {comparisonRows.map((r, idx) => (
              <tr
                key={idx}
                style={{
                  background: r.isCurrent ? 'rgba(99, 102, 241, 0.12)' : r.isPrev ? 'rgba(148, 163, 184, 0.06)' : undefined,
                  fontWeight: r.isCurrent ? 700 : 400,
                }}
              >
                <td>
                  {r.label}
                  {r.isCurrent && (
                    <span className="badge success" style={{ marginLeft: 8, fontSize: 10, padding: '1px 6px' }}>
                      Current
                    </span>
                  )}
                  {r.isPrev && !r.isCurrent && (
                    <span className="badge neutral" style={{ marginLeft: 8, fontSize: 10, padding: '1px 6px' }}>
                      Previous
                    </span>
                  )}
                </td>
                <td className="mono" style={{ textAlign: 'right' }}>{r.ott > 0 ? formatMoney(r.ott, currency) : '–'}</td>
                <td className="mono" style={{ textAlign: 'right' }}>{r.rech > 0 ? formatMoney(r.rech, currency) : '–'}</td>
                <td className="mono" style={{ textAlign: 'right' }}>{r.util > 0 ? formatMoney(r.util, currency) : '–'}</td>
                <td className="mono" style={{ textAlign: 'right' }}>{r.gam > 0 ? formatMoney(r.gam, currency) : '–'}</td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700, color: r.total > 0 ? '#10B981' : 'var(--muted)' }}>
                  {r.total > 0 ? formatMoney(Math.round(r.total * 100) / 100, currency) : '–'}
                </td>
                <td className="mono" style={{ textAlign: 'right', color: '#EC4899' }}>{r.completedCount || '–'}</td>
                <td className="mono" style={{ textAlign: 'right' }}>{r.addedCount || '–'}</td>
                <td
                  className="mono"
                  style={{
                    textAlign: 'right',
                    fontWeight: 700,
                    color: r.netPile > 0 ? '#F59E0B' : r.netPile < 0 ? '#10B981' : 'var(--muted)',
                  }}
                >
                  {r.netPile > 0 ? `+${r.netPile}` : r.netPile < 0 ? String(r.netPile) : '0'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* FULL REPORTS MODE DETAILS (Category Pie, Annual Table & Lists) */}
      <div className="chart-row" style={{ marginBottom: 22 }}>
            <ChartCard
              title={`${activePeriodLabel} Category Outflow Share`}
              sub={`Top provider: ${topProvider ? `${topProvider.name} (${formatMoney(topProvider.amount, currency)})` : 'None'}`}
            >
              {categoryBreakdown.length > 0 ? (
                <PieChart slices={categoryBreakdown} />
              ) : (
                <div className="empty" style={{ padding: '40px 0' }}>
                  No expenditure logged during {activePeriodLabel}.
                </div>
              )}
            </ChartCard>

            <ChartCard
              title={`📦 Pending Backlog Queue Snapshot (${backlogForecast.pendingTotal})`}
              sub="Oldest/active items waiting in your stack right now"
            >
              <div style={{ maxHeight: 260, overflowY: 'auto' }}>
                <StatList
                  rows={trackerLib
                    .filter((t) => {
                      const ns = normalizeStatus(t.status);
                      return ns === 'watchlist' || ns === 'watching' || ns === 'paused' || ns === 'library';
                    })
                    .slice(0, 20)
                    .map((t): [string, string] => [
                      t.title,
                      `${t.type} · ${t.status}${t.addedDate ? ` (${formatDateShort(t.addedDate, dateFormat)})` : ''}`,
                    ])}
                />
              </div>
            </ChartCard>
          </div>

          {granularity === 'yearly' && (
            <div className="table-card" style={{ marginBottom: 22, overflowX: 'auto' }}>
              <div
                style={{
                  padding: '14px 18px',
                  borderBottom: '1px solid var(--border)',
                  background: 'rgba(255,255,255,0.02)',
                }}
              >
                <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700 }}>
                  🗓️ Month-by-Month Annual Report ({selectedYear})
                </h3>
              </div>
              <table>
                <thead>
                  <tr>
                    <th>Month</th>
                    <th className="mono" style={{ textAlign: 'right' }}>OTT</th>
                    <th className="mono" style={{ textAlign: 'right' }}>Recharges</th>
                    <th className="mono" style={{ textAlign: 'right' }}>Utilities</th>
                    <th className="mono" style={{ textAlign: 'right' }}>Gaming</th>
                    <th className="mono" style={{ textAlign: 'right' }}>Total</th>
                    <th className="mono" style={{ textAlign: 'right' }}>Watched</th>
                    <th className="mono" style={{ textAlign: 'right' }}>Added</th>
                  </tr>
                </thead>
                <tbody>
                  {yearlyMonthsBreakdown.map((m, idx) => (
                    <tr key={idx}>
                      <td style={{ fontWeight: 600 }}>{m.label}</td>
                      <td className="mono" style={{ textAlign: 'right' }}>{m.ott > 0 ? formatMoney(m.ott, currency) : '–'}</td>
                      <td className="mono" style={{ textAlign: 'right' }}>{m.rech > 0 ? formatMoney(m.rech, currency) : '–'}</td>
                      <td className="mono" style={{ textAlign: 'right' }}>{m.util > 0 ? formatMoney(m.util, currency) : '–'}</td>
                      <td className="mono" style={{ textAlign: 'right' }}>{m.gam > 0 ? formatMoney(m.gam, currency) : '–'}</td>
                      <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>{m.total > 0 ? formatMoney(m.total, currency) : '–'}</td>
                      <td className="mono" style={{ textAlign: 'right', color: '#EC4899' }}>{m.completedCount || '–'}</td>
                      <td className="mono" style={{ textAlign: 'right' }}>{m.addedCount || '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="chart-row">
            <ChartCard
              title={`🧾 Bills & Gaming Receipts (${activePeriodLabel})`}
              sub={`${periodBills.length} bills + ${periodGames.length} game purchases`}
            >
              {periodBills.length + periodGames.length > 0 ? (
                <StatList
                  rows={[
                    ...periodBills.map((b): [string, string] => [
                      `${b.service} (${getCategoryForService(b.service)})`,
                      `${formatMoney(b.amount, currency)} · ${formatDateShort(b.date, dateFormat)}`,
                    ]),
                    ...periodGames.map((p): [string, string] => [
                      `🎮 ${p.title} (${p.store || p.platform})`,
                      `${formatMoney(p.price, currency)} · ${formatDateShort(p.date, dateFormat)}`,
                    ]),
                  ]}
                />
              ) : (
                <div className="empty" style={{ padding: '24px 0' }}>
                  No payments or game purchases recorded in {activePeriodLabel}.
                </div>
              )}
            </ChartCard>

            <ChartCard
              title={`🎬 Completed Titles (${activePeriodLabel})`}
              sub={`${periodCompletedTitles.length} titles finished in this period`}
            >
              {periodCompletedTitles.length > 0 ? (
                <div style={{ maxHeight: 340, overflowY: 'auto' }}>
                  <StatList
                    rows={periodCompletedTitles.slice(0, 40).map((t): [string, string] => [
                      t.title,
                      `${t.type} · ${formatDateShort(t.completedDate, dateFormat)}`,
                    ])}
                  />
                </div>
              ) : (
                <div className="empty" style={{ padding: '24px 0' }}>
                  No completions logged with dates in {activePeriodLabel}.
                </div>
              )}
            </ChartCard>
          </div>
        </>
      )}
    </div>
  );
}
