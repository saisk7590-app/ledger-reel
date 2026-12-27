import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useAppStore,
  TrackerItem,
  normalizeStatus,
  isMovieType,
  formatDateShort,
} from '@data/store/useAppStore';
import { PageHead, ChartCard } from '@components/common/CommonUI';
import { ROUTES } from '@app/router/routes';

export function TrackerAnalyticsScreen() {
  const navigate = useNavigate();
  const { trackerLib, fetchTrackerFromDb, dateFormat } = useAppStore();

  const [heatmapYear, setHeatmapYear] = useState<number>(2026);
  const [tooltip, setTooltip] = useState<{
    text: string;
    sub?: string;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    fetchTrackerFromDb();
  }, [fetchTrackerFromDb]);

  // =========================================================================
  // SECTION 1: BINGE SPEED & REWATCH METRICS
  // =========================================================================
  const velocityMetrics = useMemo(() => {
    const completed = trackerLib.filter(
      (t) => normalizeStatus(t.status) === 'watched'
    );
    const completedCount = completed.length;

    // Calculate watch durations from actual start->completion (startedDate->completedDate or season from->to)
    const durations: number[] = [];
    completed.forEach((t) => {
      if (t.startedDate && t.completedDate) {
        const d1 = new Date(t.startedDate + 'T00:00:00').getTime();
        const d2 = new Date(t.completedDate + 'T00:00:00').getTime();
        if (!isNaN(d1) && !isNaN(d2) && d2 >= d1) {
          durations.push(Math.max(1, Math.round((d2 - d1) / 86400000) + (d2 === d1 ? 0 : 0)));
        }
      } else if (t.seasons && t.seasons.length > 0) {
        t.seasons.forEach((s) => {
          if (s.from && s.to) {
            const d1 = new Date(s.from + 'T00:00:00').getTime();
            const d2 = new Date(s.to + 'T00:00:00').getTime();
            if (!isNaN(d1) && !isNaN(d2) && d2 >= d1) {
              durations.push(Math.max(1, Math.round((d2 - d1) / 86400000)));
            }
          }
        });
      }
    });
    // Fallback if no explicit startedDate exists yet: use same-week completions (<= 14 days from added)
    if (durations.length === 0) {
      completed.forEach((t) => {
        if (t.addedDate && t.completedDate) {
          const d1 = new Date(t.addedDate + 'T00:00:00').getTime();
          const d2 = new Date(t.completedDate + 'T00:00:00').getTime();
          if (!isNaN(d1) && !isNaN(d2) && d2 >= d1) {
            durations.push(Math.max(1, Math.round((d2 - d1) / 86400000)));
          }
        }
      });
    }

    const watching = trackerLib.filter(
      (t) => normalizeStatus(t.status) === 'watching'
    );
    const ongoingDays = watching.map((t) => {
      const d1 = new Date(t.startedDate || t.addedDate).getTime();
      return !isNaN(d1) ? Math.max(1, Math.round((Date.now() - d1) / 86400000)) : 0;
    });
    const longestOngoing = ongoingDays.length ? Math.max(...ongoingDays) : 0;

    const fastest = durations.length ? Math.min(...durations) : 0;
    const slowestCompleted = durations.length ? Math.max(...durations) : 0;
    const slowestVal = Math.max(slowestCompleted, longestOngoing || 0);

    const avgVal = durations.length
      ? (durations.reduce((a, b) => a + b, 0) / durations.length).toFixed(1)
      : '0.0';

    // Rewatch Index Calculation
    const totalRewatchPlays = trackerLib.reduce((acc, t) => {
      const r = Number(t.rewatchCount) || 0;
      return acc + (r > 1 ? r - 1 : 0);
    }, 0);

    const rewatchIndexPct =
      completedCount > 0
        ? ((totalRewatchPlays / completedCount) * 100).toFixed(1)
        : '0.0';

    return {
      fastest: `${fastest}d`,
      slowest: `${slowestVal}d`,
      avg: `${avgVal}d`,
      rewatchIndexPct: `${rewatchIndexPct}%`,
      totalRewatchPlays,
      completedCount,
    };
  }, [trackerLib]);

  // =========================================================================
  // SECTION 2: WATCHING STREAK & CALENDAR HEATMAP (Completed & Watching Only)
  // =========================================================================
  const heatmapData = useMemo(() => {
    const nowLocal = new Date();
    const todayStr = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, '0')}-${String(
      nowLocal.getDate()
    ).padStart(2, '0')}`;
    const yearStart = new Date(heatmapYear, 0, 1);
    const yearEnd = new Date(heatmapYear, 11, 31);

    const activityMap: Record<
      string,
      { count: number; actions: string[]; titles: Set<string> }
    > = {};

    const addAction = (key: string, actionDesc: string, title: string, prioritize = false) => {
      if (!activityMap[key]) {
        activityMap[key] = { count: 0, actions: [], titles: new Set() };
      }
      if (!activityMap[key].titles.has(title)) {
        activityMap[key].count += 1;
        activityMap[key].titles.add(title);
      }
      if (!activityMap[key].actions.includes(actionDesc)) {
        if (prioritize) {
          activityMap[key].actions.unshift(actionDesc);
        } else {
          activityMap[key].actions.push(actionDesc);
        }
      }
    };

    const registerDay = (dateStr: string, actionDesc: string, title: string, prioritize = false) => {
      if (!dateStr || dateStr.length < 10) return;
      const key = dateStr.slice(0, 10);
      addAction(key, actionDesc, title, prioritize);
    };

    const registerRange = (
      fromStr: string | null | undefined,
      toStr: string | null | undefined,
      title: string,
      isStillWatching: boolean,
      partLabel?: string
    ) => {
      if (!fromStr || fromStr.length < 10) return;
      const fromKey = fromStr.slice(0, 10);
      const toKey = toStr && toStr.length >= 10 ? toStr.slice(0, 10) : (isStillWatching ? todayStr : fromKey);

      const from = new Date(fromKey + 'T00:00:00');
      const to = new Date(toKey + 'T00:00:00');
      if (isNaN(from.getTime()) || isNaN(to.getTime())) return;

      let startD = from <= to ? from : to;
      let endD = from <= to ? to : from;

      if (startD > yearEnd || endD < yearStart) return;
      if (startD < yearStart) startD = new Date(yearStart);
      if (endD > yearEnd) endD = new Date(yearEnd);

      const suffix = partLabel ? ` (${partLabel})` : '';
      const cur = new Date(startD);
      let safety = 0;
      while (cur <= endD && safety < 380) {
        safety++;
        const key = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(
          cur.getDate()
        ).padStart(2, '0')}`;

        const isEnd = !isStillWatching && key === toKey;
        const isStart = key === fromKey;

        // If completed on same day or end day, label strictly as Completed (not Started/Watching)
        let label: string;
        if (isEnd) {
          label = `Completed ${title}${suffix}`;
        } else if (isStart && !isStillWatching && fromKey === toKey) {
          label = `Completed ${title}${suffix}`;
        } else if (isStart) {
          label = `Started ${title}${suffix}`;
        } else {
          label = `Watching ${title}${suffix}`;
        }

        addAction(key, label, title, isEnd);
        cur.setDate(cur.getDate() + 1);
      }
    };

    // Only register Completed or Watching titles in the Watching Streak (exclude Want to Watch / Backlog)
    trackerLib.forEach((t) => {
      const normStatus = normalizeStatus(t.status);
      const isWatched = normStatus === 'watched';
      const isWatching = normStatus === 'watching';
      if (!isWatched && !isWatching) return;

      if (t.seasons && t.seasons.length > 0) {
        let registeredAnySeason = false;
        t.seasons.forEach((s) => {
          if (s.from && s.to) {
            registerRange(s.from, s.to, t.title, false, s.season);
            registeredAnySeason = true;
          } else if (s.from && isWatching) {
            registerRange(s.from, todayStr, t.title, true, s.season);
            registeredAnySeason = true;
          } else if (s.to && isWatched) {
            registerDay(s.to, `Completed ${t.title} (${s.season})`, t.title, true);
            registeredAnySeason = true;
          }
        });
        if (!registeredAnySeason && isWatched) {
          const fallbackComp = t.completedDate || t.seasons.find((s) => s.from)?.from;
          if (fallbackComp) {
            registerDay(fallbackComp, `Completed ${t.title}`, t.title, true);
          }
        }
      } else if (isWatching) {
        const startDate = t.startedDate || t.addedDate;
        if (startDate) {
          registerRange(startDate, todayStr, t.title, true);
        }
      } else if (isWatched) {
        // Only register a multi-day range if an explicit startedDate exists; otherwise only completedDate!
        if (t.startedDate && t.completedDate) {
          registerRange(t.startedDate, t.completedDate, t.title, false);
        } else if (t.completedDate) {
          registerDay(t.completedDate, `Completed ${t.title}`, t.title, true);
        }
      }
    });

    // Calendar grid for chosen year
    const start = new Date(heatmapYear, 0, 1);
    const end = new Date(heatmapYear, 11, 31);
    const days: {
      date: Date;
      dateKey: string;
      count: number;
      actions: string[];
      titles: string[];
    }[] = [];

    const cur = new Date(start);
    while (cur <= end) {
      const y = cur.getFullYear();
      const m = String(cur.getMonth() + 1).padStart(2, '0');
      const d = String(cur.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${d}`;
      const rec = activityMap[key];

      days.push({
        date: new Date(cur),
        dateKey: key,
        count: rec ? rec.count : 0,
        actions: rec ? rec.actions : [],
        titles: rec ? Array.from(rec.titles) : [],
      });
      cur.setDate(cur.getDate() + 1);
    }

    // Compute active streaks
    let longestStreak = 0;
    let currentStreak = 0;
    let run = 0;

    days.forEach((day) => {
      if (day.count > 0) {
        run++;
        if (run > longestStreak) longestStreak = run;
      } else {
        run = 0;
      }
    });

    // Count current active streak backwards from today
    for (let i = days.length - 1; i >= 0; i--) {
      if (days[i].dateKey > todayStr) continue;
      if (days[i].count > 0) {
        currentStreak++;
      } else {
        break;
      }
    }

    // Pad cells for 7-row calendar grid (Sunday = 0)
    const firstDayDow = days[0].date.getDay();
    const cells: (typeof days[0] | null)[] = [];
    for (let i = 0; i < firstDayDow; i++) cells.push(null);
    days.forEach((d) => cells.push(d));
    while (cells.length % 7 !== 0) cells.push(null);

    // Exact month column positions locked to the 53 week columns
    const monthPositions: { name: string; col: number }[] = [];
    for (let m = 0; m < 12; m++) {
      const d = new Date(heatmapYear, m, 1);
      const diffDays = Math.floor((d.getTime() - start.getTime()) / 86400000);
      const colIndex = Math.floor((diffDays + firstDayDow) / 7);
      monthPositions.push({
        name: d.toLocaleDateString('en-US', { month: 'short' }),
        col: colIndex + 1, // CSS grid is 1-indexed
      });
    }

    // Recent Activity Feed: last 5 completed/started viewing transitions
    const transitions: { date: string; label: string; type: string }[] = [];
    trackerLib.forEach((t) => {
      const normStatus = normalizeStatus(t.status);
      if (normStatus !== 'watched' && normStatus !== 'watching') return;
      if (normStatus === 'watched' && t.completedDate) {
        transitions.push({
          date: t.completedDate,
          label: `Completed ${t.title}`,
          type: 'completed',
        });
      } else if (normStatus === 'watching' && t.startedDate) {
        transitions.push({
          date: t.startedDate,
          label: `Started ${t.title}`,
          type: 'started',
        });
      }
      if (t.seasons) {
        t.seasons.forEach((s) => {
          if (s.to) {
            transitions.push({
              date: s.to,
              label: `Finished ${t.title} · ${s.season}`,
              type: 'completed',
            });
          } else if (s.from && normStatus === 'watching') {
            transitions.push({
              date: s.from,
              label: `Started ${t.title} · ${s.season}`,
              type: 'started',
            });
          }
        });
      }
    });

    transitions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const recentFeed = transitions.slice(0, 5);

    return {
      cells,
      monthPositions,
      longestStreak,
      currentStreak,
      recentFeed,
    };
  }, [trackerLib, heatmapYear]);

  // =========================================================================
  // SECTION 3: REGIONAL & INDUSTRY DEEP DIVE (Tollywood vs Bollywood, etc.)
  // =========================================================================
  const regionalData = useMemo(() => {
    const isIndian = (t: TrackerItem) => {
      const reg = (t.region || '').toLowerCase();
      const cat = (t.catalog || '').toLowerCase();
      const ind = (t.industry || '').toLowerCase();
      const lang = (t.language || '').toLowerCase();
      return (
        reg === 'indian' ||
        cat === 'indian' ||
        cat === 'indian_cinema' ||
        ['tollywood', 'bollywood', 'kollywood', 'mollywood', 'sandalwood'].some(
          (x) => ind.includes(x)
        ) ||
        ['telugu', 'hindi', 'tamil', 'malayalam', 'kannada'].includes(lang)
      );
    };

    const indianTitles = trackerLib.filter(isIndian);
    const totalIndian = Math.max(indianTitles.length, 1);

    const counts: Record<string, { total: number; watched: number; color: string; emblem: string }> = {
      'Tollywood (Telugu)': { total: 0, watched: 0, color: '#F59E0B', emblem: '🦁' },
      'Bollywood (Hindi)': { total: 0, watched: 0, color: '#EF4444', emblem: '👑' },
      'Kollywood (Tamil)': { total: 0, watched: 0, color: '#8B5CF6', emblem: '⚡' },
      'Mollywood (Malayalam)': { total: 0, watched: 0, color: '#10B981', emblem: '🌴' },
      'Sandalwood (Kannada)': { total: 0, watched: 0, color: '#06B6D4', emblem: '🔱' },
    };

    indianTitles.forEach((t) => {
      const ind = (t.industry || '').toLowerCase().trim();
      const lang = (t.language || '').toLowerCase().trim();
      const isWatched = normalizeStatus(t.status) === 'watched';

      // Match industry strictly first so dubbed Telugu titles don't distort Kollywood/Mollywood counts
      if (ind.includes('tolly')) {
        counts['Tollywood (Telugu)'].total += 1;
        if (isWatched) counts['Tollywood (Telugu)'].watched += 1;
      } else if (ind.includes('bolly')) {
        counts['Bollywood (Hindi)'].total += 1;
        if (isWatched) counts['Bollywood (Hindi)'].watched += 1;
      } else if (ind.includes('kolly')) {
        counts['Kollywood (Tamil)'].total += 1;
        if (isWatched) counts['Kollywood (Tamil)'].watched += 1;
      } else if (ind.includes('molly')) {
        counts['Mollywood (Malayalam)'].total += 1;
        if (isWatched) counts['Mollywood (Malayalam)'].watched += 1;
      } else if (ind.includes('sandal')) {
        counts['Sandalwood (Kannada)'].total += 1;
        if (isWatched) counts['Sandalwood (Kannada)'].watched += 1;
      } else if (lang === 'hindi') {
        counts['Bollywood (Hindi)'].total += 1;
        if (isWatched) counts['Bollywood (Hindi)'].watched += 1;
      } else if (lang === 'tamil') {
        counts['Kollywood (Tamil)'].total += 1;
        if (isWatched) counts['Kollywood (Tamil)'].watched += 1;
      } else if (lang === 'malayalam') {
        counts['Mollywood (Malayalam)'].total += 1;
        if (isWatched) counts['Mollywood (Malayalam)'].watched += 1;
      } else if (lang === 'kannada') {
        counts['Sandalwood (Kannada)'].total += 1;
        if (isWatched) counts['Sandalwood (Kannada)'].watched += 1;
      } else {
        counts['Tollywood (Telugu)'].total += 1;
        if (isWatched) counts['Tollywood (Telugu)'].watched += 1;
      }
    });

    const maxDensity = Math.max(
      ...Object.values(counts).map((x) => x.total),
      1
    );

    // Global Language Breakdown
    const langMap: Record<string, number> = {
      Telugu: 0,
      English: 0,
      Tamil: 0,
      Japanese: 0,
      Hindi: 0,
      Korean: 0,
      Malayalam: 0,
      Other: 0,
    };

    trackerLib.forEach((t) => {
      const l = (t.language || '').toLowerCase().trim();
      if (l.includes('telugu')) langMap['Telugu']++;
      else if (l.includes('english')) langMap['English']++;
      else if (l.includes('tamil')) langMap['Tamil']++;
      else if (l.includes('japanese')) langMap['Japanese']++;
      else if (l.includes('hindi')) langMap['Hindi']++;
      else if (l.includes('korean')) langMap['Korean']++;
      else if (l.includes('malayalam')) langMap['Malayalam']++;
      else langMap['Other']++;
    });

    const langColors: Record<string, string> = {
      Telugu: '#F59E0B',
      English: '#3B82F6',
      Tamil: '#8B5CF6',
      Japanese: '#10B981',
      Hindi: '#EF4444',
      Korean: '#EC4899',
      Malayalam: '#06B6D4',
      Other: '#94A3B8',
    };

    const totalLangTitles = Math.max(
      Object.values(langMap).reduce((a, b) => a + b, 0),
      1
    );

    const langSlices = Object.entries(langMap).map(([name, count]) => ({
      name,
      count,
      pct: Math.round((count / totalLangTitles) * 100),
      color: langColors[name] || '#6366F1',
    }));

    return {
      industries: Object.entries(counts).map(([name, data]) => ({
        name,
        ...data,
        pct: Math.round((data.total / totalIndian) * 100),
        barPct: Math.round((data.total / maxDensity) * 100),
      })),
      totalIndian,
      langSlices,
    };
  }, [trackerLib]);

  // =========================================================================
  // SECTION 4: FORMAT VELOCITY & COMPLETION RATE
  // =========================================================================
  const formatAndHealthData = useMemo(() => {
    const total = Math.max(trackerLib.length, 1);

    const isAnime = (t: TrackerItem) => {
      const cat = (t.catalog || '').toLowerCase();
      const typ = (t.type || '').toLowerCase();
      const ind = (t.industry || '').toLowerCase();
      return (
        cat.includes('anime') ||
        typ.includes('anime') ||
        typ === 'western animation' ||
        ind === 'western animation' ||
        t.region === 'Japanese'
      );
    };

    let featureFilms = 0;
    let animeCount = 0;
    let seriesCount = 0;

    trackerLib.forEach((t) => {
      if (isAnime(t)) {
        animeCount++;
      } else if ((t.format || '').toLowerCase() === 'movie' || isMovieType(t.type)) {
        featureFilms++;
      } else {
        seriesCount++;
      }
    });

    const filmPct = trackerLib.length ? Math.round((featureFilms / total) * 100) : 0;
    const animePct = trackerLib.length ? Math.round((animeCount / total) * 100) : 0;
    const seriesPct = trackerLib.length ? Math.round((seriesCount / total) * 100) : 0;

    // Intake vs Completion Health
    const completed = trackerLib.filter(
      (t) => normalizeStatus(t.status) === 'watched'
    ).length;
    const backlog = trackerLib.filter((t) => {
      const ns = normalizeStatus(t.status);
      return ns === 'watchlist' || ns === 'library';
    }).length;
    const watching = trackerLib.filter(
      (t) => normalizeStatus(t.status) === 'watching'
    ).length;
    const dropped = trackerLib.filter(
      (t) => normalizeStatus(t.status) === 'dropped'
    ).length;

    const healthRate = Math.round((completed / total) * 100);

    return {
      featureFilms,
      animeCount,
      seriesCount,
      filmPct,
      animePct,
      seriesPct,
      completed,
      backlog,
      watching,
      dropped,
      healthRate,
    };
  }, [trackerLib]);

  // =========================================================================
  // SECTION 5: FRANCHISE TIMELINE COMPLETION
  // =========================================================================
  const franchiseData = useMemo(() => {
    const franchises = [
      {
        id: 'LCU',
        name: 'Lokesh Cinematic Universe (LCU)',
        tag: '🇮🇳 Kollywood Action',
        color: '#F59E0B',
        keywords: ['kaithi', 'vikram', 'leo', 'coolie'],
        benchTotal: 4,
        benchCompleted: 3,
      },
      {
        id: 'MCU',
        name: 'Marvel Cinematic Universe (MCU)',
        tag: '🦸 Hollywood Superhero',
        color: '#EF4444',
        keywords: [
          'iron man',
          'avengers',
          'captain america',
          'thor',
          'doctor strange',
          'spider-man',
          'black panther',
          'guardians of the galaxy',
          'ant-man',
          'deadpool',
        ],
        benchTotal: 34,
        benchCompleted: 28,
      },
      {
        id: 'DEMON_SLAYER',
        name: 'Demon Slayer Saga',
        tag: '⛩️ Anime Arcs & Films',
        color: '#8B5CF6',
        keywords: ['demon slayer', 'kimetsu', 'mugen train', 'hashira', 'swordsmith'],
        benchTotal: 5,
        benchCompleted: 4,
      },
      {
        id: 'YRF_SPY',
        name: 'YRF Spy Universe',
        tag: '🕵️ Bollywood Espionage',
        color: '#10B981',
        keywords: ['ek tha tiger', 'tiger zinda hai', 'war', 'pathaan', 'tiger 3'],
        benchTotal: 6,
        benchCompleted: 4,
      },
      {
        id: 'DC',
        name: 'DC Extended Universe (DCEU)',
        tag: '🦇 Hollywood Comic',
        color: '#06B6D4',
        keywords: ['batman', 'superman', 'justice league', 'flash', 'wonder woman', 'aquaman'],
        benchTotal: 15,
        benchCompleted: 11,
      },
    ];

    return franchises.map((f) => {
      // Find matching items by franchise code or keyword in title
      const matched = trackerLib.filter((t) => {
        if (t.franchise && t.franchise.toUpperCase() === f.id) return true;
        const low = t.title.toLowerCase();
        return f.keywords.some((kw) => low.includes(kw));
      });

      const total = matched.length;
      const completed = matched.filter((t) => normalizeStatus(t.status) === 'watched').length;

      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

      // Rewatches logged across universe
      const rewatches = matched.reduce((acc, t) => {
        const r = Number(t.rewatchCount) || 0;
        return acc + (r > 1 ? r - 1 : 0);
      }, 0);

      return {
        ...f,
        total,
        completed,
        pct,
        rewatches,
      };
    });
  }, [trackerLib]);

  return (
    <div className="page" style={{ paddingBottom: 60 }}>
      <PageHead
        title="📈 Tracker Analytics"
        subtitle="Behavioral metrics, watching streak heatmap, regional distribution & franchise velocity"
      />

      {/* ================================================================= */}
      {/* [SECTION 1] ⚡ BINGE SPEED & REWATCH METRICS                     */}
      {/* ================================================================= */}
      <div className="analytics-velocity-grid">
        {/* Fastest Finish */}
        <div className="velocity-card">
          <div className="velocity-top">
            <span className="velocity-label">
              <span className="velocity-icon">⚡</span> Fastest Finish
            </span>
            <span className="badge success" style={{ fontSize: 10.5, padding: '2px 6px' }}>
              Binge
            </span>
          </div>
          <div className="velocity-value" style={{ color: '#10B981' }}>
            {velocityMetrics.fastest}
          </div>
          <div className="velocity-sub">Fastest series or mini-series completed</div>
        </div>

        {/* Slowest Finish */}
        <div className="velocity-card">
          <div className="velocity-top">
            <span className="velocity-label">
              <span className="velocity-icon">🐢</span> Slowest Finish
            </span>
            <span className="badge neutral" style={{ fontSize: 10.5, padding: '2px 6px' }}>
              Paced
            </span>
          </div>
          <div className="velocity-value" style={{ color: '#F59E0B' }}>
            {velocityMetrics.slowest}
          </div>
          <div className="velocity-sub">Long-running or spaced-out viewing</div>
        </div>

        {/* Average Days */}
        <div className="velocity-card">
          <div className="velocity-top">
            <span className="velocity-label">
              <span className="velocity-icon">⏱️</span> Avg Completion
            </span>
            <span className="badge neutral" style={{ fontSize: 10.5, padding: '2px 6px' }}>
              Velocity
            </span>
          </div>
          <div className="velocity-value" style={{ color: '#6366F1' }}>
            {velocityMetrics.avg}
          </div>
          <div className="velocity-sub">Average turnaround time per title</div>
        </div>

        {/* Rewatch Index */}
        <div className="velocity-card">
          <div className="velocity-top">
            <span className="velocity-label">
              <span className="velocity-icon">🔄</span> Rewatch Index
            </span>
            <span className="badge warning" style={{ fontSize: 10.5, padding: '2px 6px' }}>
              Loyalty
            </span>
          </div>
          <div className="velocity-value" style={{ color: '#EC4899' }}>
            {velocityMetrics.rewatchIndexPct}
          </div>
          <div className="velocity-sub">
            <span className="velocity-highlight">{velocityMetrics.totalRewatchPlays}</span> rewatch plays out of{' '}
            {velocityMetrics.completedCount} completions
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* [SECTION 2] 🔥 WATCHING STREAK & CALENDAR HEATMAP                */}
      {/* ================================================================= */}
      <div className="analytics-heatmap-card">
        <div className="heatmap-head-row">
          <div>
            <h3 style={{ margin: '0 0 6px', fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              🔥 Watching Streak & Calendar Heatmap
            </h3>
            <div className="streak-pill-group">
              <span className="streak-pill fire">
                <span>🔥</span> Longest Streak: <strong>{heatmapData.longestStreak} days</strong>
              </span>
              <span className="streak-pill run">
                <span>⚡</span> Current Streak: <strong>{heatmapData.currentStreak} days</strong>
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>Year:</span>
            <select
              value={heatmapYear}
              onChange={(e) => setHeatmapYear(Number(e.target.value))}
              style={{
                padding: '4px 12px',
                fontSize: 12.5,
                fontWeight: 700,
                borderRadius: 8,
                background: 'var(--card)',
                color: 'var(--text)',
                border: '1px solid var(--border)',
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              {[2026, 2027, 2028, 2029, 2030].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Heatmap Container with Aligned Month Headers & Day Labels */}
        <div className="heat-wrap" style={{ overflowX: 'auto', paddingBottom: 10 }}>
          <div style={{ display: 'inline-flex', gap: 10, alignItems: 'flex-start' }}>
            {/* Day of Week Labels (Mon, Wed, Fri) */}
            <div
              style={{
                display: 'grid',
                gridTemplateRows: 'repeat(7, 13px)',
                gap: '3px',
                marginTop: 22,
                fontSize: 10.5,
                fontWeight: 600,
                color: 'var(--muted)',
                userSelect: 'none',
                width: 26,
                textAlign: 'right',
              }}
            >
              <div style={{ height: 13, lineHeight: '13px' }}></div>
              <div style={{ height: 13, lineHeight: '13px' }}>Mon</div>
              <div style={{ height: 13, lineHeight: '13px' }}></div>
              <div style={{ height: 13, lineHeight: '13px' }}>Wed</div>
              <div style={{ height: 13, lineHeight: '13px' }}></div>
              <div style={{ height: 13, lineHeight: '13px' }}>Fri</div>
              <div style={{ height: 13, lineHeight: '13px' }}></div>
            </div>

            {/* Grid Column: Month Header + Heatmap Cells (Perfect Column Alignment) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: 'max-content' }}>
              {/* Aligned Month Labels Grid (53 columns) */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(53, 13px)',
                  gap: '3px',
                  width: 'max-content',
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'var(--muted)',
                  userSelect: 'none',
                  height: 16,
                  lineHeight: '16px',
                }}
              >
                {heatmapData.monthPositions.map((m) => (
                  <span
                    key={m.name}
                    style={{
                      gridColumn: `${m.col} / span 3`,
                      whiteSpace: 'nowrap',
                      overflow: 'visible',
                    }}
                  >
                    {m.name}
                  </span>
                ))}
              </div>

              {/* 53-Week Heatmap Grid (7 rows x 53 columns) */}
              <div
                className="heatgrid"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(53, 13px)',
                  gridTemplateRows: 'repeat(7, 13px)',
                  gridAutoFlow: 'column',
                  gridAutoColumns: '13px',
                  gap: '3px',
                  width: 'max-content',
                }}
              >
                {heatmapData.cells.map((cell, idx) => {
                  if (!cell) return <div key={idx} className="heat-cell" style={{ opacity: 0.15, width: 13, height: 13, minWidth: 13, minHeight: 13 }} />;

                  const level =
                    cell.count === 0
                      ? ''
                      : cell.count === 1
                      ? 'i1'
                      : cell.count === 2
                      ? 'i2'
                      : 'i3';

                  const dateStr = cell.date.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  });

                  const tipTitle =
                    cell.count === 0
                      ? `No activity · ${dateStr}`
                      : `${cell.count} title${cell.count > 1 ? 's' : ''} active on ${dateStr}`;

                  const tipSub =
                    cell.actions.length > 0
                      ? cell.actions.slice(0, 4).join(', ') + (cell.actions.length > 4 ? ` (+${cell.actions.length - 4} more)` : '')
                      : 'Rest day';

                  return (
                    <div
                      key={idx}
                      className={`heat-cell ${level}`}
                      style={{ width: 13, height: 13, minWidth: 13, minHeight: 13, cursor: 'pointer' }}
                      onMouseEnter={(ev) =>
                        setTooltip({
                          text: tipTitle,
                          sub: tipSub,
                          x: ev.clientX,
                          y: ev.clientY,
                        })
                      }
                      onMouseMove={(ev) =>
                        setTooltip((prev) =>
                          prev ? { ...prev, x: ev.clientX, y: ev.clientY } : null
                        )
                      }
                      onMouseLeave={() => setTooltip(null)}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="heat-legend-row">
          <span>Less active</span>
          <div style={{ width: 11, height: 11, borderRadius: 3, background: 'var(--border)' }} />
          <div style={{ width: 11, height: 11, borderRadius: 3, background: '#C9C3F5' }} />
          <div style={{ width: 11, height: 11, borderRadius: 3, background: '#8B7EE8' }} />
          <div style={{ width: 11, height: 11, borderRadius: 3, background: 'var(--accent)' }} />
          <span>High intensity</span>
        </div>

        {/* Recent Activity Feed */}
        <div className="recent-activity-container">
          <div className="recent-activity-title">
            <span>⏱️</span> Recent Viewing Transitions (Last 5 Events)
          </div>
          <div className="recent-activity-list">
            {heatmapData.recentFeed.length > 0 ? (
              heatmapData.recentFeed.map((ev, i) => (
                <div className="recent-activity-chip" key={i}>
                  <div
                    className="recent-activity-dot"
                    style={{
                      background: ev.type === 'completed' ? '#10B981' : '#6366F1',
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        color: 'var(--text)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                      title={ev.label}
                    >
                      {ev.label}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                      {formatDateShort(ev.date, dateFormat)}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div style={{ color: 'var(--muted)', fontSize: 12 }}>
                No recent activity logged for {heatmapYear}.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* [SECTION 3] 🇮🇳 REGIONAL & INDUSTRY DEEP DIVE                      */}
      {/* ================================================================= */}
      <div className="chart-row" style={{ marginBottom: 24 }}>
        {/* Left: Indian Industry Breakdown */}
        <ChartCard
          title="🇮🇳 Indian Industry Concentration"
          sub="Breakdown across Tollywood, Bollywood, Kollywood, Mollywood & Sandalwood"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 10 }}>
            {regionalData.industries.map((ind) => (
              <div className="industry-bar-item" key={ind.name}>
                <div className="industry-meta-row">
                  <div className="industry-name-flex">
                    <span>{ind.emblem}</span>
                    <span>{ind.name}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text)' }}>
                    {ind.total} titles{' '}
                    <span style={{ color: 'var(--muted)', fontWeight: 400, fontSize: 12 }}>
                      ({ind.pct}%)
                    </span>
                  </div>
                </div>

                <div className="industry-track">
                  <div
                    className="industry-fill"
                    style={{
                      width: `${ind.barPct}%`,
                      background: ind.color,
                      boxShadow: `0 0 10px ${ind.color}40`,
                    }}
                  />
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 11,
                    color: 'var(--muted)',
                  }}
                >
                  <span>Density Index: {ind.barPct}%</span>
                  <span>
                    {ind.watched} finished · {ind.total - ind.watched} queued
                  </span>
                </div>
              </div>
            ))}
          </div>
        </ChartCard>

        {/* Right: Global Language Distribution */}
        <ChartCard
          title="🌐 Global Language Distribution"
          sub="Catalog representation by original & tracked audio"
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              alignItems: 'center',
              marginTop: 10,
            }}
          >
            {/* SVG Donut Chart */}
            <div style={{ position: 'relative', width: 170, height: 170 }}>
              <svg viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)', width: '100%', height: '100%' }}>
                {(() => {
                  let accumulatedPct = 0;
                  const totalLangCount = Math.max(
                    regionalData.langSlices.reduce((s, x) => s + x.count, 0),
                    1
                  );
                  return regionalData.langSlices
                    .filter((slice) => slice.count > 0)
                    .map((slice, i) => {
                      const exactPct = (slice.count / totalLangCount) * 100;
                      const strokeDasharray = `${exactPct} ${100 - exactPct}`;
                      const strokeDashoffset = -accumulatedPct;
                      accumulatedPct += exactPct;

                      return (
                      <circle
                        key={i}
                        cx="50"
                        cy="50"
                        r="38"
                        fill="transparent"
                        stroke={slice.color}
                        strokeWidth="15"
                        strokeDasharray={strokeDasharray}
                        strokeDashoffset={strokeDashoffset}
                        pathLength={100}
                        style={{ cursor: 'pointer', transition: 'stroke-width 0.2s' }}
                        onMouseEnter={(e) =>
                          setTooltip({
                            text: slice.name,
                            sub: `${slice.count} titles (${slice.pct}% share)`,
                            x: e.clientX,
                            y: e.clientY,
                          })
                        }
                        onMouseMove={(e) =>
                          setTooltip((prev) =>
                            prev ? { ...prev, x: e.clientX, y: e.clientY } : null
                          )
                        }
                        onMouseLeave={() => setTooltip(null)}
                      />
                    );
                  });
                })()}
              </svg>

              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                }}
              >
                <span style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)' }}>
                  {trackerLib.length}
                </span>
                <span style={{ fontSize: 10.5, color: 'var(--muted)', fontWeight: 600 }}>
                  TOTAL TITLES
                </span>
              </div>
            </div>

            {/* Language Legend */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '8px 16px',
                width: '100%',
              }}
            >
              {regionalData.langSlices.map((s, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '4px 8px',
                    borderRadius: 6,
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.color }} />
                    <span style={{ fontSize: 12, fontWeight: 500 }}>{s.name}</span>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>
                    {s.pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>
      </div>

      {/* ================================================================= */}
      {/* [SECTION 4] 🎬 FORMAT VELOCITY & COMPLETION RATE                  */}
      {/* ================================================================= */}
      <div className="chart-row" style={{ marginBottom: 24 }}>
        {/* Left: Format Velocity */}
        <ChartCard
          title="🎬 Media Format Breakdown"
          sub="Proportion of Feature Films, Web & TV Series, and Anime"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 10 }}>
            {/* Feature Films */}
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '12px 14px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                  🎬 Feature Films
                </span>
                <span style={{ fontWeight: 800, fontSize: 15, color: '#6366F1' }}>
                  {formatAndHealthData.filmPct}%
                </span>
              </div>
              <div className="industry-track">
                <div
                  className="industry-fill"
                  style={{ width: `${formatAndHealthData.filmPct}%`, background: '#6366F1' }}
                />
              </div>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>
                {formatAndHealthData.featureFilms} movies tracked
              </div>
            </div>

            {/* Anime (Movies + Series) */}
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '12px 14px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                  ⛩️ Anime (Eastern & Western)
                </span>
                <span style={{ fontWeight: 800, fontSize: 15, color: '#EC4899' }}>
                  {formatAndHealthData.animePct}%
                </span>
              </div>
              <div className="industry-track">
                <div
                  className="industry-fill"
                  style={{ width: `${formatAndHealthData.animePct}%`, background: '#EC4899' }}
                />
              </div>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>
                {formatAndHealthData.animeCount} anime titles tracked
              </div>
            </div>

            {/* Web & TV Series */}
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '12px 14px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                  📺 Web & TV Series
                </span>
                <span style={{ fontWeight: 800, fontSize: 15, color: '#10B981' }}>
                  {formatAndHealthData.seriesPct}%
                </span>
              </div>
              <div className="industry-track">
                <div
                  className="industry-fill"
                  style={{ width: `${formatAndHealthData.seriesPct}%`, background: '#10B981' }}
                />
              </div>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>
                {formatAndHealthData.seriesCount} series tracked
              </div>
            </div>
          </div>
        </ChartCard>

        {/* Right: Intake vs Completion Health */}
        <ChartCard
          title="⚖️ Intake vs Completion Health"
          sub="Library execution velocity and backlog equilibrium"
        >
          <div className="health-meter-wrap" style={{ marginTop: 10 }}>
            {/* Health Banner */}
            <div className="health-banner">
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#10B981', textTransform: 'uppercase' }}>
                  Completion Health Rate
                </div>
                <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text)', marginTop: 2 }}>
                  {formatAndHealthData.healthRate}%
                </div>
              </div>
              <span className="badge success" style={{ fontSize: 12, padding: '4px 10px' }}>
                🟢 {formatAndHealthData.healthRate >= 50 ? 'Strong Pace' : 'Moderate Backlog'}
              </span>
            </div>

            {/* Proportional Stack Bar */}
            <div>
              <div
                style={{
                  height: 12,
                  width: '100%',
                  borderRadius: 6,
                  overflow: 'hidden',
                  display: 'flex',
                  background: 'rgba(255,255,255,0.06)',
                }}
              >
                <div
                  style={{
                    width: `${formatAndHealthData.healthRate}%`,
                    background: '#10B981',
                    transition: 'width 0.4s ease',
                  }}
                  title={`Completed: ${formatAndHealthData.completed}`}
                />
                <div
                  style={{
                    width: `${Math.round(
                      (formatAndHealthData.backlog / Math.max(trackerLib.length, 1)) * 100
                    )}%`,
                    background: '#F59E0B',
                    transition: 'width 0.4s ease',
                  }}
                  title={`Backlog: ${formatAndHealthData.backlog}`}
                />
                <div
                  style={{
                    width: `${Math.round(
                      (formatAndHealthData.watching / Math.max(trackerLib.length, 1)) * 100
                    )}%`,
                    background: '#6366F1',
                    transition: 'width 0.4s ease',
                  }}
                  title={`Watching: ${formatAndHealthData.watching}`}
                />
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 11,
                  color: 'var(--muted)',
                  marginTop: 6,
                }}
              >
                <span>Finished ({formatAndHealthData.healthRate}%)</span>
                <span>Backlog Queue</span>
                <span>Active</span>
              </div>
            </div>

            {/* Status Grid */}
            <div className="health-status-grid">
              <div className="health-status-box">
                <div style={{ fontSize: 18, fontWeight: 800, color: '#10B981' }}>
                  {formatAndHealthData.completed}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>Completed</div>
              </div>

              <div className="health-status-box">
                <div style={{ fontSize: 18, fontWeight: 800, color: '#F59E0B' }}>
                  {formatAndHealthData.backlog}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>Backlog</div>
              </div>

              <div className="health-status-box">
                <div style={{ fontSize: 18, fontWeight: 800, color: '#6366F1' }}>
                  {formatAndHealthData.watching}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>Watching</div>
              </div>
            </div>
          </div>
        </ChartCard>
      </div>

      {/* ================================================================= */}
      {/* [SECTION 5] 📂 FRANCHISE TIMELINE COMPLETION                     */}
      {/* ================================================================= */}
      <div className="chart-card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              📂 Franchise Timeline & Cinematic Universe Completion
            </h3>
            <p className="sub" style={{ margin: '4px 0 0' }}>
              Storyline progress across shared universes, anime sagas, and crossover timelines
            </p>
          </div>
        </div>

        <div className="franchise-grid-layout">
          {franchiseData.map((f) => (
            <div
              key={f.id}
              className="franchise-card"
              onClick={() => navigate(ROUTES.trackerFranchise.replace(':id', f.id))}
              title="Click to view chronological story timeline order"
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                  <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>
                    {f.name}
                  </h4>
                  <span className="badge neutral" style={{ fontSize: 10.5, padding: '2px 6px' }}>
                    {f.tag}
                  </span>
                </div>

                <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 12 }}>
                  {f.completed} of {f.total} titles completed{' '}
                  <strong style={{ color: f.color }}>({f.pct}% done)</strong>
                </div>

                {/* Progress Bar */}
                <div className="fc-progress" style={{ height: 8, marginBottom: 8 }}>
                  <div
                    className="fc-bar"
                    style={{
                      width: `${f.pct}%`,
                      background: f.color,
                      boxShadow: `0 0 10px ${f.color}50`,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5 }}>
                <span style={{ color: 'var(--muted)' }}>
                  {f.rewatches > 0 ? (
                    <span style={{ color: '#F59E0B', fontWeight: 600 }}>
                      🔄 {f.rewatches} rewatches logged
                    </span>
                  ) : (
                    <span>First Run Cycle</span>
                  )}
                </span>
                <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
                  View Timeline →
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Floating Interactive Tooltip */}
      {tooltip && (
        <div
          style={{
            position: 'fixed',
            left: tooltip.x,
            top: tooltip.y,
            transform: 'translate(-50%, -120%)',
            backgroundColor: 'rgba(23, 25, 35, 0.96)',
            backdropFilter: 'blur(8px)',
            color: '#fff',
            padding: '7px 12px',
            borderRadius: 8,
            fontSize: 12,
            boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
            border: '1px solid rgba(255,255,255,0.15)',
            pointerEvents: 'none',
            zIndex: 9999,
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            whiteSpace: 'nowrap',
          }}
        >
          <div style={{ fontWeight: 700, color: '#F3F4F6' }}>{tooltip.text}</div>
          {tooltip.sub && <div style={{ fontSize: 11, color: '#9CA3AF' }}>{tooltip.sub}</div>}
        </div>
      )}
    </div>
  );
}
