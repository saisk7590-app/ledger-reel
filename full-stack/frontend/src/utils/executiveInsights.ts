import type {
  BillPayment,
  BillService,
  BudgetCaps,
  ExecutiveGoals,
  GameItem,
  GamePurchase,
  TrackerItem,
} from '@data/store/useAppStore';

export type BudgetCategoryKey = 'OTT' | 'Recharges' | 'Utilities' | 'Gaming';

export const BUDGET_CATEGORY_KEYS: BudgetCategoryKey[] = ['OTT', 'Recharges', 'Utilities', 'Gaming'];

export interface CategoryBudgetStatus {
  category: BudgetCategoryKey;
  cap: number;
  actual: number;
  variance: number; // positive = under budget, negative = over budget
  pctUsed: number;
  status: 'safe' | 'warn' | 'over';
  projectedMonthEnd?: number;
}

export interface ServiceRoiItem {
  name: string;
  category: string;
  cycle: string;
  cost: number;
  status: string;
  annualRunRate: number;
  dailyCost: number;
  paidInPeriod: number;
  paymentsCount: number;
  lastPaidDate: string | null;
  daysSinceLastPaid: number | null;
  matchedNotesCount: number;
  isReviewCandidate: boolean;
  reviewReason: string | null;
}

export interface GameRoiItem {
  id: string | number;
  title: string;
  platform: string;
  store: string;
  status: string;
  price: number;
  hours: number;
  costPerHour: number | null;
}

export interface CashflowItem {
  name: string;
  category: string;
  kind: 'committed' | 'discretionary' | 'radar';
  amount: number;
  dueDate: string;
  daysLeft: number;
  cycle: string;
}

export interface CashflowWindow {
  days: 30 | 60 | 90;
  committed: number;
  discretionary: number;
  totalBills: number;
  items: CashflowItem[];
}

export interface HygieneIssue {
  id: string;
  severity: 'high' | 'medium' | 'low';
  module: 'Bills' | 'Tracker' | 'Games';
  title: string;
  detail: string;
  route: string;
}

