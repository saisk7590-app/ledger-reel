import React, { useState, useEffect, useMemo } from 'react';
import { useAppStore, TrackerItem, isMovieType } from '@data/store/useAppStore';

const YEARS = ['2026', '2027', '2028', '2029', '2030'];

function getYearBucket(dateStr?: string | null): string {
  if (!dateStr) return '2026';
  const y = parseInt(dateStr.slice(0, 4), 10);
  if (isNaN(y) || y <= 2026) return '2026';
  if (y >= 2030) return '2030';
  return String(y);
}

interface YearCounts {
  [year: string]: number;
  total: number;
}

export function TrackerStatsScreen() {
  const { trackerLib, fetchTrackerFromDb } = useAppStore();
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchTrackerFromDb();
  }, [fetchTrackerFromDb]);

  // Filtered titles if user searches
  const sourceList = useMemo(() => {
    if (!search.trim()) return trackerLib;
    const q = search.toLowerCase().trim();
    return trackerLib.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        (t.language && t.language.toLowerCase().includes(q)) ||
        (t.industry && t.industry.toLowerCase().includes(q))
    );
  }, [trackerLib, search]);

  // Helper to compute counts per year bucket
  const getYearCounts = (
    predicate: (t: TrackerItem) => boolean,
    dateField: 'addedDate' | 'completedDate' = 'addedDate'
  ): YearCounts => {
    const counts: Record<string, number> = {
      '2026': 0,
      '2027': 0,
      '2028': 0,
      '2029': 0,
      '2030': 0,
    };
    let total = 0;

    sourceList.forEach((t) => {
      if (predicate(t)) {
        const y = getYearBucket(t[dateField]);
        counts[y] = (counts[y] || 0) + 1;
        total += 1;
      }
    });

    return { ...counts, total };
  };



  // Exact Format & Category Predicates (100% mutually exclusive partition matching PostgreSQL)
  const isMovieItem = (t: TrackerItem) =>
    (t.format || '').toLowerCase() === 'movie' || isMovieType(t.type);

  const isCompleted = (t: TrackerItem) => {
    const s = (t.status || '').toLowerCase().trim();
    return s === 'completed' || s === 'watched';
  };

  const getRewatchCounts = (): YearCounts => {
    const counts: Record<string, number> = {
      '2026': 0,
      '2027': 0,
      '2028': 0,
      '2029': 0,
      '2030': 0,
    };
    let total = 0;

    sourceList.forEach((t) => {
      const isComp = isCompleted(t);
      const r = Number(t.rewatchCount) || 0;
      if (isComp && r > 1) {
        const rewatchPlays = r - 1;
        const y = getYearBucket(t.completedDate || t.addedDate);
        counts[y] = (counts[y] || 0) + rewatchPlays;
        total += rewatchPlays;
      }
    });

    return { ...counts, total };
  };

  const isIndianCatalog = (t: TrackerItem) => {
    const reg = (t.region || '').toLowerCase();
    const cat = (t.catalog || '').toLowerCase();
    const ind = (t.industry || '').toLowerCase();
    return (
      cat === 'indian' ||
      cat === 'indian_cinema' ||
      reg === 'indian' ||
      ['tollywood', 'bollywood', 'kollywood', 'mollywood', 'sandalwood'].includes(ind)
    );
  };

  const isIndianMovie = (t: TrackerItem) => isIndianCatalog(t) && isMovieItem(t);
  const isIndianSeries = (t: TrackerItem) => isIndianCatalog(t) && !isMovieItem(t);

  // Strict industry classification for Indian Movies (no double counting dubbed languages)
  const getIndianIndustry = (t: TrackerItem) => {
    const ind = (t.industry || '').toLowerCase().trim();
    if (['tollywood', 'bollywood', 'kollywood', 'mollywood', 'sandalwood'].includes(ind)) {
      return ind;
    }
    const lang = (t.language || '').toLowerCase().trim();
    if (lang === 'telugu') return 'tollywood';
    if (lang === 'hindi') return 'bollywood';
    if (lang === 'tamil') return 'kollywood';
    if (lang === 'malayalam') return 'mollywood';
    if (lang === 'kannada') return 'sandalwood';
    return 'tollywood';
  };

  const isTollywood = (t: TrackerItem) => isIndianMovie(t) && getIndianIndustry(t) === 'tollywood';
  const isBollywood = (t: TrackerItem) => isIndianMovie(t) && getIndianIndustry(t) === 'bollywood';
  const isKollywood = (t: TrackerItem) => isIndianMovie(t) && getIndianIndustry(t) === 'kollywood';
  const isMollywood = (t: TrackerItem) => isIndianMovie(t) && getIndianIndustry(t) === 'mollywood';
  const isSandalwood = (t: TrackerItem) => isIndianMovie(t) && getIndianIndustry(t) === 'sandalwood';

  const isWesternAnim = (t: TrackerItem) => {
    const cat = (t.catalog || '').toLowerCase();
    const ind = (t.industry || '').toLowerCase();
    const typ = (t.type || '').toLowerCase();
    return cat === 'western_anime' || ind === 'western animation' || typ === 'western animation';
  };

  const isAnimeCatalog = (t: TrackerItem) => {
    if (isWesternAnim(t)) return false;
    const cat = (t.catalog || '').toLowerCase();
    const ind = (t.industry || '').toLowerCase();
    const typ = (t.type || '').toLowerCase();
    return cat === 'anime' || ind === 'anime' || typ.includes('anime');
  };

  const isAnimeMovie = (t: TrackerItem) => isAnimeCatalog(t) && isMovieItem(t);
  const isAnimeSeries = (t: TrackerItem) => isAnimeCatalog(t) && !isMovieItem(t);

  const isTvDramas = (t: TrackerItem) => {
    if (isIndianCatalog(t) || isAnimeCatalog(t) || isWesternAnim(t)) return false;
    const ind = (t.industry || '').toLowerCase();
    const cat = (t.catalog || '').toLowerCase();
    // Non-Hollywood series (K-Drama, Spanish, etc.) or non-Hollywood uncategorized shows
    return (!isMovieItem(t) && ind !== 'hollywood') || cat === 'tv_drama';
  };

  const isHollywoodMovie = (t: TrackerItem) =>
    !isIndianCatalog(t) && !isAnimeCatalog(t) && !isWesternAnim(t) && !isTvDramas(t) && isMovieItem(t);

  const isHollywoodSeries = (t: TrackerItem) =>
    !isIndianCatalog(t) && !isAnimeCatalog(t) && !isWesternAnim(t) && !isTvDramas(t) && !isMovieItem(t);

  // Strict mutually-exclusive Language Predicates (sum of rows === total library count)
  const getNormLang = (t: TrackerItem) => (t.language || '').toLowerCase().trim();
  const isLangTelugu = (t: TrackerItem) => getNormLang(t) === 'telugu';
  const isLangHindi = (t: TrackerItem) => getNormLang(t) === 'hindi';
  const isLangTamil = (t: TrackerItem) => getNormLang(t) === 'tamil';
  const isLangMalayalam = (t: TrackerItem) => getNormLang(t) === 'malayalam';
  const isLangEnglish = (t: TrackerItem) => getNormLang(t) === 'english';
  const isLangJapanese = (t: TrackerItem) => getNormLang(t) === 'japanese';
  const isLangKorean = (t: TrackerItem) => getNormLang(t) === 'korean';
  const isLangOther = (t: TrackerItem) =>
    !isLangTelugu(t) &&
    !isLangHindi(t) &&
    !isLangTamil(t) &&
    !isLangMalayalam(t) &&
    !isLangEnglish(t) &&
    !isLangJapanese(t) &&
    !isLangKorean(t);

  // BOX 1 DATA: MASTER LIBRARY INTAKE
  const box1Data = useMemo(() => {
    return {
      total: getYearCounts(() => true, 'addedDate'),
      indianMovies: getYearCounts(isIndianMovie, 'addedDate'),
      tollywood: getYearCounts(isTollywood, 'addedDate'),
      bollywood: getYearCounts(isBollywood, 'addedDate'),
      kollywood: getYearCounts(isKollywood, 'addedDate'),
      mollywood: getYearCounts(isMollywood, 'addedDate'),
      sandalwood: getYearCounts(isSandalwood, 'addedDate'),
      indianSeries: getYearCounts(isIndianSeries, 'addedDate'),
      hollywoodMovies: getYearCounts(isHollywoodMovie, 'addedDate'),
      hollywoodSeries: getYearCounts(isHollywoodSeries, 'addedDate'),
      animeMovies: getYearCounts(isAnimeMovie, 'addedDate'),
      animeSeries: getYearCounts(isAnimeSeries, 'addedDate'),
      westernAnim: getYearCounts(isWesternAnim, 'addedDate'),
      tvDramas: getYearCounts(isTvDramas, 'addedDate'),
    };
  }, [sourceList]);

  // BOX 2 DATA: LANGUAGE DISTRIBUTION MATRIX
  const box2Data = useMemo(() => {
    return {
      total: getYearCounts(() => true, 'addedDate'),
      telugu: getYearCounts(isLangTelugu, 'addedDate'),
      hindi: getYearCounts(isLangHindi, 'addedDate'),
      tamil: getYearCounts(isLangTamil, 'addedDate'),
      malayalam: getYearCounts(isLangMalayalam, 'addedDate'),
      english: getYearCounts(isLangEnglish, 'addedDate'),
      japanese: getYearCounts(isLangJapanese, 'addedDate'),
      korean: getYearCounts(isLangKorean, 'addedDate'),
      otherLangs: getYearCounts(isLangOther, 'addedDate'),
    };
  }, [sourceList]);

  // BOX 3 DATA: WATCHED LOG
  const box3Data = useMemo(() => {
    return {
      total: getYearCounts(isCompleted, 'completedDate'),
      rewatches: getRewatchCounts(),
      indianMovies: getYearCounts((t) => isCompleted(t) && isIndianMovie(t), 'completedDate'),
      indianSeries: getYearCounts((t) => isCompleted(t) && isIndianSeries(t), 'completedDate'),
      hollywoodMovies: getYearCounts((t) => isCompleted(t) && isHollywoodMovie(t), 'completedDate'),
      hollywoodSeries: getYearCounts((t) => isCompleted(t) && isHollywoodSeries(t), 'completedDate'),
      animeMovies: getYearCounts((t) => isCompleted(t) && isAnimeMovie(t), 'completedDate'),
      animeSeries: getYearCounts((t) => isCompleted(t) && isAnimeSeries(t), 'completedDate'),
      westernAnim: getYearCounts((t) => isCompleted(t) && isWesternAnim(t), 'completedDate'),
      tvDramas: getYearCounts((t) => isCompleted(t) && isTvDramas(t), 'completedDate'),
    };
  }, [sourceList]);

  // CUMULATIVE VIEWING MILESTONES
  const milestones = useMemo(() => {
    const featureFilms = trackerLib.filter((t) => isCompleted(t) && isMovieItem(t)).length;
    const episodesTotal = trackerLib
      .filter((t) => !isMovieItem(t))
      .reduce((acc, t) => acc + (Number(t.epW) || 0), 0);
    const activeBacklog = trackerLib.filter((t) => {
      const s = (t.status || '').toLowerCase().trim();
      return s === 'want to watch' || s === 'watchlist' || s === 'plan to watch';
    }).length;
    return { featureFilms, episodesTotal, activeBacklog };
  }, [trackerLib]);

  // TOP INSIGHTS COMPUTATION
  const dynamicInsights = useMemo(() => {
    const totalLib = trackerLib.length || 1;
    const indMovies = trackerLib.filter(isIndianMovie).length;
    const indMoviesPct = ((indMovies / totalLib) * 100).toFixed(1);
    const tollTitles = trackerLib.filter(isTollywood).length;

    // Largest entry
    const maxEpSeries = [...trackerLib].sort((a, b) => (b.epT || 0) - (a.epT || 0))[0];
    const maxTitle = maxEpSeries?.title || 'None';
    const maxEp = maxEpSeries?.epT || 0;
    const viewingHours = Math.round((maxEp * 20) / 60);

    const animeEpTotal = trackerLib
      .filter(isAnimeCatalog)
      .reduce((s, t) => s + (t.epT || 0), 0) || 1;
    const animeEpPct = Math.min(100, Math.round((maxEp / animeEpTotal) * 100));

    // Completion health
    const compTotal = trackerLib.filter(isCompleted).length;
    const compPct = ((compTotal / totalLib) * 100).toFixed(1);
    const totalMovies = trackerLib.filter(isMovieItem).length || 1;
    const compMovies = trackerLib.filter((t) => isCompleted(t) && isMovieItem(t)).length;
    const movieRate = Math.round((compMovies / totalMovies) * 100);

    const totalSeries = trackerLib.filter((t) => !isMovieItem(t)).length || 1;
    const compSeries = trackerLib.filter((t) => isCompleted(t) && !isMovieItem(t)).length;
    const seriesRate = Math.round((compSeries / totalSeries) * 100);

    // Languages (exact from DB language column)
    const langCounts = [
      { name: 'Telugu', count: trackerLib.filter(isLangTelugu).length },
      { name: 'English', count: trackerLib.filter(isLangEnglish).length },
      { name: 'Tamil', count: trackerLib.filter(isLangTamil).length },
      { name: 'Japanese', count: trackerLib.filter(isLangJapanese).length },
      { name: 'Hindi', count: trackerLib.filter(isLangHindi).length },
      { name: 'Korean', count: trackerLib.filter(isLangKorean).length },
      { name: 'Malayalam', count: trackerLib.filter(isLangMalayalam).length },
    ].sort((a, b) => b.count - a.count);

    return {
      indMoviesPct,
      indMovies,
      tollTitles,
      maxTitle,
      maxEp,
      viewingHours,
      animeEpPct,
      compTotal,
      totalLib,
      compPct,
      movieRate,
      seriesRate,
      topLangs: langCounts,
    };
  }, [trackerLib]);

  // Render cell value helper: displays '-' if 0, number otherwise
  const renderCell = (val: number) => {
    if (val === 0) return '-';
    return String(val);
  };

  const renderRewatchCell = (val: number) => {
    if (val === 0) return <span className="rewatch-dash">(-)</span>;
    return <span className="rewatch-badge-val">({val})</span>;
  };

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 6px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <span>🔢</span> Tracker Stats Matrix
          </h1>
          <p style={{ fontSize: 13, color: 'var(--muted)', margin: 0 }}>
            Factual accounting cycle (2026 – 2030) · Master Library Intake, Languages &amp; Completed Viewing History
          </p>
        </div>

        <input
          className="search"
          placeholder="Filter matrix rows..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: 240, margin: 0, padding: '7px 12px', fontSize: 12.5 }}
        />
      </div>

      {/* TOP INSIGHTS BANNER (Screenshot 69 Style) */}
      <div className="insights-banner">
        <div className="insights-header">
          <span>💡</span> Insights &amp; Factual Highlights
        </div>
        <div className="insight-item">
          <span className="insight-bullet">•</span>
          <span>
            <strong>Indian Cinema Concentration:</strong> Indian Movies account for{' '}
            <strong>
              {dynamicInsights.indMoviesPct}% ({dynamicInsights.indMovies} titles)
            </strong>{' '}
            of your entire library, with <strong>Tollywood (Telugu)</strong> being the primary contributor (
            {dynamicInsights.tollTitles} titles).
          </span>
        </div>
        <div className="insight-item">
          <span className="insight-bullet">•</span>
          <span>
            <strong>Volume Milestone:</strong> <strong>{dynamicInsights.maxTitle}</strong> is your largest single entry at{' '}
            <strong>{dynamicInsights.maxEp.toLocaleString()} total episodes</strong> (~{dynamicInsights.viewingHours} viewing hours),
            accounting for {dynamicInsights.animeEpPct}% of all anime episodes logged.
          </span>
        </div>
        <div className="insight-item">
          <span className="insight-bullet">•</span>
          <span>
            <strong>Completion Health Ratio:</strong> You have completed{' '}
            <strong>
              {dynamicInsights.compTotal} out of {dynamicInsights.totalLib} titles ({dynamicInsights.compPct}%)
            </strong>
            . Feature films maintain a {dynamicInsights.movieRate}% completion rate compared to {dynamicInsights.seriesRate}% for ongoing series.
          </span>
        </div>
        <div className="insight-item">
          <span className="insight-bullet">•</span>
          <span>
            <strong>Linguistic Dominance:</strong> <strong>{dynamicInsights.topLangs[0]?.name}</strong> is your most logged language (
            {dynamicInsights.topLangs[0]?.count} titles), followed by{' '}
            <strong>
              {dynamicInsights.topLangs[1]?.name} ({dynamicInsights.topLangs[1]?.count} titles)
            </strong>{' '}
            and{' '}
            <strong>
              {dynamicInsights.topLangs[2]?.name} ({dynamicInsights.topLangs[2]?.count} titles)
            </strong>
            .
          </span>
        </div>
        <div className="insight-item">
          <span className="insight-bullet">•</span>
          <span>
            <strong>Timeline Boundary:</strong> Tracking cycle is strictly scoped to the <strong>2026 – 2030 window</strong>.
            Pre-2026 titles reflect under current active logging.
          </span>
        </div>
      </div>

      {/* BOX 1: MASTER LIBRARY INTAKE */}
      <div className="table-card">
        <div className="stats-table-header">
          <h3>📑 Box 1: Master Library Intake (All Titles Added)</h3>
          <span className="badge neutral">2026 – 2030 Accounting</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Format &amp; Catalog</th>
              {YEARS.map((y) => (
                <th key={y} className="mono" style={{ textAlign: 'right' }}>
                  {y}
                </th>
              ))}
              <th className="mono" style={{ textAlign: 'right' }}>
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="total-row">
              <td>TOTAL ADDED (All Categories)</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box1Data.total[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right', color: 'var(--accent)', fontWeight: 800 }}>
                {box1Data.total.total}
              </td>
            </tr>

            <tr>
              <td style={{ fontWeight: 600 }}>🇮🇳 Indian Movies</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box1Data.indianMovies[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right', fontWeight: 600 }}>
                {box1Data.indianMovies.total}
              </td>
            </tr>

            <tr className="nested-subrow">
              <td>↳ Tollywood (Telugu)</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box1Data.tollywood[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>
                {box1Data.tollywood.total}
              </td>
            </tr>

            <tr className="nested-subrow">
              <td>↳ Bollywood (Hindi)</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box1Data.bollywood[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>
                {box1Data.bollywood.total}
              </td>
            </tr>

            <tr className="nested-subrow">
              <td>↳ Kollywood (Tamil)</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box1Data.kollywood[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>
                {box1Data.kollywood.total}
              </td>
            </tr>

            <tr className="nested-subrow">
              <td>↳ Mollywood (Malayalam)</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box1Data.mollywood[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>
                {box1Data.mollywood.total}
              </td>
            </tr>

            <tr className="nested-subrow">
              <td>↳ Sandalwood (Kannada)</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box1Data.sandalwood[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>
                {box1Data.sandalwood.total}
              </td>
            </tr>

            <tr>
              <td style={{ fontWeight: 600 }}>🇮🇳 Indian Series</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box1Data.indianSeries[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right', fontWeight: 600 }}>
                {box1Data.indianSeries.total}
              </td>
            </tr>

            <tr>
              <td style={{ fontWeight: 600 }}>🎬 Hollywood Movies</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box1Data.hollywoodMovies[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right', fontWeight: 600 }}>
                {box1Data.hollywoodMovies.total}
              </td>
            </tr>

            <tr>
              <td style={{ fontWeight: 600 }}>🎬 Hollywood Series</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box1Data.hollywoodSeries[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right', fontWeight: 600 }}>
                {box1Data.hollywoodSeries.total}
              </td>
            </tr>

            <tr>
              <td style={{ fontWeight: 600 }}>⛩️ Anime Movies</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box1Data.animeMovies[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right', fontWeight: 600 }}>
                {box1Data.animeMovies.total}
              </td>
            </tr>

            <tr>
              <td style={{ fontWeight: 600 }}>⛩️ Anime Series</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box1Data.animeSeries[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right', fontWeight: 600 }}>
                {box1Data.animeSeries.total}
              </td>
            </tr>

            <tr>
              <td style={{ fontWeight: 600 }}>🦸 Western Animation</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box1Data.westernAnim[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right', fontWeight: 600 }}>
                {box1Data.westernAnim.total}
              </td>
            </tr>

            <tr>
              <td style={{ fontWeight: 600 }}>📺 TV Dramas &amp; Shows (K-Drama / Intl)</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box1Data.tvDramas[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right', fontWeight: 600 }}>
                {box1Data.tvDramas.total}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* BOX 2: LANGUAGE DISTRIBUTION MATRIX */}
      <div className="table-card">
        <div className="stats-table-header">
          <h3>🌐 Box 2: Language Distribution Matrix</h3>
          <span className="badge neutral">Multilingual Split</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Language</th>
              {YEARS.map((y) => (
                <th key={y} className="mono" style={{ textAlign: 'right' }}>
                  {y}
                </th>
              ))}
              <th className="mono" style={{ textAlign: 'right' }}>
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="total-row">
              <td>Total All Languages</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box2Data.total[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right', color: 'var(--accent)', fontWeight: 800 }}>
                {box2Data.total.total}
              </td>
            </tr>
            <tr>
              <td>Telugu</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box2Data.telugu[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>{box2Data.telugu.total}</td>
            </tr>
            <tr>
              <td>English</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box2Data.english[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>{box2Data.english.total}</td>
            </tr>
            <tr>
              <td>Tamil</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box2Data.tamil[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>{box2Data.tamil.total}</td>
            </tr>
            <tr>
              <td>Japanese</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box2Data.japanese[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>{box2Data.japanese.total}</td>
            </tr>
            <tr>
              <td>Hindi</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box2Data.hindi[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>{box2Data.hindi.total}</td>
            </tr>
            <tr>
              <td>Korean</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box2Data.korean[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>{box2Data.korean.total}</td>
            </tr>
            <tr>
              <td>Malayalam</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box2Data.malayalam[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>{box2Data.malayalam.total}</td>
            </tr>
            <tr>
              <td>Spanish / Kannada / Other</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box2Data.otherLangs[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>{box2Data.otherLangs.total}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* BOX 3: WATCHED LOG (Finished History & Rewatches) */}
      <div className="table-card">
        <div className="stats-table-header">
          <h3>✅ Box 3: Watched Log (Completed Viewing History &amp; Rewatches)</h3>
          <span className="badge success">
            {box3Data.total.total} Finished · {box3Data.rewatches.total} Rewatches
          </span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Completed Category</th>
              {YEARS.map((y) => (
                <th key={y} className="mono" style={{ textAlign: 'right' }}>
                  {y}
                </th>
              ))}
              <th className="mono" style={{ textAlign: 'right' }}>
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="total-row">
              <td>TOTAL COMPLETED TITLES</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box3Data.total[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right', color: 'var(--success)', fontWeight: 800 }}>
                {box3Data.total.total}
              </td>
            </tr>

            {/* GOLD REWATCH ROW */}
            <tr className="rewatch-highlight-row">
              <td style={{ fontWeight: 700 }}>
                <span style={{ color: '#F59E0B', marginRight: 6 }}>🔄</span>↳ Repeated Rewatch Plays Logged
              </td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderRewatchCell(box3Data.rewatches[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right', fontWeight: 800 }}>
                {renderRewatchCell(box3Data.rewatches.total)}
              </td>
            </tr>

            <tr>
              <td>🇮🇳 Indian Movies</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box3Data.indianMovies[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>{box3Data.indianMovies.total}</td>
            </tr>

            <tr>
              <td>🇮🇳 Indian Series</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box3Data.indianSeries[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>{box3Data.indianSeries.total}</td>
            </tr>

            <tr>
              <td>🎬 Hollywood Movies</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box3Data.hollywoodMovies[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>{box3Data.hollywoodMovies.total}</td>
            </tr>

            <tr>
              <td>🎬 Hollywood Series</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box3Data.hollywoodSeries[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>{box3Data.hollywoodSeries.total}</td>
            </tr>

            <tr>
              <td>⛩️ Anime Movies</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box3Data.animeMovies[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>{box3Data.animeMovies.total}</td>
            </tr>

            <tr>
              <td>⛩️ Anime Series</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box3Data.animeSeries[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>{box3Data.animeSeries.total}</td>
            </tr>

            <tr>
              <td>🦸 Western Animation</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box3Data.westernAnim[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>{box3Data.westernAnim.total}</td>
            </tr>

            <tr>
              <td>📺 TV Dramas &amp; Shows (K-Drama / Intl)</td>
              {YEARS.map((y) => (
                <td key={y} className="mono" style={{ textAlign: 'right' }}>
                  {renderCell(box3Data.tvDramas[y])}
                </td>
              ))}
              <td className="mono" style={{ textAlign: 'right' }}>{box3Data.tvDramas.total}</td>
            </tr>
          </tbody>
        </table>

        {/* CUMULATIVE MILESTONES FOOTER */}
        <div className="milestone-footer">
          <span>⏱️</span>
          <span>
            <strong>Cumulative Viewing Milestones:</strong> {milestones.featureFilms} Feature Films Completed ·{' '}
            {milestones.episodesTotal.toLocaleString()}+ Series/Anime Episodes Watched · Pending Active Backlog:{' '}
            <strong>{milestones.activeBacklog} titles</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
