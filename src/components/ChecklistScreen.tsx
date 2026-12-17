import React, { useMemo, useState } from 'react';
import { Check, Lock, Plus, Trash2 } from 'lucide-react';
import type {
  ChecklistItem,
  ChecklistTimeline,
  DestinationProfile,
  ResourceCategory,
  SubscriptionState,
} from '../types/wedding';

interface ChecklistScreenProps {
  destination: DestinationProfile;
  items: ChecklistItem[];
  subscription: SubscriptionState;
  onToggleItem: (id: string) => void;
  onAddItem: (title: string, timeline: ChecklistTimeline, category: ResourceCategory) => void;
  onDeleteItem: (id: string) => void;
  onOpenPaywall: (reason: string) => void;
}

const TIMELINES: ChecklistTimeline[] = [
  '12+ Months',
  '6–9 Months',
  '3–6 Months',
  '1 Month',
  'Wedding Week',
];

const CATEGORIES: ResourceCategory[] = [
  'Venue & Catering',
  'Attire & Beauty',
  'Decor & Florals',
  'Photography & Music',
  'Legal & Paperwork',
  'Guest Logistics',
];

export const ChecklistScreen: React.FC<ChecklistScreenProps> = ({
  destination,
  items,
  subscription,
  onToggleItem,
  onAddItem,
  onDeleteItem,
  onOpenPaywall,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ResourceCategory>('All');
  const [newTitle, setNewTitle] = useState('');
  const [newTimeline, setNewTimeline] = useState<ChecklistTimeline>('6–9 Months');
  const [newCategory, setNewCategory] = useState<ResourceCategory>('Venue & Catering');

  const isPro = subscription.tier === 'trial' || subscription.tier === 'pro';

  const completedCount = items.filter((i) => i.completed).length;
  const pct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const filteredItems = useMemo(() => {
    return items.filter((item) => selectedCategory === 'All' || item.category === selectedCategory);
  }, [items, selectedCategory]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    if (!isPro && items.length >= 11) {
      onOpenPaywall(
        'Your free preview includes the starter checklist and 2 custom tasks. Start your 7-day free trial for unlimited checklist customization.'
      );
      return;
    }
    onAddItem(newTitle.trim(), newTimeline, newCategory);
    setNewTitle('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Progress Bar */}
      <div className="bg-white border border-[#E4E6E1] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[#5A605A]">
            <span>Smart Regional Timeline</span>
            <span aria-hidden="true">·</span>
            <span>{destination.city}, {destination.country}</span>
          </div>
          <h2 className="font-display text-3xl font-semibold text-[#171A17]">
            Checklist & Legal Milestones
          </h2>
          <p className="text-sm text-[#5A605A]">
            Includes {destination.country} residency rules, translations, and cultural traditions.
          </p>
        </div>

        <div className="min-w-[220px] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#171A17]">Completion</span>
            <span className="font-mono-num font-semibold text-[#2D4A3E]">
              {completedCount} / {items.length} ({pct}%)
            </span>
          </div>
          <div className="h-2.5 bg-[#EAECE7] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#2D4A3E] rounded-full transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedCategory('All')}
          className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 ${
            selectedCategory === 'All'
              ? 'bg-[#2D4A3E] text-white'
              : 'bg-white border border-[#E4E6E1] text-[#5A605A] hover:text-[#171A17]'
          }`}
        >
          All Resources
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 ${
              selectedCategory === cat
                ? 'bg-[#2D4A3E] text-white'
                : 'bg-white border border-[#E4E6E1] text-[#5A605A] hover:text-[#171A17]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Add New Task Form */}
      <form
        onSubmit={handleAdd}
        className="bg-white border border-[#E4E6E1] rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3"
      >
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add a custom planning task (e.g. Confirm airport shuttles)…"
          className="md:col-span-6 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4D7D0] text-sm text-[#171A17] focus:outline-none focus:ring-2 focus:ring-[#2D4A3E]"
        />
        <select
          aria-label="Timeline phase"
          value={newTimeline}
          onChange={(e) => setNewTimeline(e.target.value as ChecklistTimeline)}
          className="md:col-span-2 min-h-[44px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs text-[#171A17] bg-white"
        >
          {TIMELINES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          aria-label="Resource category"
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value as ResourceCategory)}
          className="md:col-span-2 min-h-[44px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs text-[#171A17] bg-white"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="md:col-span-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#2D4A3E] hover:bg-[#233B31] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Task
        </button>
      </form>

      {/* Grouped Timeline List */}
      <div className="space-y-5">
        {TIMELINES.map((timeline) => {
          const groupItems = filteredItems.filter((i) => i.timeline === timeline);
          if (groupItems.length === 0) return null;

          return (
            <section key={timeline} className="bg-white border border-[#E4E6E1] rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 bg-[#F8F8F6] border-b border-[#E4E6E1] flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#171A17]">{timeline}</h3>
                <span className="text-xs font-mono-num text-[#5A605A]">
                  {groupItems.filter((i) => i.completed).length} / {groupItems.length} done
                </span>
              </div>

              <div className="divide-y divide-[#F0F1EE]">
                {groupItems.map((item) => {
                  const lockedRegional = item.isRegionalSpecific && !isPro;

                  return (
                    <div
                      key={item.id}
                      className="px-5 py-4 flex items-start justify-between gap-4 hover:bg-[#FAFAFA] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (lockedRegional) {
                            onOpenPaywall(
                              `Regional legal & cultural guidance for ${destination.country} is unlocked in Atelier Vow Pro ($20/month).`
                            );
                            return;
                          }
                          onToggleItem(item.id);
                        }}
                        className="flex items-start gap-3.5 text-left flex-1 min-h-[44px]"
                      >
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            lockedRegional
                              ? 'border-[#D4D7D0] bg-[#F4F5F3] text-[#9A7B4F]'
                              : item.completed
                              ? 'bg-[#2D4A3E] border-[#2D4A3E] text-white'
                              : 'border-[#B8BDB4] bg-white'
                          }`}
                        >
                          {lockedRegional ? (
                            <Lock className="w-3 h-3" />
                          ) : item.completed ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : null}
                        </span>

                        <div className="space-y-1">
                          <p
                            className={`text-sm font-medium ${
                              item.completed ? 'line-through text-[#7A807A]' : 'text-[#171A17]'
                            }`}
                          >
                            {item.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A605A]">
                            <span>{item.category}</span>
                            {item.isRegionalSpecific && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#2D4A3E] font-medium">
                                  {destination.country} Local Requirement
                                </span>
                              </>
                            )}
                          </div>
                          {item.notes && !lockedRegional && (
                            <p className="text-xs text-[#5A605A] pt-0.5 leading-relaxed">{item.notes}</p>
                          )}
                          {lockedRegional && (
                            <p className="text-xs text-[#9A7B4F] pt-0.5">
                              Tap to preview Pro legal & cultural checklist details
                            </p>
                          )}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        aria-label={`Remove ${item.title}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#8A908A] hover:text-[#B43C3C] hover:bg-[#FDF2F2]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