function normKey(s: string): string {
  return (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function resolveBillCategory(serviceName: string, billsServices: BillService[]): BudgetCategoryKey {
  const k = normKey(serviceName);
  const svc = billsServices.find((s) => normKey(s.name) === k);
  if (svc) {
    if (svc.category === 'Recharges') return 'Recharges';
    if (svc.category === 'Utilities') return 'Utilities';
    if (svc.category === 'OTT') return 'OTT';
  }
  if (k.includes('act') || k.includes('tata')) return 'Utilities';
  if (k === 'airtel' || k === 'jio') return 'Recharges';
  return 'OTT';
}

export function getCycleAnnualMultiplier(cycle: string): number {
  const c = (cycle || '').toLowerCase();
  const numMatch = c.match(/(\d+)/);
  if (c.includes('180')) return 2;
  if (numMatch) {
    const days = parseInt(numMatch[1], 10);
    if (days >= 20 && days <= 365) return 365 / days;
  }
  if (c.includes('quarter')) return 4;
  if (c.includes('half') || c.includes('semi')) return 2;
  if (c.includes('year') || c.includes('annual')) return 1;
  return 12;
}

export function computeBudgetProgress(
  billsLog: BillPayment[],
  billsServices: BillService[],
  gamesPurchases: GamePurchase[],
  budgetCaps: BudgetCaps,
  options: { monthYm?: string; year?: string; multiplier?: number }
): {
  categories: CategoryBudgetStatus[];
  totalCap: number;
  totalActual: number;
  totalVariance: number;
  totalPct: number;
  projectedTotalMonthEnd: number;
} {
  const mult = options.multiplier ?? 1;
  const filterDate = (d?: string | null) => {
    if (!d) return false;
    if (options.monthYm) return d.startsWith(options.monthYm);
    if (options.year) return d.startsWith(options.year);
    return true;
  };

  const actualByCat: Record<BudgetCategoryKey, number> = {
    OTT: 0,
    Recharges: 0,
    Utilities: 0,
    Gaming: 0,
  };

  billsLog.forEach((b) => {
    if (filterDate(b.date)) {
      const cat = resolveBillCategory(b.service, billsServices);
      actualByCat[cat] += Number(b.amount) || 0;
    }
  });

  gamesPurchases.forEach((p) => {
    if (filterDate(p.date)) {
      actualByCat.Gaming += Number(p.price) || 0;
    }
  });

  // Burn rate projection for monthYm
  let burnFactor = 1;
  if (options.monthYm && /^\d{4}-\d{2}$/.test(options.monthYm)) {
    const now = new Date();
    const nowYm = now.toISOString().slice(0, 7);
    const [yr, mo] = options.monthYm.split('-').map((n) => parseInt(n, 10));
    const daysInMonth = new Date(yr, mo, 0).getDate();
    if (options.monthYm === nowYm) {
      const elapsed = Math.max(1, now.getDate());
      burnFactor = daysInMonth / elapsed;
    }
  }

  const categories: CategoryBudgetStatus[] = BUDGET_CATEGORY_KEYS.map((cat) => {
    const cap = Math.round((budgetCaps.monthly[cat] || 0) * mult);
    const actual = Math.round(actualByCat[cat]);
    const variance = cap - actual;
    const pctUsed = cap > 0 ? Math.round((actual / cap) * 100) : actual > 0 ? 100 : 0;
    const status: 'safe' | 'warn' | 'over' = pctUsed >= 100 ? 'over' : pctUsed >= 75 ? 'warn' : 'safe';
    return {
      category: cat,
      cap,
      actual,
      variance,
      pctUsed,
      status,
      projectedMonthEnd: options.monthYm ? Math.round(actual * burnFactor) : undefined,
    };
  });

  const totalCap = categories.reduce((s, c) => s + c.cap, 0);
  const totalActual = categories.reduce((s, c) => s + c.actual, 0);
  const totalVariance = totalCap - totalActual;
  const totalPct = totalCap > 0 ? Math.round((totalActual / totalCap) * 100) : 0;
  const projectedTotalMonthEnd = options.monthYm ? Math.round(totalActual * burnFactor) : totalActual;

  return {
    categories,
    totalCap,
    totalActual,
    totalVariance,
    totalPct,
    projectedTotalMonthEnd,
  };
}

export function computeSubscriptionAndGamingRoi(
  billsServices: BillService[],
  billsLog: BillPayment[],
  trackerLib: TrackerItem[],
  gamesLib: GameItem[],
  gamesPurchases: GamePurchase[],
  yearFilter?: string
) {
  const todayMs = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00').getTime();

  const matchesYear = (d?: string | null) => (!yearFilter ? true : Boolean(d && d.startsWith(yearFilter)));

  const completedTitles = trackerLib.filter((t) => {
    const s = (t.status || '').toLowerCase().trim();
    return (s === 'completed' || s === 'watched') && (!yearFilter || matchesYear(t.completedDate));
  });

  // OTT & Recurring Subscription Audit
  const serviceRoiList: ServiceRoiItem[] = billsServices.map((svc) => {
    const key = normKey(svc.name);
    const svcLogs = billsLog
      .filter((b) => normKey(b.service) === key && matchesYear(b.date))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const allLogs = billsLog
      .filter((b) => normKey(b.service) === key)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const paidInPeriod = svcLogs.reduce((s, l) => s + (Number(l.amount) || 0), 0);
    const mult = getCycleAnnualMultiplier(svc.cycle);
    const annualRunRate = Math.round((Number(svc.cost) || 0) * mult);
    const dailyCost = Math.round((annualRunRate / 365) * 10) / 10;
    const lastPaidDate = allLogs[0]?.date || null;
    const daysSinceLastPaid = lastPaidDate
      ? Math.max(0, Math.round((todayMs - new Date(lastPaidDate.slice(0, 10) + 'T00:00:00').getTime()) / 86400000))
      : null;

    // Optional tag scan in trackerLib notes for explicit OTT mentions
    const aliases = [svc.name.toLowerCase()];
    if (key === 'jiohotstar') aliases.push('hotstar');
    if (key === 'airtelxstream') aliases.push('xstream');
    if (key === 'etvwin') aliases.push('etv');

    const matchedNotesCount = trackerLib.filter((t) => {
      const hay = `${t.notes || ''} ${t.availability || ''}`.toLowerCase();
      return aliases.some((a) => a && hay.includes(a));
    }).length;

    const isOtt = svc.category === 'OTT';
    const isActive = (svc.status || 'Active') === 'Active';
    const isMonthlyHighBurn = isOtt && isActive && annualRunRate >= 3000;
    const isStaleBilling = isActive && daysSinceLastPaid !== null && daysSinceLastPaid > 45 && svc.cycle === 'Monthly';
    const isReviewCandidate = isOtt && isActive && (isMonthlyHighBurn || isStaleBilling || matchedNotesCount === 0);

    let reviewReason: string | null = null;
    if (isStaleBilling) reviewReason = `Monthly bill last logged ${daysSinceLastPaid}d ago`;
    else if (isMonthlyHighBurn) reviewReason = `High OTT run-rate (${annualRunRate.toLocaleString('en-IN')}/yr)`;
    else if (isOtt && isActive && matchedNotesCount === 0 && annualRunRate >= 1000) {
      reviewReason = 'Active OTT — verify recent watch usage before auto-renewal';
    }

    return {
      name: svc.name,
      category: svc.category,
      cycle: svc.cycle,
      cost: Number(svc.cost) || 0,
      status: svc.status || 'Active',
      annualRunRate,
      dailyCost,
      paidInPeriod: Math.round(paidInPeriod),
      paymentsCount: svcLogs.length,
      lastPaidDate,
      daysSinceLastPaid,
      matchedNotesCount,
      isReviewCandidate,
      reviewReason,
    };
  });

  const ottPaidTotal = serviceRoiList
    .filter((s) => s.category === 'OTT')
    .reduce((sum, s) => sum + s.paidInPeriod, 0);
  const ottAnnualCommitment = serviceRoiList
    .filter((s) => s.category === 'OTT' && s.status === 'Active')
    .reduce((sum, s) => sum + s.annualRunRate, 0);
  const totalActiveAnnualCommitment = serviceRoiList
    .filter((s) => s.status === 'Active')
    .reduce((sum, s) => sum + s.annualRunRate, 0);

  const ottCostPerCompletedTitle =
    completedTitles.length > 0 ? Math.round(ottPaidTotal / completedTitles.length) : 0;

  // Gaming ROI
  const ownedGames = gamesLib.filter((g) => g.isOwned !== false && g.status !== 'Radar');
  const gameRoiList: GameRoiItem[] = ownedGames.map((g) => {
    const purchaseAmt =
      Number(g.price) ||
      gamesPurchases
        .filter((p) => normKey(p.title) === normKey(g.title))
        .reduce((s, p) => s + (Number(p.price) || 0), 0);
    const hrs = Number(g.hours ?? g.hoursPlayed) || 0;
    return {
      id: g.id,
      title: g.title,
      platform: g.platform || 'Unknown',
      store: g.store || 'Store',
      status: g.status || 'Backlog',
      price: purchaseAmt,
      hours: hrs,
      costPerHour: hrs > 0 ? Math.round(purchaseAmt / hrs) : null,
    };
  });

  const totalGamingCapital = gameRoiList.reduce((s, g) => s + g.price, 0);
  const totalGamingHours = gameRoiList.reduce((s, g) => s + g.hours, 0);
  const overallCostPerHour = totalGamingHours > 0 ? Math.round(totalGamingCapital / totalGamingHours) : 0;

  const unplayedPaidGames = gameRoiList.filter((g) => g.price > 0 && (g.hours === 0 || g.status === 'Backlog'));
  const lockedBacklogCapital = unplayedPaidGames.reduce((s, g) => s + g.price, 0);

  const playedWithPrice = gameRoiList.filter((g) => g.hours > 0 && g.price > 0);
  const bestValueGame = [...playedWithPrice].sort((a, b) => (a.costPerHour || 999999) - (b.costPerHour || 999999))[0] || null;
  const highestCostHourGame = [...playedWithPrice].sort((a, b) => (b.costPerHour || 0) - (a.costPerHour || 0))[0] || null;

  return {
    ottPaidTotal,
    ottAnnualCommitment,
    totalActiveAnnualCommitment,
    completedTitlesCount: completedTitles.length,
    ottCostPerCompletedTitle,
    serviceRoiList: serviceRoiList.sort((a, b) => b.annualRunRate - a.annualRunRate),
    zombieCandidates: serviceRoiList.filter((s) => s.isReviewCandidate),
    gameRoiList,
    totalGamingCapital,
    totalGamingHours,
    overallCostPerHour,
    lockedBacklogCapital,
    unplayedPaidGames,
    bestValueGame,
    highestCostHourGame,
  };
}

export function computeCashflowForecast(billsServices: BillService[], gamesLib: GameItem[]) {
  const todayMs = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00').getTime();

  const serviceItems: CashflowItem[] = billsServices
    .filter((s) => (s.status || 'Active') === 'Active')
    .map((s) => {
      const dueStr = s.nextRenewal || s.renewalDate || '';
      const dueMs = dueStr ? new Date(dueStr.slice(0, 10) + 'T00:00:00').getTime() : NaN;
      const daysLeft = !isNaN(dueMs) ? Math.round((dueMs - todayMs) / 86400000) : 9999;
      const kind: 'committed' | 'discretionary' =
        s.category === 'Utilities' || s.category === 'Recharges' ? 'committed' : 'discretionary';
      return {
        name: s.name,
        category: s.category || 'OTT',
        kind,
        amount: Number(s.cost) || 0,
        dueDate: dueStr,
        daysLeft,
        cycle: s.cycle || 'Monthly',
      };
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const overdueItems = serviceItems.filter((i) => i.daysLeft < 0);
  const overdueAmount = overdueItems.reduce((s, i) => s + i.amount, 0);

  const buildWindow = (days: 30 | 60 | 90): CashflowWindow => {
    const inWindow = serviceItems.filter((i) => i.daysLeft >= 0 && i.daysLeft <= days);
    const committed = inWindow.filter((i) => i.kind === 'committed').reduce((s, i) => s + i.amount, 0);
    const discretionary = inWindow.filter((i) => i.kind === 'discretionary').reduce((s, i) => s + i.amount, 0);
    return {
      days,
      committed: Math.round(committed),
      discretionary: Math.round(discretionary),
      totalBills: Math.round(committed + discretionary),
      items: inWindow,
    };
  };

  const radarGames = gamesLib.filter((g) => g.isOwned === false || g.status === 'Radar');
  const radarPipelineTotal = radarGames.reduce(
    (s, g) => s + (Number(g.radar?.targetPrice ?? g.targetPrice ?? g.price) || 0),
    0
  );

  return {
    overdueItems,
    overdueAmount: Math.round(overdueAmount),
    w30: buildWindow(30),
    w60: buildWindow(60),
    w90: buildWindow(90),
    radarCount: radarGames.length,
    radarPipelineTotal: Math.round(radarPipelineTotal),
  };
}

export function computeWipAndIntakeOutput(
  trackerLib: TrackerItem[],
  gamesLib: GameItem[],
  gamesPurchases: GamePurchase[],
  staleDays = 30
) {
  const todayMs = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00').getTime();

  const daysSince = (d?: string | null): number | null => {
    if (!d || d.length < 10) return null;
    const ms = new Date(d.slice(0, 10) + 'T00:00:00').getTime();
    if (isNaN(ms)) return null;
    return Math.round((todayMs - ms) / 86400000);
  };

  // Tracker Intake vs Output (last 90d & overall)
  const trackerCompletedAll = trackerLib.filter((t) => {
    const s = (t.status || '').toLowerCase();
    return s === 'completed' || s === 'watched';
  });
  const trackerAddedLast90 = trackerLib.filter((t) => {
    const d = daysSince(t.addedDate);
    return d !== null && d >= 0 && d <= 90;
  }).length;
  const trackerCompletedLast90 = trackerCompletedAll.filter((t) => {
    const d = daysSince(t.completedDate);
    return d !== null && d >= 0 && d <= 90;
  }).length;

  const trackerDebtRatio90 =
    trackerCompletedLast90 > 0
      ? Math.round((trackerAddedLast90 / trackerCompletedLast90) * 100) / 100
      : trackerAddedLast90 > 0
      ? trackerAddedLast90
      : 0;

  // Stale Watching WIP (> staleDays without completion)
  const staleWatching = trackerLib
    .filter((t) => (t.status || '').toLowerCase().trim() === 'watching')
    .map((t) => {
      const refDate = t.startedDate || t.addedDate;
      const age = daysSince(refDate);
      return { item: t, ageDays: age ?? 0 };
    })
    .filter((x) => x.ageDays >= staleDays || (x.item.epW || 0) === 0)
    .sort((a, b) => b.ageDays - a.ageDays);

  // Old queued items (> 180d)
  const staleBacklogQueue = trackerLib
    .filter((t) => {
      const s = (t.status || '').toLowerCase().trim();
      return s === 'want to watch' || s === 'watchlist' || s === 'plan to watch';
    })
    .map((t) => ({ item: t, ageDays: daysSince(t.addedDate) ?? 0 }))
    .filter((x) => x.ageDays >= 180)
    .sort((a, b) => b.ageDays - a.ageDays);

  // Games Intake vs Output
  const ownedGames = gamesLib.filter((g) => g.isOwned !== false && g.status !== 'Radar');
  const gamesCompleted = ownedGames.filter((g) => g.status === 'Completed');
  const gamesIntakeCount = Math.max(gamesPurchases.length, ownedGames.length);
  const gamesDebtRatio =
    gamesCompleted.length > 0 ? Math.round((gamesIntakeCount / gamesCompleted.length) * 100) / 100 : gamesIntakeCount;

  const staleGames = ownedGames
    .filter((g) => g.status === 'Playing' || g.status === 'Backlog')
    .map((g) => {
      const ref = g.startedDate || g.purchaseDate || g.date;
      const age = daysSince(ref) ?? 0;
      return { game: g, ageDays: age };
    })
    .filter((x) => x.game.status === 'Backlog' || x.ageDays >= staleDays)
    .sort((a, b) => b.ageDays - a.ageDays);

  return {
    trackerAddedLast90,
    trackerCompletedLast90,
    trackerDebtRatio90,
    staleWatching,
    staleBacklogQueue,
    gamesIntakeCount,
    gamesCompletedCount: gamesCompleted.length,
    gamesDebtRatio,
    staleGames,
  };
}

export function computeDataHygiene(
  trackerLib: TrackerItem[],
  billsServices: BillService[],
  billsLog: BillPayment[],
  gamesLib: GameItem[]
): { scorePct: number; issues: HygieneIssue[] } {
  const issues: HygieneIssue[] = [];
  const todayStr = new Date().toISOString().slice(0, 10);

  // 1. Completed tracker titles missing completedDate
  const missingCompDate = trackerLib.filter((t) => {
    const s = (t.status || '').toLowerCase();
    return (s === 'completed' || s === 'watched') && (!t.completedDate || t.completedDate.trim().length < 8);
  });
  if (missingCompDate.length > 0) {
    issues.push({
      id: 'tracker-missing-date',
      severity: 'medium',
      module: 'Tracker',
      title: `${missingCompDate.length} completed title(s) missing completion date`,
      detail: `Examples: ${missingCompDate.slice(0, 3).map((t) => t.title).join(', ')}`,
      route: '/tracker/library',
    });
  }

  // 2. Completed tracker titles where addedDate > completedDate
  const invertedDates = trackerLib.filter(
    (t) => t.addedDate && t.completedDate && t.addedDate.trim().length >= 8 && t.completedDate.trim().length >= 8 && t.addedDate > t.completedDate
  );
  if (invertedDates.length > 0) {
    issues.push({
      id: 'tracker-inverted-dates',
      severity: 'medium',
      module: 'Tracker',
      title: `${invertedDates.length} title(s) have Added On > Completed On`,
      detail: `Examples: ${invertedDates.slice(0, 3).map((t) => `${t.title} (${t.addedDate} > ${t.completedDate})`).join(', ')}`,
      route: '/tracker/library',
    });
  }

  // 3. Duplicate tracker titles (same normalized title + format/type)
  const seenTitles = new Map<string, number>();
  trackerLib.forEach((t) => {
    const k = `${normKey(t.title)}::${(t.format || t.type || '').toLowerCase()}`;
    seenTitles.set(k, (seenTitles.get(k) || 0) + 1);
  });
  const dupCount = Array.from(seenTitles.values()).filter((c) => c > 1).length;
  if (dupCount > 0) {
    issues.push({
      id: 'tracker-duplicates',
      severity: 'low',
      module: 'Tracker',
      title: `${dupCount} possible duplicate title(s) in catalog`,
      detail: 'Same normalized name & format found multiple times.',
      route: '/tracker/library',
    });
  }

  // 3. Bills log entries not matching an active service name cleanly
  const svcKeys = new Set(billsServices.map((s) => normKey(s.name)));
  const orphanLogs = billsLog.filter((b) => !svcKeys.has(normKey(b.service)));
  if (orphanLogs.length > 0) {
    const names = Array.from(new Set(orphanLogs.map((b) => b.service))).slice(0, 4).join(', ');
    issues.push({
      id: 'bills-orphan-logs',
      severity: 'medium',
      module: 'Bills',
      title: `${orphanLogs.length} bill payment(s) not linked to a registered service`,
      detail: `Unlinked names: ${names}`,
      route: '/bills/services',
    });
  }

  // 4. Overdue service renewals
  const overdueSvcs = billsServices.filter((s) => {
    const ren = s.nextRenewal || s.renewalDate || '';
    return (s.status || 'Active') === 'Active' && ren && ren < todayStr;
  });
  if (overdueSvcs.length > 0) {
    issues.push({
      id: 'bills-overdue',
      severity: 'high',
      module: 'Bills',
      title: `${overdueSvcs.length} subscription(s) past due renewal date`,
      detail: `Due: ${overdueSvcs.map((s) => s.name).join(', ')} — use 1-Click Mark Paid & Roll.`,
      route: '/bills/reminders',
    });
  }

  // 5. Owned games missing purchase price or 0 hours
  const ownedGames = gamesLib.filter((g) => g.isOwned !== false && g.status !== 'Radar');
  const unpricedOwned = ownedGames.filter((g) => !g.price || g.price <= 0);
  if (unpricedOwned.length > 0) {
    issues.push({
      id: 'games-missing-price',
      severity: 'low',
      module: 'Games',
      title: `${unpricedOwned.length} owned game(s) missing purchase price`,
      detail: `Affects accurate Cost/Hour ROI: ${unpricedOwned.slice(0, 3).map((g) => g.title).join(', ')}`,
      route: '/games/library',
    });
  }

  const penalty = issues.reduce((s, i) => s + (i.severity === 'high' ? 15 : i.severity === 'medium' ? 10 : 5), 0);
  const scorePct = Math.max(40, 100 - penalty);

  return { scorePct, issues };
}

export interface RecapWindowInfo {
  isDec31: boolean;
  isJanWindow: boolean;
  isRecapSeason: boolean;
  recapYear: string;
  daysRemainingInWindow: number;
}

export function getActiveRecapInfo(now: Date = new Date()): RecapWindowInfo {
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const yr = now.getFullYear();
  const isDec31 = month === 12 && day === 31;
  const isJanWindow = month === 1 && day >= 1 && day <= 31;
  const isRecapSeason = isDec31 || isJanWindow;
  const recapYear = isJanWindow ? String(yr - 1) : String(yr);
  const daysRemainingInWindow = isDec31 ? 32 : isJanWindow ? Math.max(1, 32 - day) : 0;
  return { isDec31, isJanWindow, isRecapSeason, recapYear, daysRemainingInWindow };
}

export function computeAnnualRecap(
  year: string,
  trackerLib: TrackerItem[],
  billsServices: BillService[],
  billsLog: BillPayment[],
  gamesLib: GameItem[],
  gamesPurchases: GamePurchase[]
) {
  const isCompleted = (t: TrackerItem) => {
    const s = (t.status || '').toLowerCase().trim();
    return s === 'completed' || s === 'watched';
  };
  const isMovie = (t: TrackerItem) =>
    (t.format || '').toLowerCase() === 'movie' || (t.type || '').toLowerCase().includes('movie');

  const watchedInYear = trackerLib.filter(
    (t) => isCompleted(t) && t.completedDate && t.completedDate.startsWith(year)
  );
  const moviesWatched = watchedInYear.filter(isMovie).length;
  const seriesWatched = watchedInYear.length - moviesWatched;
  const libraryEntriesAdded = trackerLib.filter((t) => t.addedDate && t.addedDate.startsWith(year)).length;
  const rewatchesLogged = watchedInYear.reduce((s, t) => s + Math.max(0, (Number(t.rewatchCount) || 1) - 1), 0);
  const episodesWatchedInYear = watchedInYear
    .filter((t) => !isMovie(t))
    .reduce((s, t) => s + (Number(t.epW) || Number(t.epT) || 0), 0);

  // Busiest watch month
  const watchMonthCounts: Record<string, number> = {};
  watchedInYear.forEach((t) => {
    const ym = (t.completedDate || '').slice(0, 7);
    if (ym.length === 7) watchMonthCounts[ym] = (watchMonthCounts[ym] || 0) + 1;
  });
  const busiestWatchEntry = Object.entries(watchMonthCounts).sort((a, b) => b[1] - a[1])[0];
  const busiestWatchMonth = busiestWatchEntry
    ? {
        label: new Date(busiestWatchEntry[0] + '-01T00:00:00').toLocaleDateString('en-US', {
          month: 'long',
          year: 'numeric',
        }),
        count: busiestWatchEntry[1],
      }
    : null;

  const mostRewatchedCandidate = [...trackerLib]
    .filter((t) => (Number(t.rewatchCount) || 0) > 1)
    .sort((a, b) => (Number(b.rewatchCount) || 0) - (Number(a.rewatchCount) || 0))[0];
  const mostRewatchedTitle = mostRewatchedCandidate
    ? { title: mostRewatchedCandidate.title, count: Number(mostRewatchedCandidate.rewatchCount) || 1 }
    : null;

  const industryCounts: Record<string, number> = {};
  const languageCounts: Record<string, number> = {};
  watchedInYear.forEach((t) => {
    const ind = t.industry || 'Other';
    const lang = t.language || 'Other';
    industryCounts[ind] = (industryCounts[ind] || 0) + 1;
    languageCounts[lang] = (languageCounts[lang] || 0) + 1;
  });
  const topIndustryEntry = Object.entries(industryCounts).sort((a, b) => b[1] - a[1])[0];
  const topLanguageEntry = Object.entries(languageCounts).sort((a, b) => b[1] - a[1])[0];

  const topRatedTitles = watchedInYear
    .filter((t) => (t.rating || 0) > 0)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    .slice(0, 3);

  const yearBills = billsLog.filter((b) => b.date && b.date.startsWith(year));
  const yearGames = gamesPurchases.filter((p) => p.date && p.date.startsWith(year));

  const billsPaidTotal = Math.round(yearBills.reduce((s, b) => s + (Number(b.amount) || 0), 0));
  const gamesSpentTotal = Math.round(yearGames.reduce((s, p) => s + (Number(p.price) || 0), 0));
  const totalAmountPaid = billsPaidTotal + gamesSpentTotal;

  const categorySpend: Record<BudgetCategoryKey, number> = {
    OTT: 0,
    Recharges: 0,
    Utilities: 0,
    Gaming: gamesSpentTotal,
  };
  const serviceTotals: Record<string, number> = {};
  const monthTotals: Record<string, number> = {};

  yearBills.forEach((b) => {
    const cat = resolveBillCategory(b.service, billsServices);
    const amt = Number(b.amount) || 0;
    categorySpend[cat] += amt;
    serviceTotals[b.service] = (serviceTotals[b.service] || 0) + amt;
    const ym = b.date.slice(0, 7);
    monthTotals[ym] = (monthTotals[ym] || 0) + amt;
  });
  yearGames.forEach((p) => {
    const ym = p.date.slice(0, 7);
    monthTotals[ym] = (monthTotals[ym] || 0) + (Number(p.price) || 0);
  });

  const topServiceEntry = Object.entries(serviceTotals).sort((a, b) => b[1] - a[1])[0];
  const topMonthEntry = Object.entries(monthTotals).sort((a, b) => b[1] - a[1])[0];
  const topMonthLabel = topMonthEntry
    ? new Date(topMonthEntry[0] + '-01T00:00:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'N/A';

  const ownedGames = gamesLib.filter((g) => g.isOwned !== false && g.status !== 'Radar');
  const totalGamingHours = ownedGames.reduce((s, g) => s + (Number(g.hours ?? g.hoursPlayed) || 0), 0);
  const topPlayedRaw = [...ownedGames]
    .filter((g) => (Number(g.hours ?? g.hoursPlayed) || 0) > 0)
    .sort((a, b) => (Number(b.hours ?? b.hoursPlayed) || 0) - (Number(a.hours ?? a.hoursPlayed) || 0))[0];
  const topPlayedGame = topPlayedRaw
    ? {
        title: topPlayedRaw.title,
        hours: Number(topPlayedRaw.hours ?? topPlayedRaw.hoursPlayed) || 0,
        platform: topPlayedRaw.platform || 'PC',
      }
    : null;

  const bestValRaw = [...ownedGames]
    .filter((g) => (Number(g.hours ?? g.hoursPlayed) || 0) > 0 && (Number(g.price) || 0) > 0)
    .sort((a, b) => {
      const ca = (Number(a.price) || 0) / (Number(a.hours ?? a.hoursPlayed) || 1);
      const cb = (Number(b.price) || 0) / (Number(b.hours ?? b.hoursPlayed) || 1);
      return ca - cb;
    })[0];
  const bestValueGame = bestValRaw
    ? {
        title: bestValRaw.title,
        costPerHour: Math.round((Number(bestValRaw.price) || 0) / (Number(bestValRaw.hours ?? bestValRaw.hoursPlayed) || 1)),
        hours: Number(bestValRaw.hours ?? bestValRaw.hoursPlayed) || 0,
      }
    : null;

  const pendingBacklogCount = trackerLib.filter((t) => {
    const s = (t.status || '').toLowerCase().trim();
    return s === 'want to watch' || s === 'watchlist' || s === 'watching' || s === 'paused' || s === 'plan to watch';
  }).length;

  const pausedSeriesList = trackerLib
    .filter((t) => normalizeStatusLite(t.status) === 'paused')
    .slice(0, 4)
    .map((t) => ({ title: t.title, epW: t.epW || 0, epT: t.epT || 0 }));

  const radarGamesList = gamesLib
    .filter((g) => g.isOwned === false || g.status === 'Radar')
    .slice(0, 4)
    .map((g) => ({ title: g.title, targetPrice: Number(g.radar?.targetPrice ?? g.targetPrice ?? g.price) || 0 }));

  // Previous Year Comparison
  const prevYr = String((parseInt(year, 10) || 2026) - 1);
  const prevWatched = trackerLib.filter(
    (t) => isCompleted(t) && t.completedDate && t.completedDate.startsWith(prevYr)
  ).length;
  const prevAdded = trackerLib.filter((t) => t.addedDate && t.addedDate.startsWith(prevYr)).length;
  const prevPaid = Math.round(
    billsLog.filter((b) => b.date && b.date.startsWith(prevYr)).reduce((s, b) => s + (Number(b.amount) || 0), 0) +
      gamesPurchases.filter((p) => p.date && p.date.startsWith(prevYr)).reduce((s, p) => s + (Number(p.price) || 0), 0)
  );

  const watchedDelta = watchedInYear.length - prevWatched;
  const spendDelta = totalAmountPaid - prevPaid;
  const watchedDeltaPct = prevWatched > 0 ? Math.round((watchedDelta / prevWatched) * 100) : null;
  const spendDeltaPct = prevPaid > 0 ? Math.round((spendDelta / prevPaid) * 100) : null;

  // Persona Badge
  const topInd = topIndustryEntry ? topIndustryEntry[0] : 'Cinema';
  const personaTitle =
    watchedInYear.length >= 25
      ? `${topInd} Binge Architect`
      : watchedInYear.length >= 10
      ? `${topInd} & Story Curator`
      : yearGames.length > 0
      ? 'Selective Tactician'
      : 'Ledger & Reel Explorer';
  const personaSub = `${
    yearGames.length <= 5 ? 'Disciplined Gamer' : 'Active Collector'
  } · ${libraryEntriesAdded > watchedInYear.length ? 'Catalog Builder' : 'Backlog Crusher'}`;

  return {
    year,
    prevYr,
    moviesWatched,
    seriesWatched,
    totalWatched: watchedInYear.length,
    episodesWatchedInYear,
    libraryEntriesAdded,
    rewatchesLogged,
    busiestWatchMonth,
    mostRewatchedTitle,
    topIndustry: topIndustryEntry ? { name: topIndustryEntry[0], count: topIndustryEntry[1] } : null,
    topLanguage: topLanguageEntry ? { name: topLanguageEntry[0], count: topLanguageEntry[1] } : null,
    topRatedTitles,
    billsPaidTotal,
    billsCount: yearBills.length,
    gamesSpentTotal,
    gamesBoughtCount: yearGames.length,
    totalAmountPaid,
    categorySpend,
    topService: topServiceEntry ? { name: topServiceEntry[0], amount: Math.round(topServiceEntry[1]) } : null,
    topMonth: topMonthEntry ? { label: topMonthLabel, amount: Math.round(topMonthEntry[1]) } : null,
    totalGamingHours,
    topPlayedGame,
    bestValueGame,
    pendingBacklogCount,
    pausedSeriesList,
    radarGamesList,
    prevComparison: {
      prevYr,
      prevWatched,
      prevAdded,
      prevPaid,
      watchedDelta,
      watchedDeltaPct,
      spendDelta,
      spendDeltaPct,
    },
    yearPersona: { title: personaTitle, sub: personaSub },
  };
}

function normalizeStatusLite(s?: string): string {
  const k = (s || '').toLowerCase().trim();
  if (k === 'paused' || k === 'on hold' || k === 'on-hold') return 'paused';
  return k;
}
