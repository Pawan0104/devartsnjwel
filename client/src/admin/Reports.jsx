import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BarChart3 } from 'lucide-react';
import { adminApi } from '../api/endpoints.js';
import { errorMessage, formatMoney } from '../utils/format.js';
import {
  Button, EmptyState, Field, Input, Select, Skeleton,
} from '../components/ui.jsx';
import { SEO } from '../components/SEO.jsx';

const isoDate = (date) => date.toISOString().slice(0, 10);
const daysAgo = (days) => isoDate(new Date(Date.now() - days * 86400000));

function periodLabel(row, group) {
  const id = row?._id || {};
  if (group === 'month') {
    const year = Number(id.year);
    const month = Number(id.month);
    if (year && month) return new Date(year, month - 1, 1).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
    return `${month || '—'}/${year || '—'}`;
  }
  if (!id.day) return 'Unknown';
  const date = new Date(`${id.day}T00:00:00`);
  return Number.isNaN(date.getTime()) ? id.day : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function periodKey(row, group) {
  const id = row?._id || {};
  return group === 'month' ? `${id.year || ''}-${String(id.month || '').padStart(2, '0')}` : String(id.day || 'unknown');
}

export default function Reports() {
  const [from, setFrom] = useState(() => daysAgo(30));
  const [to, setTo] = useState(() => isoDate(new Date()));
  const [group, setGroup] = useState('day');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const invalidRange = Boolean(from && to && from > to);

  useEffect(() => {
    if (invalidRange) {
      setRows([]);
      setLoading(false);
      setError('');
      return undefined;
    }
    let active = true;
    setLoading(true);
    setError('');
    adminApi.salesReport({ from, to, group }).then((result) => {
      if (!active) return;
      setRows(Array.isArray(result) ? result : []);
      setLoading(false);
    }).catch((err) => {
      if (!active) return;
      setRows([]);
      setError(errorMessage(err));
      setLoading(false);
    });
    return () => { active = false; };
  }, [from, to, group, reloadKey, invalidRange]);

  const points = useMemo(() => rows
    .map((row) => ({
      key: periodKey(row, group),
      label: periodLabel(row, group),
      orders: Number(row.orders) || 0,
      revenueMinor: Number(row.revenueMinor) || 0,
    }))
    .sort((a, b) => a.key.localeCompare(b.key)), [rows, group]);

  const totals = useMemo(() => points.reduce((sum, point) => ({
    orders: sum.orders + point.orders,
    revenueMinor: sum.revenueMinor + point.revenueMinor,
  }), { orders: 0, revenueMinor: 0 }), [points]);
  const maxRevenue = Math.max(1, ...points.map((point) => point.revenueMinor));

  return (
    <div>
      <SEO title="Sales reports" path="/admin/reports" noindex />
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-7">
        <div>
          <p className="eyebrow mb-2">Insights</p>
          <h1 className="text-3xl sm:text-4xl">Sales report</h1>
          <p className="mt-2 text-sm text-muted">Paid orders grouped by day or month. Every change refreshes the report.</p>
        </div>
        <Button variant="outline" onClick={() => setReloadKey((key) => key + 1)} disabled={invalidRange}>Refresh</Button>
      </div>

      <section className="surface mt-8 p-5 sm:p-6" aria-label="Report filters">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_180px]">
          <Field label="From" hint="Inclusive start date">
            <Input type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} />
          </Field>
          <Field label="To" hint="Inclusive end date">
            <Input type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} />
          </Field>
          <Field label="Group by">
            <Select value={group} onChange={(event) => setGroup(event.target.value)}>
              <option value="day">Day</option>
              <option value="month">Month</option>
            </Select>
          </Field>
        </div>
        {invalidRange && <p className="mt-4 text-xs text-red-600">The start date must be on or before the end date. Adjust the range to load the report.</p>}
      </section>

      {loading ? (
        <div className="mt-8 space-y-6">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-52 w-full" />
        </div>
      ) : error ? (
        <div className="surface mt-8">
          <EmptyState icon={AlertTriangle} title="Report unavailable" description={error} action={<Button variant="outline" onClick={() => setReloadKey((key) => key + 1)}>Try again</Button>} />
        </div>
      ) : !points.length ? (
        <div className="surface mt-8">
          <EmptyState icon={BarChart3} title="No paid orders in this range" description="Try widening the dates or switching the grouping." />
        </div>
      ) : (
        <>
          <section className="surface mt-8 overflow-hidden">
            <div className="border-b border-line px-6 py-5">
              <p className="eyebrow mb-1">Breakdown</p>
              <h2 className="text-xl">Revenue by {group}</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-ivory/60 text-[10px] uppercase tracking-[0.16em] text-muted">
                    <th className="px-6 py-3 font-semibold">Period</th>
                    <th className="px-6 py-3 text-right font-semibold">Paid orders</th>
                    <th className="px-6 py-3 text-right font-semibold">Revenue</th>
                    <th className="px-6 py-3 font-semibold">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {points.map((point) => (
                    <tr key={point.key} className="hover:bg-ivory/60">
                      <td className="px-6 py-4">{point.label}</td>
                      <td className="px-6 py-4 text-right">{point.orders}</td>
                      <td className="px-6 py-4 text-right">{formatMoney(point.revenueMinor)}</td>
                      <td className="px-6 py-4">
                        <div className="h-2 w-full max-w-[220px] bg-ivory" role="img" aria-label={`${point.label} revenue share`}>
                          <div className="h-full bg-gold" style={{ width: `${Math.max(2, (point.revenueMinor / maxRevenue) * 100)}%` }} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-ink bg-ink text-white">
                    <td className="px-6 py-4 font-medium">Total</td>
                    <td className="px-6 py-4 text-right">{totals.orders}</td>
                    <td className="px-6 py-4 text-right">{formatMoney(totals.revenueMinor)}</td>
                    <td className="px-6 py-4 text-xs text-white/60">
                      {totals.orders ? `${formatMoney(Math.round(totals.revenueMinor / totals.orders))} average` : '—'}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          <section className="surface mt-6 p-6" aria-label="Revenue chart">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <p className="eyebrow mb-1">Trend</p>
                <h2 className="text-xl">Revenue comparison</h2>
              </div>
              <p className="text-xs text-muted">Bar length is relative to the highest period in this range.</p>
            </div>
            <div className="mt-6 space-y-3">
              {points.map((point) => (
                <div key={point.key} className="grid grid-cols-[110px_1fr_96px] items-center gap-3 text-xs sm:grid-cols-[150px_1fr_120px]">
                  <span className="truncate text-muted" title={point.label}>{point.label}</span>
                  <div className="h-3 w-full bg-ivory" role="img" aria-label={`${point.label}: ${formatMoney(point.revenueMinor)} across ${point.orders} paid orders`}>
                    <div className="h-full bg-gradient-to-r from-gold-dark to-gold transition-all duration-500" style={{ width: `${(point.revenueMinor / maxRevenue) * 100}%` }} />
                  </div>
                  <span className="text-right font-medium">{formatMoney(point.revenueMinor)}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
