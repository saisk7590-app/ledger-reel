import React, { useState, useEffect, useMemo } from 'react';
import {
  useAppStore,
  formatMoney,
  BILL_CATEGORIES,
} from '@data/store/useAppStore';
import { PageHead, StatList, InsightsList, ChartCard } from '@components/common/CommonUI';
import { BILLS_YEARS } from './BillsDashboardScreen';

interface MonthlySummaryItem {
  id?: string;
  year: number;
  month: string;
  monthNum: number;
  ott: number;
  recharges: number;
  utilities: number;
  total: number;
  notes: string;
}

interface YearlySummaryItem {
  id?: string;
  year: number;
  ottTotal: number;
  rechargeTotal: number;
  utilitiesTotal: number;
  overallTotal: number;
  isProjected: boolean;
  notes: string;
}

interface ServiceComparisonItem {
  id?: string;
  service: string;
  category: string;
  cycle: string;
  rate: number;
  y2026: number;
  y2027: number;
  y2028: number;
  y2029: number;
  y2030: number;
  y2031: number;
  multiYearTotal: number;
}

const DEFAULT_MONTHLY_SUMMARY: MonthlySummaryItem[] = [
  { year: 2026, month: 'Jan', monthNum: 1, ott: 0, recharges: 0, utilities: 0, total: 0, notes: '' },
  { year: 2026, month: 'Feb', monthNum: 2, ott: 0, recharges: 0, utilities: 0, total: 0, notes: '' },
  { year: 2026, month: 'Mar', monthNum: 3, ott: 0, recharges: 0, utilities: 0, total: 0, notes: '' },
  { year: 2026, month: 'Apr', monthNum: 4, ott: 0, recharges: 0, utilities: 0, total: 0, notes: '' },
  { year: 2026, month: 'May', monthNum: 5, ott: 699, recharges: 0, utilities: 3600, total: 4299, notes: 'ACTfibre (₹3,600), ETVwin (₹699)' },
  { year: 2026, month: 'Jun', monthNum: 6, ott: 649, recharges: 0, utilities: 2034, total: 2683, notes: 'Tata Sky (₹2,034), Netflix (₹649)' },
  { year: 2026, month: 'Jul', monthNum: 7, ott: 649, recharges: 979, utilities: 0, total: 1628, notes: 'Airtel (₹979), Netflix (₹649)' },
  { year: 2026, month: 'Aug', monthNum: 8, ott: 1574, recharges: 0, utilities: 0, total: 1574, notes: 'JioHotstar (₹1,099), Crunchyroll (₹475), Netflix (Paused)' },
  { year: 2026, month: 'Sep', monthNum: 9, ott: 1193, recharges: 5848, utilities: 0, total: 7041, notes: 'Jio Annual (₹3,599), Airtel Annual (₹2,249), Hotstar (₹1,193)' },
  { year: 2026, month: 'Oct', monthNum: 10, ott: 658, recharges: 0, utilities: 2356.82, total: 3014.82, notes: 'Tata Sky (₹1,650), ACTfibre (₹706.82), Netflix (₹499), Airtel Xstream (₹159)' },
  { year: 2026, month: 'Nov', monthNum: 11, ott: 658, recharges: 0, utilities: 3600, total: 4258, notes: 'ACTfibre (₹3,600), Netflix (₹499), Airtel Xstream (₹159)' },
  { year: 2026, month: 'Dec', monthNum: 12, ott: 0, recharges: 0, utilities: 0, total: 0, notes: 'Projected renewals' },
];

const DEFAULT_YEARLY_SUMMARY: YearlySummaryItem[] = [
  { year: 2026, ottTotal: 6080, rechargeTotal: 6827, utilitiesTotal: 11590.82, overallTotal: 24497.82, isProjected: false, notes: '2026 Actual payments logged' },
  { year: 2027, ottTotal: 10263, rechargeTotal: 5848, utilitiesTotal: 22536, overallTotal: 38647, isProjected: true, notes: 'Projected full-year recurring spend' },
  { year: 2028, ottTotal: 10263, rechargeTotal: 5848, utilitiesTotal: 22536, overallTotal: 38647, isProjected: true, notes: 'Projected full-year recurring spend' },
  { year: 2029, ottTotal: 10263, rechargeTotal: 5848, utilitiesTotal: 22536, overallTotal: 38647, isProjected: true, notes: 'Projected full-year recurring spend' },
  { year: 2030, ottTotal: 10263, rechargeTotal: 5848, utilitiesTotal: 22536, overallTotal: 38647, isProjected: true, notes: 'Projected full-year recurring spend' },
  { year: 2031, ottTotal: 10263, rechargeTotal: 5848, utilitiesTotal: 22536, overallTotal: 38647, isProjected: true, notes: 'Projected full-year recurring spend' },
];

