import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useAppStore,
  formatMoney,
  formatDateShort,
  BILL_CATEGORIES,
} from '@data/store/useAppStore';
import { PageHead } from '@components/common/CommonUI';
import { ROUTES } from '@app/router/routes';

export function ServicesScreen() {
  const navigate = useNavigate();
  const {
    billsServices,
    masterData,
    currency,
    dateFormat,
    openModal,
    dbConnected,
    isSyncing,
    fetchBillsFromDb,
    deleteBillService,
  } = useAppStore();
  const [catFilter, setCatFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = billsServices.filter((s) => {
    if (catFilter !== 'All' && s.category !== catFilter) return false;
    if (search && !s.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  useEffect(() => {
    setPage(1);
  }, [catFilter, search]);

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedRows = filtered.slice(startIndex, startIndex + pageSize);

  return (
    <div className="page">
      <PageHead
        title="Services"
        subtitle="What you subscribe to or pay for regularly (Synced with PostgreSQL / pgAdmin 4)"
        btnLabel="Add service"
        onBtnClick={() => openModal('addService')}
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
                ? `PostgreSQL Connected (pgAdmin 4 · ledger_reel_db) — ${billsServices.length} live services`
                : 'PostgreSQL Backend Offline — Showing cached local services'}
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

      <div className="filter-row">
        {['All', ...masterData.billCategories].map((c) => (
          <button
            key={c}
            className={`chip ${catFilter === c ? 'active' : ''}`}
            onClick={() => setCatFilter(c)}
          >
            {c}
          </button>
        ))}
      </div>

      <input
        className="search"
        placeholder="Search services..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Service</th>
              <th>Category</th>
              <th>Cost</th>
              <th>Cycle</th>
              <th>Renews</th>
              <th>Remark</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedRows.length ? (
              paginatedRows.map((s) => (
                <tr
                  key={s.name}
                  onClick={() => navigate(ROUTES.billsServiceDetail.replace(':id', encodeURIComponent(s.name)))}
                  style={{ cursor: 'pointer' }}
                >
                  <td>
                    <span className="clickable-title">{s.name}</span>
                  </td>
                  <td>
                    <span className="badge neutral">{s.category}</span>
                  </td>
                  <td className="amt">{formatMoney(s.cost, currency)}</td>
                  <td>{s.cycle}</td>
                  <td className="mono">{formatDateShort(s.renewalDate || s.nextRenewal, dateFormat)}</td>
                  <td style={{ color: 'var(--muted)', fontSize: 12, maxWidth: 220, overflowWrap: 'anywhere' }}>
                    {s.remark || '–'}
                  </td>
                  <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      <button
                        className="mini-btn"
                        style={{ color: 'var(--accent)', borderColor: 'rgba(79, 70, 229, 0.3)', padding: '2px 8px' }}
                        onClick={() => openModal('editService', { service: s })}
                        title="Edit service details"
                      >
                        Edit
                      </button>
                      <button
                        className="mini-btn"
                        style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)', padding: '2px 8px' }}
                        onClick={() => {
                          if (confirm(`Delete service "${s.name}" from PostgreSQL database?`)) {
                            deleteBillService(s.id || s.name);
                          }
                        }}
                        title="Delete from PostgreSQL database"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="empty">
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
                Showing {startIndex + 1}–{Math.min(startIndex + pageSize, totalItems)} of {totalItems} services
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
