import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { BudgetItem, DestinationProfile, ResourceCategory } from '../types/wedding';
import { formatLocalCurrency, formatShortLocalCurrency } from '../data/globalDestinations';

interface BudgetScreenProps {
  destination: DestinationProfile;
  guestCount: number;
  items: BudgetItem[];
  onAddBudgetItem: (label: string, category: ResourceCategory, allocatedUsd: number, spentUsd: number) => void;
  onUpdateStatus: (id: string, status: BudgetItem['status']) => void;
  onDeleteItem: (id: string) => void;
}

const CATEGORIES: ResourceCategory[] = [
  'Venue & Catering',
  'Decor & Florals',
  'Photography & Music',
  'Attire & Beauty',
  'Legal & Paperwork',
  'Guest Logistics',
];

const CATEGORY_COLORS: Record<ResourceCategory, string> = {
  'Venue & Catering': '#2D4A3E',
  'Decor & Florals': '#5B7B6B',
  'Photography & Music': '#8FA89B',
  'Attire & Beauty': '#9A7B4F',
  'Legal & Paperwork': '#3A4A5A',
  'Guest Logistics': '#A8B2AA',
};

export const BudgetScreen: React.FC<BudgetScreenProps> = ({
  destination,
  guestCount,
  items,
  onAddBudgetItem,
  onUpdateStatus,
  onDeleteItem,
}) => {
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState<ResourceCategory>('Venue & Catering');
  const [allocatedLocal, setAllocatedLocal] = useState('');
  const [spentLocal, setSpentLocal] = useState('');

  const totals = useMemo(() => {
    const allocated = items.reduce((s, i) => s + i.allocatedUsd, 0);
    const spent = items.reduce((s, i) => s + i.spentUsd, 0);
    return {
      allocated,
      spent,
      remaining: Math.max(0, allocated - spent),
      pctSpent: allocated > 0 ? Math.min(100, Math.round((spent / allocated) * 100)) : 0,
    };
  }, [items]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const allocNum = Number(allocatedLocal);
    const spentNum = Number(spentLocal || '0');
    if (!label.trim() || !Number.isFinite(allocNum) || allocNum <= 0) return;

    const rate = destination.usdToLocalRate || 1;
    onAddBudgetItem(
      label.trim(),
      category,
      Math.round(allocNum / rate),
      Math.round(Math.max(0, spentNum) / rate)
    );
    setLabel('');
    setAllocatedLocal('');
    setSpentLocal('');
  };

  // Build SVG donut segments
  const donutSegments = useMemo(() => {
    const total = totals.allocated || 1;
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    return CATEGORIES.map((cat) => {
      const sum = items.filter((i) => i.category === cat).reduce((s, i) => s + i.allocatedUsd, 0);
      const fraction = sum / total;
      const strokeLength = fraction * circumference;
      const seg = {
        category: cat,
        sum,
        pct: Math.round(fraction * 100),
        color: CATEGORY_COLORS[cat],
        dasharray: `${strokeLength} ${circumference}`,
        dashoffset: -offset,
      };
      offset += strokeLength;
      return seg;
    }).filter((s) => s.sum > 0);
  }, [items, totals.allocated]);

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white border border-[#E4E6E1] rounded-2xl p-6 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#5A605A]">
              <span>Local Currency Budget</span>
              <span aria-hidden="true">·</span>
              <span>{destination.currencyCode} ({destination.currencySymbol})</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{guestCount} guests</span>
            </div>
            <h2 className="font-display text-3xl font-semibold text-[#171A17] mt-1">
              Wedding Budget & Resource Allocation
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#F0F1EE]">
            <div>
              <p className="text-xs text-[#5A605A]">Total Planned</p>
              <p className="font-mono-num text-2xl font-semibold text-[#171A17] mt-1">
                {formatShortLocalCurrency(totals.allocated, destination)}
              </p>
              {destination.currencyCode !== 'USD' && (
                <p className="text-[11px] font-mono-num text-[#5A605A]">
                  ~${totals.allocated.toLocaleString()} USD
                </p>
              )}
            </div>
            <div>
              <p className="text-xs text-[#5A605A]">Paid & Deposits</p>
              <p className="font-mono-num text-2xl font-semibold text-[#2D4A3E] mt-1">
                {formatShortLocalCurrency(totals.spent, destination)}
              </p>
              <p className="text-[11px] font-mono-num text-[#5A605A]">{totals.pctSpent}% committed</p>
            </div>
            <div>
              <p className="text-xs text-[#5A605A]">Remaining Balance</p>
              <p className="font-mono-num text-2xl font-semibold text-[#171A17] mt-1">
                {formatShortLocalCurrency(totals.remaining, destination)}
              </p>
              <p className="text-[11px] font-mono-num text-[#5A605A]">
                ~{formatShortLocalCurrency(Math.round(totals.allocated / Math.max(1, guestCount)), destination)} / guest
              </p>
            </div>
          </div>
        </div>

        {/* Category Breakdown Donut */}
        <div className="bg-white border border-[#E4E6E1] rounded-2xl p-6 flex items-center gap-5">
          <svg width="132" height="132" viewBox="0 0 132 132" className="shrink-0">
            <circle cx="66" cy="66" r="52" fill="none" stroke="#EAECE7" strokeWidth="14" />
            <g transform="rotate(-90 66 66)">
              {donutSegments.map((seg) => (
                <circle
                  key={seg.category}
                  cx="66"
                  cy="66"
                  r="52"
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="14"
                  strokeDasharray={seg.dasharray}
                  strokeDashoffset={seg.dashoffset}
                />
              ))}
            </g>
            <text
              x="66"
              y="64"
              textAnchor="middle"
              className="fill-[#171A17] text-sm font-semibold font-mono-num"
            >
              {totals.pctSpent}%
            </text>
            <text x="66" y="80" textAnchor="middle" className="fill-[#5A605A] text-[10px]">
              spent
            </text>
          </svg>

          <div className="space-y-1.5 flex-1 min-w-0">
            {donutSegments.map((seg) => (
              <div key={seg.category} className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2 truncate text-[#171A17]">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="truncate">{seg.category}</span>
                </span>
                <span className="font-mono-num text-[#5A605A] shrink-0">{seg.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add Expense Row */}
      <form
        onSubmit={handleAdd}
        className="bg-white border border-[#E4E6E1] rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3"
      >
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Expense item (e.g. Live String Trio, Marriage Apostille)…"
          className="md:col-span-4 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4D7D0] text-sm text-[#171A17] focus:outline-none focus:ring-2 focus:ring-[#2D4A3E]"
        />
        <select
          aria-label="Expense category"
          value={category}
          onChange={(e) => setCategory(e.target.value as ResourceCategory)}
          className="md:col-span-3 min-h-[44px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs text-[#171A17] bg-white"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          type="number"
          min="1"
          value={allocatedLocal}
          onChange={(e) => setAllocatedLocal(e.target.value)}
          placeholder={`Budget (${destination.currencyCode})`}
          className="md:col-span-2 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4D7D0] text-sm font-mono-num text-[#171A17]"
        />
        <input
          type="number"
          min="0"
          value={spentLocal}
          onChange={(e) => setSpentLocal(e.target.value)}
          placeholder={`Paid (${destination.currencyCode})`}
          className="md:col-span-2 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4D7D0] text-sm font-mono-num text-[#171A17]"
        />
        <button
          type="submit"
          className="md:col-span-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#2D4A3E] hover:bg-[#233B31] text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
        >
          <Plus className="w-4 h-4" />
          Add
        </button>
      </form>

      {/* Ledger Table */}
      <div className="bg-white border border-[#E4E6E1] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8F8F6] border-b border-[#E4E6E1] text-xs text-[#5A605A]">
                <th className="py-3.5 px-5 font-medium">Resource Item</th>
                <th className="py-3.5 px-4 font-medium">Category</th>
                <th className="py-3.5 px-4 font-medium text-right">Planned ({destination.currencyCode})</th>
                <th className="py-3.5 px-4 font-medium text-right">Committed</th>
                <th className="py-3.5 px-4 font-medium">Status</th>
                <th className="py-3.5 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F1EE] text-sm">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-[#FAFAFA]">
                  <td className="py-3.5 px-5 font-medium text-[#171A17]">{item.label}</td>
                  <td className="py-3.5 px-4 text-xs text-[#5A605A]">{item.category}</td>
                  <td className="py-3.5 px-4 text-right font-mono-num text-[#171A17]">
                    {formatLocalCurrency(item.allocatedUsd, destination, false)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num text-[#5A605A]">
                    {formatLocalCurrency(item.spentUsd, destination, false)}
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      aria-label={`Status for ${item.label}`}
                      value={item.status}
                      onChange={(e) => onUpdateStatus(item.id, e.target.value as BudgetItem['status'])}
                      className="text-xs border border-[#D4D7D0] rounded-lg px-2.5 py-1.5 bg-white text-[#171A17]"
                    >
                      <option value="Planned">Planned</option>
                      <option value="Deposit Paid">Deposit Paid</option>
                      <option value="Paid">Paid</option>
                    </select>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      aria-label={`Delete ${item.label}`}
                      className="p-2 rounded-lg text-[#8A908A] hover:text-[#B43C3C] hover:bg-[#FDF2F2]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