const DEFAULT_SERVICE_COMPARISON: ServiceComparisonItem[] = [
  { service: 'ACTfibre', category: 'Utilities', cycle: 'Quarterly', rate: 3600, y2026: 7906.82, y2027: 14400, y2028: 14400, y2029: 14400, y2030: 14400, y2031: 14400, multiYearTotal: 79906.82 },
  { service: 'Airtel', category: 'Recharges', cycle: 'Yearly', rate: 2249, y2026: 3228, y2027: 2249, y2028: 2249, y2029: 2249, y2030: 2249, y2031: 2249, multiYearTotal: 14473 },
  { service: 'Airtel Xstream', category: 'OTT', cycle: 'Monthly', rate: 159, y2026: 318, y2027: 1908, y2028: 1908, y2029: 1908, y2030: 1908, y2031: 1908, multiYearTotal: 9858 },
  { service: 'Crunchyroll', category: 'OTT', cycle: 'Yearly', rate: 475, y2026: 475, y2027: 475, y2028: 475, y2029: 475, y2030: 475, y2031: 475, multiYearTotal: 2850 },
  { service: 'ETVwin', category: 'OTT', cycle: 'Yearly', rate: 699, y2026: 699, y2027: 699, y2028: 699, y2029: 699, y2030: 699, y2031: 699, multiYearTotal: 4194 },
  { service: 'Jio', category: 'Recharges', cycle: 'Yearly', rate: 3599, y2026: 3599, y2027: 3599, y2028: 3599, y2029: 3599, y2030: 3599, y2031: 3599, multiYearTotal: 21594 },
  { service: 'JioHotstar', category: 'OTT', cycle: 'Yearly', rate: 1193, y2026: 2292, y2027: 1193, y2028: 1193, y2029: 1193, y2030: 1193, y2031: 1193, multiYearTotal: 8257 },
  { service: 'Netflix', category: 'OTT', cycle: 'Monthly', rate: 499, y2026: 2296, y2027: 5988, y2028: 5988, y2029: 5988, y2030: 5988, y2031: 5988, multiYearTotal: 32236 },
  { service: 'Tata Sky', category: 'Utilities', cycle: 'Quarterly', rate: 2034, y2026: 3684, y2027: 8136, y2028: 8136, y2029: 8136, y2030: 8136, y2031: 8136, multiYearTotal: 44364 },
];

