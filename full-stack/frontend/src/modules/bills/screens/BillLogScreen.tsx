import React, { useState, useEffect } from 'react';
import { useAppStore, formatMoney, formatDateShort } from '@data/store/useAppStore';
import { PageHead, StatusBadge } from '@components/common/CommonUI';

export function BillLogScreen() {
  const {
    billsLog,
    billsServices,
    currency,
    dateFormat,
    openModal,
    dbConnected,
    isSyncing,
    fetchBillsFromDb,
    deleteBillLog,
  } = useAppStore();
  const [search, setSearch] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('All');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Extract unique years from logs dynamically
  const availableYears = React.useMemo(() => {
    const yearsSet = new Set<string>();
    yearsSet.add('2026');
    billsLog.forEach((b) => {
      if (b.date && b.date.length >= 4) {
        const y = b.date.slice(0, 4);
        if (/^\d{4}$/.test(y)) yearsSet.add(y);
      }
    });
    return Array.from(yearsSet).sort((a, b) => b.localeCompare(a));
  }, [billsLog]);

  const filtered = React.useMemo(() => {
    return billsLog.filter((b) => {
      const matchesSearch = !search || b.service.toLowerCase().includes(search.toLowerCase());
      const matchesYear =
        selectedYear === 'All' ||
        (b.date && b.date.startsWith(selectedYear)) ||
        (b.nextRenewal && b.nextRenewal.startsWith(selectedYear));
      return matchesSearch && matchesYear;
    });
  }, [billsLog, search, selectedYear]);

  const yearTotalSpent = React.useMemo(() => {
    return filtered.reduce((sum, b) => sum + (b.amount || 0), 0);
  }, [filtered]);

  useEffect(() => {
    setPage(1);
  }, [search, selectedYear]);

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedRows = filtered.slice(startIndex, startIndex + pageSize);

  return (
    <div className="page">
      <PageHead
        title="Bill Log"
        subtitle="One row per payment (Synced with PostgreSQL / pgAdmin 4)"
        btnLabel="Log payment"
        onBtnClick={() => openModal('logPayment')}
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
                ? `PostgreSQL Connected (pgAdmin 4 · ledger_reel_db) — ${billsLog.length} live payment logs`
                : 'PostgreSQL Backend Offline — Showing cached local logs'}
            </span>
            {!dbConnected && (
              <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>
                Run <code>python run.py</code> inside <code>full-stack/backend</code> to connect live database.
              </div>
            )}
          </div>
        </div>
        <button
          className="mini-btn"
          onClick={() => fetchBillsFromDb()}
          disabled={isSyncing}
          style={{ padding: '6px 12px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}
        >
          {isSyncing ? 'Syncing...' : '🔄 Sync with DB'}
        </button>
      </div>

      {/* Filter and Year Control Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flex: 1, minWidth: 260 }}>
          <input
            className="search"
            placeholder="Search service, month or method..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ marginBottom: 0, flex: 1 }}
          />

          {/* Year Dropdown */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)', whiteSpace: 'nowrap' }}>
              📅 Year:
            </span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              style={{
                padding: '8px 14px',
                borderRadius: 8,
                border: '1px solid var(--border)',
                background: 'var(--card)',
                color: 'var(--fg)',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              <option value="All">All Years</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          {(search || selectedYear !== 'All') && (
            <button
              className="mini-btn"
              onClick={() => {
                setSearch('');
                setSelectedYear('All');
              }}
              style={{ padding: '6px 10px', fontSize: 12 }}
            >
              Reset
            </button>
          )}
        </div>

        {/* Filter Summary Metric Pill */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '6px 14px',
            borderRadius: 8,
            backgroundColor: 'var(--card)',
            border: '1px solid var(--border)',
            fontSize: 13,
          }}
        >
          <span style={{ color: 'var(--muted)' }}>
            Showing <strong>{filtered.length}</strong> {filtered.length === 1 ? 'payment' : 'payments'}
            {selectedYear !== 'All' ? ` in ${selectedYear}` : ''}
          </span>
          <span style={{ color: 'var(--border)' }}>|</span>
          <span style={{ fontWeight: 700, color: '#16a34a' }}>
            Total: {formatMoney(yearTotalSpent, currency)}
          </span>
        </div>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Service</th>
              <th>Month</th>
              <th>Amount</th>
              <th>Method</th>
              <th>Status</th>
              <th>Payment Date</th>
              <th>Next Renewal / Due</th>
              <th>Remark</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedRows.length ? (
              paginatedRows.map((b, idx) => {
                const renewalDate = b.nextRenewal;

                return (
                  <tr key={b.id || idx}>
                    <td>
                      <span style={{ fontWeight: 600 }}>{b.service}</span>
                    </td>
                    <td>{b.month}</td>
                    <td className="amt">{formatMoney(b.amount, currency)}</td>
                    <td>
                      <span className="badge neutral" style={{ fontSize: 11 }}>
                        {b.paymentMethod || b.method || 'UPI'}
                      </span>
                    </td>
                    <td>
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="mono">{formatDateShort(b.date, dateFormat)}</td>
                    <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                      {renewalDate ? (
                        <span
                          style={{
                            fontWeight: 600,
                            color: 'var(--accent)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            background: 'rgba(99, 102, 241, 0.08)',
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontSize: 12,
                          }}
                        >
                          📅 {formatDateShort(renewalDate, dateFormat)}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--muted)' }}>–</span>
                      )}
                    </td>
                    <td style={{ color: 'var(--muted)', fontSize: 12, maxWidth: 220, overflowWrap: 'anywhere' }}>
                      {b.remark || '–'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <button
                          className="mini-btn"
                          style={{ color: 'var(--accent)', borderColor: 'rgba(79, 70, 229, 0.3)', padding: '2px 8px' }}
                          onClick={() => openModal('editPayment', { payment: b })}
                          title="Edit payment log"
                        >
                          Edit
                        </button>
                        {b.id && (
                          <button
                            className="mini-btn"
                            style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)', padding: '2px 8px' }}
                            onClick={() => {
                              if (confirm(`Delete payment log for ${b.service} (${formatMoney(b.amount, currency)})?`)) {
                                deleteBillLog(b.id!);
                              }
                            }}
                            title="Delete from PostgreSQL database"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={9} className="empty">
                  No matches.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* PAGINATION BAR */}
        {totalItems > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 18px',
              borderTop: '1px solid var(--border)',
              background: 'var(--card)',
              fontSize: 12.5,
              color: 'var(--muted)',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>Show</span>
              <select
                className="f-select"
                style={{ padding: '4px 8px', fontSize: 12 }}
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value={5}>5 per page</option>
                <option value={10}>10 per page</option>
                <option value={25}>25 per page</option>
                <option value={50}>50 per page</option>
              </select>
              <span>
                Showing {startIndex + 1}–{Math.min(startIndex + pageSize, totalItems)} of {totalItems} payments
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                className="mini-btn"
                disabled={currentPage <= 1}
                onClick={() => setPage(1)}
                title="First page"
              >
                « First
              </button>
              <button
                className="mini-btn"
                disabled={currentPage <= 1}
                onClick={() => setPage(currentPage - 1)}
                title="Previous page"
              >
                ‹ Prev
              </button>
              <span style={{ padding: '0 8px', fontWeight: 600, color: 'var(--text)' }}>
                Page {currentPage} of {totalPages}
              </span>
              <button
                className="mini-btn"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(currentPage + 1)}
                title="Next page"
              >
                Next ›
              </button>
              <button
                className="mini-btn"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(totalPages)}
                title="Last page"
              >
                Last »
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
