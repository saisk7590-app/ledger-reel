import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore, formatMoney, formatDateShort } from '@data/store/useAppStore';
import { PageHead, ChartCard, YearTable } from '@components/common/CommonUI';
import { LineChart } from '@components/charts/Charts';
import { ROUTES } from '@app/router/routes';

export function ServiceDetailScreen() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { billsServices, billsLog, currency, dateFormat, openModal, deleteBillService, fetchBillsFromDb } = useAppStore();

  useEffect(() => {
    fetchBillsFromDb();
  }, []);

  const serviceName = decodeURIComponent(id || '');
  const normKey = (str: string) => (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const s = billsServices.find((x) => x.name === serviceName || normKey(x.name) === normKey(serviceName));

  if (!s) {
    return (
      <div className="page">
        <button className="back-link" onClick={() => navigate(ROUTES.billsServices)}>
          ← Back to Services
        </button>
        <div className="empty">Service not found.</div>
      </div>
    );
  }

  const hist = s.priceHistory && s.priceHistory.length ? s.priceHistory : [{ date: '2026-01-01', price: s.cost }];
  const years = Array.from(new Set(hist.map((h) => String(new Date(h.date).getFullYear())))).sort();
  const paidThisService = billsLog.filter((b) => normKey(b.service) === normKey(s.name) || b.service === s.name);
  const totalSpent = paidThisService.reduce((a, x) => a + x.amount, 0);

  const yearsTotals: Record<string, number> = {};
  years.forEach((y) => {
    const fromLog = paidThisService
      .filter((b) => new Date(b.date).getFullYear() === parseInt(y))
      .reduce((a, x) => a + x.amount, 0);
    yearsTotals[y] = fromLog;
  });

  const recentPayments = paidThisService
    .slice()
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  const renDate = s.renewalDate || s.nextRenewal || '';

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button className="back-link" onClick={() => navigate(ROUTES.billsServices)}>
          ← Back to Services
        </button>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="btn primary"
            style={{ padding: '6px 14px', fontSize: 13 }}
            onClick={() => openModal('logPayment', { prefillService: s.name })}
          >
            + Log payment
          </button>
          <button
            className="mini-btn"
            style={{ color: 'var(--accent)', borderColor: 'rgba(79, 70, 229, 0.4)', padding: '6px 14px', fontSize: 13 }}
            onClick={() => openModal('editService', { service: s })}
          >
            Edit service
          </button>
          <button
            className="mini-btn"
            style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.4)', padding: '6px 14px', fontSize: 13 }}
            onClick={async () => {
              if (confirm(`Are you sure you want to delete "${s.name}" from PostgreSQL database?`)) {
                await deleteBillService(s.id || s.name);
                navigate(ROUTES.billsServices);
              }
            }}
          >
            Delete service
          </button>
        </div>
      </div>

      <PageHead
        title={s.name}
        subtitle={`${s.category} · ${formatMoney(s.cost, currency)} / ${s.cycle.toLowerCase()}${
          renDate ? ` · renews ${formatDateShort(renDate, dateFormat)}` : ''
        }${s.remark ? ` · ${s.remark}` : ''}`}
      />

      <div className="detail-grid">
        <div className="detail-card">
          <div className="l">Current price</div>
          <div className="v">
            {formatMoney(s.cost, currency)} / {s.cycle.toLowerCase() === 'monthly' ? 'mo' : s.cycle.toLowerCase()}
          </div>
        </div>
        <div className="detail-card">
          <div className="l">Total spent</div>
          <div className="v">{formatMoney(totalSpent, currency)}</div>
        </div>
        <div className="detail-card">
          <div className="l">Start date</div>
          <div className="v" style={{ fontSize: 15 }}>
            {s.startDate ? formatDateShort(s.startDate, dateFormat) : '–'}
          </div>
        </div>
        <div className="detail-card">
          <div className="l">Next renewal</div>
          <div className="v" style={{ fontSize: 15 }}>
            {renDate ? formatDateShort(renDate, dateFormat) : '–'}
          </div>
        </div>
      </div>

      <ChartCard title="Price timeline" sub="How this service's cost has changed">
        <LineChart
          labels={hist.map((h) => String(new Date(h.date).getFullYear()))}
          values={hist.map((h) => h.price)}
          color="#1E9E6B"
        />
      </ChartCard>

      <div style={{ marginTop: 16 }}>
        <YearTable title="Year totals" rows={[{ name: s.name, data: yearsTotals }]} years={years} />
      </div>

      <div className="chart-card" style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>Recent payments</h3>
          {paidThisService.length > 5 && (
            <span
              className="back-link"
              style={{ margin: 0 }}
              onClick={() => openModal('allPayments', { serviceName: s.name })}
            >
              View all payments →
            </span>
          )}
        </div>
        {recentPayments.length ? (
          recentPayments.map((p, idx) => (
            <div className="stat-row" key={idx}>
              <div>
                <span className="mono">{formatDateShort(p.date, dateFormat)}</span>
                {p.remark && (
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{p.remark}</div>
                )}
              </div>
              <span className="v">{formatMoney(p.amount, currency)}</span>
            </div>
          ))
        ) : (
          <div className="empty">No payments logged for {s.name} yet.</div>
        )}
      </div>
    </div>
  );
}