export function BillsStatsScreen() {
  const { billsServices, billsLog, currency, dbConnected, fetchBillsFromDb } = useAppStore();
  const [activeTab, setActiveTab] = useState<'all' | 'monthly' | 'yearly' | 'comparison'>('all');
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [catFilter, setCatFilter] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Live state from PostgreSQL API with offline fallbacks
  const [monthlyData, setMonthlyData] = useState<MonthlySummaryItem[]>(DEFAULT_MONTHLY_SUMMARY);
  const [yearlyData, setYearlyData] = useState<YearlySummaryItem[]>(DEFAULT_YEARLY_SUMMARY);
  const [comparisonData, setComparisonData] = useState<ServiceComparisonItem[]>(DEFAULT_SERVICE_COMPARISON);

  const billsLogHash = billsLog.map((b) => `${b.id}-${b.amount}-${b.date}`).join(';');
  const servicesHash = billsServices.map((s) => `${s.id || s.name}-${s.cost}-${s.cycle}`).join(';');

  useEffect(() => {
    // 1. Fetch Monthly Spending for active selectedYear
    fetch(`/api/bills/monthly-spending?year=${selectedYear}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setMonthlyData(data);
      })
      .catch(() => {});

    // 2. Fetch Yearly Summary (2026-2031)
    fetch('/api/bills/yearly-summary')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setYearlyData(data);
      })
      .catch(() => {});

    // 3. Fetch Service Comparison
    fetch('/api/bills/service-comparison')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setComparisonData(data);
      })
      .catch(() => {});
  }, [billsLogHash, servicesHash, selectedYear]);

  // Dynamic Monthly Spending derived live from billsLog + billsServices + live database summary
  const computedMonthlyData = useMemo<MonthlySummaryItem[]>(() => {
    const targetYear = parseInt(selectedYear, 10) || 2026;
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    // Normalized category mapping with standard aliases
    const normKey = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const svcCatMap: Record<string, string> = {
      'actfibre': 'Utilities',
      'act': 'Utilities',
      'actfibrenet': 'Utilities',
      'tatasky': 'Utilities',
      'airtel': 'Recharges',
      'jio': 'Recharges',
      'netflix': 'OTT',
      'airtelxstream': 'OTT',
      'crunchyroll': 'OTT',
      'etvwin': 'OTT',
      'jiohotstar': 'OTT',
    };
    billsServices.forEach((s) => {
      svcCatMap[normKey(s.name)] = s.category;
    });

    if (targetYear === 2026) {
      const monthlyMap: Record<number, { ott: number; recharges: number; utilities: number; total: number; notes: string[] }> = {};
      for (let m = 1; m <= 12; m++) {
        monthlyMap[m] = { ott: 0, recharges: 0, utilities: 0, total: 0, notes: [] };
      }

      billsLog.forEach((b) => {
        let y = 0;
        let m = 0;
        if (b.date) {
          const parts = b.date.split(/[-/]/);
          if (parts.length >= 2) {
            if (parts[0].length === 4 && parts[0] === '2026') {
              y = 2026;
              m = parseInt(parts[1], 10);
            } else if (parts[2] && parts[2].startsWith('2026')) {
              y = 2026;
              m = parseInt(parts[1], 10);
            }
          }
        }
        if (m < 1 || m > 12) {
          const fullMonths = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
          const shortMonths = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
          const mStr = (b.month || '').toLowerCase().trim();
          let idx = fullMonths.indexOf(mStr);
          if (idx === -1) idx = shortMonths.indexOf(mStr.slice(0, 3));
          if (idx !== -1) {
            m = idx + 1;
            y = 2026;
          }
        }

        if (y === 2026 && m >= 1 && m <= 12) {
          const cat = svcCatMap[normKey(b.service)] || 'OTT';
          const amt = Number(b.amount) || 0;
          if (cat === 'Utilities') monthlyMap[m].utilities += amt;
          else if (cat === 'Recharges') monthlyMap[m].recharges += amt;
          else monthlyMap[m].ott += amt;
          monthlyMap[m].total += amt;

          if (b.status === 'Paused') {
            monthlyMap[m].notes.push(`${b.service} (Paused)`);
          } else if (amt > 0) {
            monthlyMap[m].notes.push(`${b.service} (₹${Math.round(amt).toLocaleString('en-IN')})`);
          }
        }
      });

      return monthNames.map((name, idx) => {
        const mNum = idx + 1;
        const local = monthlyMap[mNum];
        const dbRow = monthlyData.find((d) => d.monthNum === mNum);

        const hasLive2026Logs = billsLog.some((b) => b.date && b.date.startsWith('2026'));
        const ott = hasLive2026Logs ? local.ott : (dbRow?.ott ?? local.ott);
        const recharges = hasLive2026Logs ? local.recharges : (dbRow?.recharges ?? local.recharges);
        const utilities = hasLive2026Logs ? local.utilities : (dbRow?.utilities ?? local.utilities);
        const total = ott + recharges + utilities;

        const combinedNotes = Array.from(
          new Set([
            ...local.notes,
            ...(dbRow?.notes ? dbRow.notes.split(', ').map((x) => x.trim()).filter(Boolean) : []),
          ])
        );
        const notes = combinedNotes.length > 0 
          ? combinedNotes.join(', ') 
          : (mNum === 12 ? 'Projected renewals' : (total === 0 ? 'No charges' : 'Regular monthly plan'));

        return {
          year: 2026,
          month: name,
          monthNum: mNum,
          ott: Math.round(ott * 100) / 100,
          recharges: Math.round(recharges * 100) / 100,
          utilities: Math.round(utilities * 100) / 100,
          total: Math.round(total * 100) / 100,
          notes,
        };
      });
    }

    // Forward Projected Years (2027..2031) - Dynamically computed from live billsServices & any logged bills
    const baseProjected: Record<number, { ott: number; recharges: number; utilities: number; notes: string[] }> = {};
    for (let m = 1; m <= 12; m++) {
      baseProjected[m] = { ott: 0, recharges: 0, utilities: 0, notes: [] };
    }

    // First check if user already logged actual bills for targetYear
    const yearActualLogs = billsLog.filter((b) => b.date && b.date.startsWith(String(targetYear)));
    const loggedMonthsSet = new Set<number>();
    yearActualLogs.forEach((b) => {
      const m = parseInt(b.date.split('-')[1] || '0', 10);
      if (m >= 1 && m <= 12) {
        loggedMonthsSet.add(m);
        const cat = svcCatMap[normKey(b.service)] || 'OTT';
        const amt = Number(b.amount) || 0;
        if (cat === 'Utilities') baseProjected[m].utilities += amt;
        else if (cat === 'Recharges') baseProjected[m].recharges += amt;
        else baseProjected[m].ott += amt;
        baseProjected[m].notes.push(`${b.service} (₹${Math.round(amt).toLocaleString('en-IN')})`);
      }
    });

    // For months without actual logs, project dynamically from active billsServices
    billsServices
      .filter((s) => s.status === 'Active')
      .forEach((s) => {
        const cLow = (s.cycle || 'Monthly').toLowerCase();
        const cat = s.category || 'OTT';
        const cost = Number(s.cost) || 0;
        const renStr = s.nextRenewal || s.renewalDate || '';
        const anchorMonth = renStr && renStr.length >= 7 ? parseInt(renStr.slice(5, 7), 10) : 1;

        const targetMonths: number[] = [];
        if (cLow.includes('month')) {
          for (let m = 1; m <= 12; m++) targetMonths.push(m);
        } else if (cLow.includes('quarter') || cLow.includes('90')) {
          const startM = anchorMonth >= 1 && anchorMonth <= 12 ? anchorMonth : 1;
          for (let offset = 0; offset < 12; offset += 3) {
            targetMonths.push(((startM - 1 + offset) % 12) + 1);
          }
        } else if (cLow.includes('180') || cLow.includes('half')) {
          const startM = anchorMonth >= 1 && anchorMonth <= 12 ? anchorMonth : 1;
          targetMonths.push(startM, ((startM - 1 + 6) % 12) + 1);
        } else {
          // Yearly / Annual
          targetMonths.push(anchorMonth >= 1 && anchorMonth <= 12 ? anchorMonth : 1);
        }

        targetMonths.forEach((m) => {
          if (loggedMonthsSet.has(m)) return;
          if (cat === 'Utilities') baseProjected[m].utilities += cost;
          else if (cat === 'Recharges') baseProjected[m].recharges += cost;
          else baseProjected[m].ott += cost;
          baseProjected[m].notes.push(`${s.name} (₹${Math.round(cost).toLocaleString('en-IN')})`);
        });
      });

    return monthNames.map((name, idx) => {
      const mNum = idx + 1;
      const row = baseProjected[mNum];
      const total = row.ott + row.recharges + row.utilities;
      return {
        year: targetYear,
        month: name,
        monthNum: mNum,
        ott: Math.round(row.ott * 100) / 100,
        recharges: Math.round(row.recharges * 100) / 100,
        utilities: Math.round(row.utilities * 100) / 100,
        total: Math.round(total * 100) / 100,
        notes: row.notes.length > 0 ? row.notes.join(', ') : 'No charges scheduled',
      };
    });
  }, [billsLog, billsServices, monthlyData, selectedYear]);

  // Dynamic per-service spending derived live from billsLog
  const liveSpendByService = useMemo(() => {
    const map: Record<string, number> = {};
    const normKey = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    billsLog.forEach((b) => {
      let is2026 = false;
      if (b.date && b.date.startsWith('2026')) is2026 = true;
      if (!is2026 && b.month) is2026 = true;
      if (is2026) {
        const k = normKey(b.service);
        map[k] = (map[k] || 0) + (Number(b.amount) || 0);
      }
    });
    return map;
  }, [billsLog]);

  const computedComparisonData = useMemo<ServiceComparisonItem[]>(() => {
    const baseList = comparisonData.length > 0 ? comparisonData : DEFAULT_SERVICE_COMPARISON;
    const normKey = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const serviceNames = Array.from(new Set([...baseList.map((s) => s.service), ...billsServices.map((s) => s.name)]));

    return serviceNames.map((name) => {
      const base = baseList.find((b) => b.service === name);
      const svc = billsServices.find((s) => s.name === name);
      const category = svc?.category || base?.category || 'OTT';
      const cycle = svc?.cycle || base?.cycle || 'Monthly';
      const rate = svc?.cost || base?.rate || 0;

      const mult = cycle === 'Monthly' ? 12 : cycle === 'Quarterly' ? 4 : 1;
      const projectedAnnual = rate * mult;

      const k = normKey(name);
      const hasLogsForService = billsLog.some((b) => normKey(b.service) === k);
      const actual2026 = hasLogsForService ? (liveSpendByService[k] || 0) : (base?.y2026 || 0);

      const y2027 = base?.y2027 || projectedAnnual;
      const y2028 = base?.y2028 || projectedAnnual;
      const y2029 = base?.y2029 || projectedAnnual;
      const y2030 = base?.y2030 || projectedAnnual;
      const y2031 = base?.y2031 || projectedAnnual;
      const multiYearTotal = Math.round((actual2026 + y2027 + y2028 + y2029 + y2030 + y2031) * 100) / 100;

      return {
        service: name,
        category,
        cycle,
        rate,
        y2026: actual2026,
        y2027,
        y2028,
        y2029,
        y2030,
        y2031,
        multiYearTotal,
      };
    });
  }, [comparisonData, billsServices, liveSpendByService, billsLog]);

  const computedYearlyData = useMemo<YearlySummaryItem[]>(() => {
    const actual2026Logs = billsLog.filter((b) => b.date && b.date.startsWith('2026'));
    const normKey = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const svcCatMap: Record<string, string> = {};
    billsServices.forEach((s) => {
      svcCatMap[normKey(s.name)] = s.category;
    });

    let act2026Ott = 0;
    let act2026Rech = 0;
    let act2026Util = 0;
    actual2026Logs.forEach((b) => {
      const cat = svcCatMap[normKey(b.service)] || 'OTT';
      const amt = Number(b.amount) || 0;
      if (cat === 'Utilities') act2026Util += amt;
      else if (cat === 'Recharges') act2026Rech += amt;
      else act2026Ott += amt;
    });
    const act2026Tot = act2026Ott + act2026Rech + act2026Util;

    const projOtt = billsServices
      .filter((s) => s.status === 'Active' && s.category === 'OTT')
      .reduce((sum, s) => sum + s.cost * (s.cycle === 'Monthly' ? 12 : s.cycle === 'Quarterly' ? 4 : 1), 0);
    const projRech = billsServices
      .filter((s) => s.status === 'Active' && s.category === 'Recharges')
      .reduce((sum, s) => sum + s.cost * (s.cycle === 'Monthly' ? 12 : s.cycle === 'Quarterly' ? 4 : 1), 0);
    const projUtil = billsServices
      .filter((s) => s.status === 'Active' && s.category === 'Utilities')
      .reduce((sum, s) => sum + s.cost * (s.cycle === 'Monthly' ? 12 : s.cycle === 'Quarterly' ? 4 : 1), 0);
    const projTot = projOtt + projRech + projUtil;

    const baseYearly = yearlyData.length > 0 ? yearlyData : DEFAULT_YEARLY_SUMMARY;
    return baseYearly.map((y: YearlySummaryItem) => {
      if (y.year === 2026 && actual2026Logs.length > 0) {
        return {
          ...y,
          ottTotal: Math.round(act2026Ott * 100) / 100,
          rechargeTotal: Math.round(act2026Rech * 100) / 100,
          utilitiesTotal: Math.round(act2026Util * 100) / 100,
          overallTotal: Math.round(act2026Tot * 100) / 100,
          isProjected: false,
          notes: `2026 Actual payments (${actual2026Logs.length} logged)`,
        };
      }
      if (y.year >= 2027 && billsServices.length > 0) {
        return {
          ...y,
          ottTotal: Math.round(projOtt * 100) / 100,
          rechargeTotal: Math.round(projRech * 100) / 100,
          utilitiesTotal: Math.round(projUtil * 100) / 100,
          overallTotal: Math.round(projTot * 100) / 100,
          isProjected: true,
        };
      }
      return y;
    });
  }, [billsLog, billsServices, yearlyData]);

  // Filter comparison data
  const filteredComparison = computedComparisonData.filter((s: ServiceComparisonItem) => {
    if (catFilter && s.category !== catFilter) return false;
    if (search && !s.service.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const ottServices = filteredComparison.filter((s: ServiceComparisonItem) => s.category === 'OTT');
  const utilAndRecharges = filteredComparison.filter((s: ServiceComparisonItem) => s.category !== 'OTT');

  const getColStyle = (yearStr: string, isHeader = false): React.CSSProperties => {
    if (selectedYear === yearStr) {
      return {
        background: 'rgba(99, 102, 241, 0.12)',
        color: isHeader ? 'var(--accent, #6366f1)' : undefined,
        fontWeight: isHeader ? 800 : 700,
      };
    }
    return {};
  };

  // Filtered monthly data
  const filteredMonthly = computedMonthlyData.filter((m: MonthlySummaryItem) => {
    if (catFilter === 'OTT' && m.ott === 0) return false;
    if (catFilter === 'Recharges' && m.recharges === 0) return false;
    if (catFilter === 'Utilities' && m.utilities === 0) return false;
    if (search && !m.notes.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const totOttSelected = computedMonthlyData.reduce((s: number, m: MonthlySummaryItem) => s + m.ott, 0);
  const totRechSelected = computedMonthlyData.reduce((s: number, m: MonthlySummaryItem) => s + m.recharges, 0);
  const totUtilSelected = computedMonthlyData.reduce((s: number, m: MonthlySummaryItem) => s + m.utilities, 0);
  const totAllSelected = totOttSelected + totRechSelected + totUtilSelected;

  // Dynamic peak month calculation
  const peakMonth = computedMonthlyData.reduce(
    (prev: MonthlySummaryItem, curr: MonthlySummaryItem) => (curr.total > prev.total ? curr : prev),
    computedMonthlyData[0] || { month: 'September', total: 7041, notes: 'Peak spend' },
  );

  const topCategory = [
    { name: 'Utilities', amount: totUtilSelected },
    { name: 'OTT', amount: totOttSelected },
    { name: 'Recharges', amount: totRechSelected },
  ].sort((a, b) => b.amount - a.amount)[0] || { name: 'Utilities', amount: totUtilSelected };

  const pills: { label: string; clear: () => void }[] = [];
  if (selectedYear !== '2026') pills.push({ label: `Year: ${selectedYear}`, clear: () => setSelectedYear('2026') });
  if (catFilter) pills.push({ label: `Category: ${catFilter}`, clear: () => setCatFilter(null) });
  if (search) pills.push({ label: `"${search}"`, clear: () => setSearch('') });

  return (
    <div className="page">
      <PageHead
        title="Bills stats"
        subtitle="Synchronized with Excel sheets: Monthly Spending, Yearly Summary & Service Comparison (2026–2031)"
      />

      {/* Database Connection Status Banner */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '10px 16px',
          borderRadius: 8,
          marginBottom: 16,
          backgroundColor: dbConnected ? 'rgba(34, 197, 94, 0.08)' : 'rgba(239, 68, 68, 0.08)',
          border: `1px solid ${dbConnected ? 'rgba(34, 197, 94, 0.25)' : 'rgba(239, 68, 68, 0.25)'}`,
          fontSize: 13,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              display: 'inline-block',
              width: 9,
              height: 9,
              borderRadius: '50%',
              backgroundColor: dbConnected ? '#22c55e' : '#ef4444',
              boxShadow: dbConnected ? '0 0 6px rgba(34, 197, 94, 0.8)' : '0 0 6px rgba(239, 68, 68, 0.8)',
            }}
          />
          <div>
            <span style={{ fontWeight: 600, color: dbConnected ? '#15803d' : '#b91c1c' }}>
              {dbConnected
                ? 'PostgreSQL Connected (pgAdmin 4 · ledger_reel_db) — Live Summary Tables'
                : 'PostgreSQL Backend Offline — Showing cached 2026–2031 tables'}
            </span>
            {!dbConnected && (
              <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>
                Run <code>python run.py</code> in <code>full-stack/backend</code> to connect live database.
              </div>
            )}
          </div>
        </div>
        <button
          className="mini-btn"
          onClick={() => {
            fetchBillsFromDb();
            fetch('/api/bills/monthly-spending?year=2026').then(r => r.ok ? r.json() : null).then(d => d && setMonthlyData(d));
            fetch('/api/bills/yearly-summary').then(r => r.ok ? r.json() : null).then(d => d && setYearlyData(d));
            fetch('/api/bills/service-comparison').then(r => r.ok ? r.json() : null).then(d => d && setComparisonData(d));
          }}
          style={{ padding: '6px 12px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}
        >
          🔄 Refresh DB Tables
        </button>
      </div>

      {/* Tabs */}
      <div className="filter-row" style={{ marginBottom: 16 }}>
        <button
          className={`chip ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          📊 All 3 Tables (Excel View)
        </button>
        <button
          className={`chip ${activeTab === 'monthly' ? 'active' : ''}`}
          onClick={() => setActiveTab('monthly')}
        >
          📅 Monthly Spending (2026)
        </button>
        <button
          className={`chip ${activeTab === 'yearly' ? 'active' : ''}`}
          onClick={() => setActiveTab('yearly')}
        >
          📈 Yearly Summary (2026–2031)
        </button>
        <button
          className={`chip ${activeTab === 'comparison' ? 'active' : ''}`}
          onClick={() => setActiveTab('comparison')}
        >
          📑 Service Comparison
        </button>
      </div>

      {/* Filter Row 1: Years Dropdown & Quick Selector */}
      <div className="filter-row" style={{ alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span className="filter-row-label">Year:</span>
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          style={{
            padding: '5px 12px',
            fontSize: 13,
            fontWeight: 700,
            borderRadius: 6,
            border: '1px solid var(--accent, #6366f1)',
            background: 'var(--card)',
            color: 'var(--text)',
            cursor: 'pointer',
          }}
          title="Select calendar year for Monthly & Yearly analysis"
        >
          {BILLS_YEARS.map((y) => {
            const yrObj = computedYearlyData.find((item) => String(item.year) === y);
            const yrAmt = yrObj ? formatMoney(Math.round(yrObj.overallTotal), currency) : '';
            return (
              <option key={y} value={y}>
                Year {y} {y === '2026' ? `· Real Actuals (${yrAmt})` : `· Projected Recurring (${yrAmt})`}
              </option>
            );
          })}
        </select>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {BILLS_YEARS.map((y) => (
            <button
              key={y}
              className={`chip ${selectedYear === y ? 'active' : ''}`}
              onClick={() => setSelectedYear(y)}
            >
              {y} {y === '2026' ? '· Actual' : '· Proj'}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Row 2: Category */}
      <div className="filter-row">
        <span className="filter-row-label">Category:</span>
        {BILL_CATEGORIES.map((c) => (
          <button
            key={c}
            className={`chip ${catFilter === c ? 'active' : ''}`}
            onClick={() => setCatFilter((prev) => (prev === c ? null : c))}
          >
            {c}
          </button>
        ))}
      </div>

      <input
        className="search"
        placeholder="Filter services or notes..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {pills.length > 0 && (
        <div className="filter-row" style={{ marginBottom: 14 }}>
          <span className="filter-row-label" style={{ width: 'auto' }}>
            Active filters:
          </span>
          {pills.map((p, idx) => (
            <button key={idx} className="chip active" onClick={p.clear}>
              {p.label} ✕
            </button>
          ))}
        </div>
      )}

      {/* Key Metric Cards */}
      <StatList
        rows={[
          [
            `${selectedYear} Total ${selectedYear === '2026' ? 'Actual Spend' : 'Projected Spend'}`,
            formatMoney(totAllSelected, currency),
          ],
          ['Active Tracked Services', billsServices.length],
          ['Top Spending Category', `${topCategory.name} (${formatMoney(topCategory.amount, currency)})`],
          ['Highest Spend Month', `${peakMonth.month} (${formatMoney(peakMonth.total, currency)}${peakMonth.notes ? ` · ${peakMonth.notes}` : ''})`],
          [
            `${selectedYear} Schedule`,
            selectedYear === '2026'
              ? `${billsLog.filter((b) => b.date && b.date.startsWith('2026')).length} payments logged · Live PostgreSQL actuals`
              : `12 months recurring schedule (${formatMoney(totAllSelected, currency)}/yr)`,
          ],
        ]}
      />

      <div style={{ marginTop: 16 }}>
        <InsightsList
          items={[
            `${topCategory.name} is your highest spending category in ${selectedYear}, totaling ${formatMoney(topCategory.amount, currency)}.`,
            `Total OTT spending in ${selectedYear} is ${formatMoney(totOttSelected, currency)} across ${billsServices.filter((s) => s.category === 'OTT').length} platforms.`,
            `${peakMonth.month} is the peak cash-out month of ${selectedYear} at ${formatMoney(peakMonth.total, currency)}${peakMonth.notes ? ` (${peakMonth.notes})` : ''}.`,
          ]}
        />
      </div>

      {/* ============================================================== */}
      {/* TABLE 1: Monthly Spending Table (Matches Excel 'Monthly Spending') */}
      {/* ============================================================== */}
      {(activeTab === 'all' || activeTab === 'monthly') && (
        <div className="chart-card" style={{ marginTop: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h3 style={{ margin: 0 }}>
                Table 1: Monthly Spending ({selectedYear} {selectedYear === '2026' ? 'Real Actuals' : 'Projected Schedule'})
              </h3>
              <p className="sub" style={{ margin: '4px 0 0' }}>
                {selectedYear === '2026'
                  ? 'Actual amounts billed and paid per category month-by-month in 2026'
                  : `Projected recurring monthly cash outflows for ${selectedYear} across active billing cycles`}
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--muted)' }}>Year Dropdown:</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                style={{
                  padding: '6px 12px',
                  fontSize: 13,
                  fontWeight: 700,
                  borderRadius: 6,
                  border: '1px solid var(--accent, #6366f1)',
                  background: 'var(--card)',
                  color: 'var(--text)',
                  cursor: 'pointer',
                }}
                title="Filter Table 1 by year"
              >
                {BILLS_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y} {y === '2026' ? '· Real Actuals' : '· Projections'}
                  </option>
                ))}
              </select>
              <span className="badge success">Excel Sheet: Monthly Spending</span>
            </div>
          </div>

          <div className="table-card" style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Month</th>
                  <th style={{ textAlign: 'right' }}>OTT</th>
                  <th style={{ textAlign: 'right' }}>Recharges</th>
                  <th style={{ textAlign: 'right' }}>Utilities</th>
                  <th style={{ textAlign: 'right' }}>Total</th>
                  <th>Key Payments & Highlights</th>
                </tr>
              </thead>
              <tbody>
                {filteredMonthly.map((m: MonthlySummaryItem) => (
                  <tr key={m.monthNum} style={{ background: m.total > 0 ? undefined : 'var(--bg-subtle)' }}>
                    <td style={{ fontWeight: 600 }}>{m.month}</td>
                    <td className="mono" style={{ textAlign: 'right' }}>
                      {m.ott > 0 ? formatMoney(m.ott, currency) : '–'}
                    </td>
                    <td className="mono" style={{ textAlign: 'right' }}>
                      {m.recharges > 0 ? formatMoney(m.recharges, currency) : '–'}
                    </td>
                    <td className="mono" style={{ textAlign: 'right' }}>
                      {m.utilities > 0 ? formatMoney(m.utilities, currency) : '–'}
                    </td>
                    <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                      {m.total > 0 ? formatMoney(m.total, currency) : '–'}
                    </td>
                    <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      {m.notes || (m.total === 0 ? 'No charges' : 'Regular monthly plan')}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ background: 'var(--bg-active)', fontWeight: 700, borderTop: '2px solid var(--border)' }}>
                  <td>{selectedYear} Total</td>
                  <td className="mono" style={{ textAlign: 'right' }}>{formatMoney(totOttSelected, currency)}</td>
                  <td className="mono" style={{ textAlign: 'right' }}>{formatMoney(totRechSelected, currency)}</td>
                  <td className="mono" style={{ textAlign: 'right' }}>{formatMoney(totUtilSelected, currency)}</td>
                  <td className="mono" style={{ textAlign: 'right', color: 'var(--primary)' }}>
                    {formatMoney(totAllSelected, currency)}
                  </td>
                  <td>
                    {selectedYear === '2026'
                      ? `${billsLog.filter((b) => b.date && b.date.startsWith('2026')).length} payments logged · Live DB actuals (${formatMoney(totAllSelected, currency)})`
                      : `Projected full-year recurring spend · Live model (${formatMoney(totAllSelected, currency)})`}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TABLE 2: Yearly Spending Table (Matches Excel 'Yearly Summary') */}
      {/* ============================================================== */}
      {(activeTab === 'all' || activeTab === 'yearly') && (
        <div className="chart-card" style={{ marginTop: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h3 style={{ margin: 0 }}>Table 2: Yearly Spending Summary (2026 to 2031)</h3>
              <p className="sub" style={{ margin: '4px 0 0' }}>
                2026 verified cash paid + 2027–2031 forward projections (Zero 2022 data) · Click any row to switch Year
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--muted)' }}>Year Dropdown:</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                style={{
                  padding: '6px 12px',
                  fontSize: 13,
                  fontWeight: 700,
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  background: 'var(--card)',
                  color: 'var(--text)',
                  cursor: 'pointer',
                }}
                title="Select Year to highlight"
              >
                {BILLS_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <span className="badge neutral">Excel Sheet: Yearly Summary</span>
            </div>
          </div>

          <div className="table-card" style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Year</th>
                  <th style={{ textAlign: 'right' }}>OTT Total</th>
                  <th style={{ textAlign: 'right' }}>Recharge Total</th>
                  <th style={{ textAlign: 'right' }}>Utilities Total</th>
                  <th style={{ textAlign: 'right' }}>Overall Total</th>
                  <th>Type</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {computedYearlyData.map((y: YearlySummaryItem) => {
                  const isSelected = String(y.year) === selectedYear;
                  return (
                    <tr
                      key={y.year}
                      onClick={() => setSelectedYear(String(y.year))}
                      style={{
                        cursor: 'pointer',
                        background: isSelected ? 'rgba(99, 102, 241, 0.12)' : undefined,
                        borderLeft: isSelected ? '4px solid var(--accent, #6366f1)' : undefined,
                        fontWeight: isSelected ? 600 : undefined,
                      }}
                      title={`Click to view ${y.year} monthly breakdown in Table 1`}
                    >
                      <td style={{ fontWeight: 700 }}>
                        {y.year}
                        {isSelected && (
                          <span
                            className="badge"
                            style={{
                              marginLeft: 8,
                              fontSize: 10.5,
                              padding: '2px 6px',
                              background: 'var(--accent, #6366f1)',
                              color: '#fff',
                            }}
                          >
                            Selected
                          </span>
                        )}
                      </td>
                      <td className="mono" style={{ textAlign: 'right' }}>
                        {formatMoney(y.ottTotal, currency)}
                      </td>
                      <td className="mono" style={{ textAlign: 'right' }}>
                        {formatMoney(y.rechargeTotal, currency)}
                      </td>
                      <td className="mono" style={{ textAlign: 'right' }}>
                        {formatMoney(y.utilitiesTotal, currency)}
                      </td>
                      <td className="mono" style={{ textAlign: 'right', fontWeight: 700, color: 'var(--primary)' }}>
                        {formatMoney(y.overallTotal, currency)}
                      </td>
                      <td>
                        <span className={`badge ${y.isProjected ? 'warn' : 'success'}`}>
                          {y.isProjected ? 'Projected' : 'Actual Paid'}
                        </span>
                      </td>
                      <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>{y.notes}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TABLE 3: Service Comparison Table (Matches Excel 'Service Comparison') */}
      {/* ============================================================== */}
      {(activeTab === 'all' || activeTab === 'comparison') && (
        <div className="chart-card" style={{ marginTop: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h3 style={{ margin: 0 }}>Table 3: Service Comparison (Cash Paid Per Year)</h3>
              <p className="sub" style={{ margin: '4px 0 0' }}>
                Per-service cash paid in 2026 and forward annual projections across 10 years · Active column: <strong>{selectedYear}</strong>
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--muted)' }}>Highlight Year:</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                style={{
                  padding: '6px 12px',
                  fontSize: 13,
                  fontWeight: 700,
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  background: 'var(--card)',
                  color: 'var(--text)',
                  cursor: 'pointer',
                }}
                title="Select column year to highlight"
              >
                {BILLS_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <span className="badge neutral">Excel Sheet: Service Comparison</span>
            </div>
          </div>

          {/* Section A: OTT Platforms */}
          <div style={{ marginTop: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8, color: 'var(--text-muted)' }}>
              ▶ OTT Platforms (Monthly + Yearly Plans)
            </div>
            <div className="table-card" style={{ overflowX: 'auto', marginBottom: 20 }}>
              <table>
                <thead>
                  <tr>
                    <th>Platform</th>
                    <th>Plan Cycle</th>
                    <th style={{ textAlign: 'right' }}>Rate</th>
                    <th style={{ textAlign: 'right', ...getColStyle('2026', true) }}>2026 (Actual)</th>
                    <th style={{ textAlign: 'right', ...getColStyle('2027', true) }}>2027</th>
                    <th style={{ textAlign: 'right', ...getColStyle('2028', true) }}>2028</th>
                    <th style={{ textAlign: 'right', ...getColStyle('2029', true) }}>2029</th>
                    <th style={{ textAlign: 'right', ...getColStyle('2030', true) }}>2030</th>
                    <th style={{ textAlign: 'right', ...getColStyle('2031', true) }}>2031</th>
                    <th style={{ textAlign: 'right' }}>Multi-Year Total</th>
                  </tr>
                </thead>
                <tbody>
                  {ottServices.map((s: ServiceComparisonItem) => (
                    <tr key={s.service}>
                      <td style={{ fontWeight: 600 }}>{s.service}</td>
                      <td><span className="badge neutral">{s.cycle}</span></td>
                      <td className="mono" style={{ textAlign: 'right' }}>{formatMoney(s.rate, currency)}</td>
                      <td className="mono" style={{ textAlign: 'right', fontWeight: 700, ...getColStyle('2026') }}>{formatMoney(s.y2026, currency)}</td>
                      <td className="mono" style={{ textAlign: 'right', ...getColStyle('2027') }}>{formatMoney(s.y2027, currency)}</td>
                      <td className="mono" style={{ textAlign: 'right', ...getColStyle('2028') }}>{formatMoney(s.y2028, currency)}</td>
                      <td className="mono" style={{ textAlign: 'right', ...getColStyle('2029') }}>{formatMoney(s.y2029, currency)}</td>
                      <td className="mono" style={{ textAlign: 'right', ...getColStyle('2030') }}>{formatMoney(s.y2030, currency)}</td>
                      <td className="mono" style={{ textAlign: 'right', ...getColStyle('2031') }}>{formatMoney(s.y2031, currency)}</td>
                      <td className="mono" style={{ textAlign: 'right', fontWeight: 700, color: 'var(--primary)' }}>
                        {formatMoney(s.multiYearTotal, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section B: Recharges & Utilities */}
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8, color: 'var(--text-muted)' }}>
              ▶ Recharges, DTH & Broadband
            </div>
            <div className="table-card" style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Category</th>
                    <th>Plan Cycle</th>
                    <th style={{ textAlign: 'right' }}>Rate</th>
                    <th style={{ textAlign: 'right', ...getColStyle('2026', true) }}>2026 (Actual)</th>
                    <th style={{ textAlign: 'right', ...getColStyle('2027', true) }}>2027</th>
                    <th style={{ textAlign: 'right', ...getColStyle('2028', true) }}>2028</th>
                    <th style={{ textAlign: 'right', ...getColStyle('2029', true) }}>2029</th>
                    <th style={{ textAlign: 'right', ...getColStyle('2030', true) }}>2030</th>
                    <th style={{ textAlign: 'right', ...getColStyle('2031', true) }}>2031</th>
                    <th style={{ textAlign: 'right' }}>Multi-Year Total</th>
                  </tr>
                </thead>
                <tbody>
                  {utilAndRecharges.map((s: ServiceComparisonItem) => (
                    <tr key={s.service}>
                      <td style={{ fontWeight: 600 }}>{s.service}</td>
                      <td><span className="badge neutral">{s.category}</span></td>
                      <td><span className="badge neutral">{s.cycle}</span></td>
                      <td className="mono" style={{ textAlign: 'right' }}>{formatMoney(s.rate, currency)}</td>
                      <td className="mono" style={{ textAlign: 'right', fontWeight: 700, ...getColStyle('2026') }}>{formatMoney(s.y2026, currency)}</td>
                      <td className="mono" style={{ textAlign: 'right', ...getColStyle('2027') }}>{formatMoney(s.y2027, currency)}</td>
                      <td className="mono" style={{ textAlign: 'right', ...getColStyle('2028') }}>{formatMoney(s.y2028, currency)}</td>
                      <td className="mono" style={{ textAlign: 'right', ...getColStyle('2029') }}>{formatMoney(s.y2029, currency)}</td>
                      <td className="mono" style={{ textAlign: 'right', ...getColStyle('2030') }}>{formatMoney(s.y2030, currency)}</td>
                      <td className="mono" style={{ textAlign: 'right', ...getColStyle('2031') }}>{formatMoney(s.y2031, currency)}</td>
                      <td className="mono" style={{ textAlign: 'right', fontWeight: 700, color: 'var(--primary)' }}>
                        {formatMoney(s.multiYearTotal, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
