import React, { useState } from 'react';
import {
  Box,
  Compass,
  FileText,
  Layers,
  LocateFixed,
  MapPin,
  MessageSquareText,
  Search,
  Users,
} from 'lucide-react';
import type {
  AppTab,
  BudgetItem,
  ChecklistItem,
  DestinationProfile,
  GuestEntry,
} from '../types/wedding';
import {
  GLOBAL_DESTINATIONS,
  formatLocalCurrency,
  formatShortLocalCurrency,
} from '../data/globalDestinations';

interface DashboardScreenProps {
  destination: DestinationProfile;
  guestCount: number;
  weddingDate: string;
  checklist: ChecklistItem[];
  budget: BudgetItem[];
  guests: GuestEntry[];
  geoLoading: boolean;
  geoStatus: string | null;
  onDetectLocation: () => void;
  onSelectPresetDestination: (destId: string) => void;
  onSelectCustomDestination: (city: string, country: string) => void;
  onChangeGuestCount: (count: number) => void;
  onChangeWeddingDate: (date: string) => void;
  onNavigate: (tab: AppTab) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  destination,
  guestCount,
  weddingDate,
  checklist,
  budget,
  guests,
  geoLoading,
  geoStatus,
  onDetectLocation,
  onSelectPresetDestination,
  onSelectCustomDestination,
  onChangeGuestCount,
  onChangeWeddingDate,
  onNavigate,
}) => {
  const [cityQuery, setCityQuery] = useState('');
  const [countryQuery, setCountryQuery] = useState('');

  const completedTasks = checklist.filter((c) => c.completed).length;
  const totalBudgetUsd = budget.reduce((s, b) => s + b.allocatedUsd, 0);
  const confirmedGuests = guests
    .filter((g) => g.rsvp === 'Confirmed')
    .reduce((s, g) => s + g.partySize, 0);

  const daysUntil = Math.max(
    0,
    Math.ceil((new Date(weddingDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  );

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityQuery.trim()) return;
    onSelectCustomDestination(cityQuery.trim(), countryQuery.trim() || 'International');
    setCityQuery('');
    setCountryQuery('');
  };

  return (
    <div className="space-y-8">
      {/* Hero Split (2-column balanced stretch) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#E4E6E1] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A605A]">
              <span>Active Destination</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#171A17]">
                {destination.city}, {destination.country}
              </span>
              <span aria-hidden="true">·</span>
              <span>{destination.currencyCode}</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171A17] leading-[1.08] max-w-2xl">
              Plan your wedding anywhere in the world.
            </h1>

            <p className="text-sm sm:text-base text-[#5A605A] leading-relaxed max-w-xl">
              {destination.summary}
            </p>
          </div>

          {/* Location Auto-Detect + Global City Search */}
          <div className="space-y-3 pt-4 border-t border-[#F0F1EE]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#171A17]">
                Choose Destination or Auto-Detect
              </span>
              <button
                type="button"
                onClick={onDetectLocation}
                disabled={geoLoading}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EEF3F0] hover:bg-[#E1EBE5] text-[#2D4A3E] text-xs font-semibold transition-colors disabled:opacity-60"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                {geoLoading ? 'Detecting GPS…' : 'Use My Current Location'}
              </button>
            </div>

            {geoStatus && <p className="text-xs text-[#5A605A]">{geoStatus}</p>}

            {/* Quick Global Destination Switcher */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {GLOBAL_DESTINATIONS.map((dest) => (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => onSelectPresetDestination(dest.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    destination.id === dest.id
                      ? 'bg-[#2D4A3E] text-white'
                      : 'bg-[#F4F5F3] text-[#171A17] hover:bg-[#EAECE7]'
                  }`}
                >
                  {dest.city.split(' & ')[0]}, {dest.country}
                </button>
              ))}
            </div>

            {/* Custom City / Country Search */}
            <form onSubmit={handleCustomSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div className="sm:col-span-5 relative">
                <Search className="w-3.5 h-3.5 text-[#7A807A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="Type any city (e.g. Lisbon, Bali)…"
                  className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-[#D4D7D0] text-xs text-[#171A17] focus:outline-none focus:ring-2 focus:ring-[#2D4A3E]"
                />
              </div>
              <input
                type="text"
                value={countryQuery}
                onChange={(e) => setCountryQuery(e.target.value)}
                placeholder="Country (e.g. Portugal)"
                className="sm:col-span-4 min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs text-[#171A17] focus:outline-none focus:ring-2 focus:ring-[#2D4A3E]"
              />
              <button
                type="submit"
                className="sm:col-span-3 min-h-[42px] px-3.5 py-2 rounded-xl bg-[#171A17] hover:bg-[#2D4A3E] text-white text-xs font-semibold transition-colors"
              >
                Tailor Region
              </button>
            </form>
          </div>
        </div>

        {/* Hero Visual */}
        <div className="lg:col-span-5 bg-white border border-[#E4E6E1] rounded-2xl overflow-hidden flex flex-col">
          <div className="relative flex-1 min-h-[260px] bg-[#EAECE7]">
            <img
              src={destination.heroImage}
              alt={`${destination.city} wedding inspiration`}
              referrerPolicy="no-referrer"
              className="w-full h-full lg:h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 text-white space-y-1">
              <p className="text-xs text-white/80">
                {destination.region} · Peak: {destination.peakSeasons.join(' / ')}
              </p>
              <p className="font-display text-2xl font-semibold">{destination.ceremonyStyle}</p>
            </div>
          </div>

          {/* Guest Count & Wedding Date Quick Adjusters */}
          <div className="p-5 bg-white border-t border-[#E4E6E1] grid grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="block text-[11px] font-medium text-[#5A605A]">Guest Count</span>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={20}
                  max={250}
                  step={5}
                  value={guestCount}
                  onChange={(e) => onChangeGuestCount(Number(e.target.value))}
                  className="w-full accent-[#2D4A3E]"
                />
                <span className="font-mono-num text-sm font-semibold text-[#171A17] shrink-0">
                  {guestCount}
                </span>
              </div>
            </label>

            <label className="space-y-1">
              <span className="block text-[11px] font-medium text-[#5A605A]">Target Date</span>
              <input
                type="date"
                value={weddingDate}
                onChange={(e) => onChangeWeddingDate(e.target.value)}
                className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-[#D4D7D0] text-xs font-mono-num text-[#171A17]"
              />
            </label>
          </div>
        </div>
      </section>

      {/* 4-Column Summary Strip below Hero Split */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('checklist')}
          className="bg-white border border-[#E4E6E1] hover:border-[#2D4A3E] rounded-2xl p-5 text-left transition-colors"
        >
          <p className="text-xs text-[#5A605A]">Checklist Progress</p>
          <p className="font-mono-num text-2xl font-semibold text-[#171A17] mt-1">
            {completedTasks} / {checklist.length}
          </p>
          <p className="text-xs text-[#2D4A3E] mt-1.5 font-medium">Open timeline →</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('budget')}
          className="bg-white border border-[#E4E6E1] hover:border-[#2D4A3E] rounded-2xl p-5 text-left transition-colors"
        >
          <p className="text-xs text-[#5A605A]">Estimated Budget ({destination.currencyCode})</p>
          <p className="font-mono-num text-2xl font-semibold text-[#171A17] mt-1">
            {formatShortLocalCurrency(totalBudgetUsd, destination)}
          </p>
          <p className="text-xs text-[#5A605A] mt-1.5 font-mono-num">
            {formatLocalCurrency(destination.avgCostPerGuestUsd, destination, false)} / guest avg
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('guests')}
          className="bg-white border border-[#E4E6E1] hover:border-[#2D4A3E] rounded-2xl p-5 text-left transition-colors"
        >
          <p className="text-xs text-[#5A605A]">Guests Confirmed</p>
          <p className="font-mono-num text-2xl font-semibold text-[#171A17] mt-1">
            {confirmedGuests} / {guestCount}
          </p>
          <p className="text-xs text-[#2D4A3E] mt-1.5 font-medium">Manage RSVPs →</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('marketplace')}
          className="bg-white border border-[#E4E6E1] hover:border-[#2D4A3E] rounded-2xl p-5 text-left transition-colors"
        >
          <p className="text-xs text-[#5A605A]">Countdown</p>
          <p className="font-mono-num text-2xl font-semibold text-[#171A17] mt-1">
            {daysUntil} days
          </p>
          <p className="text-xs text-[#2D4A3E] mt-1.5 font-medium">Browse local venues →</p>
        </button>
      </section>

      {/* Regional Cultural Traditions & Legal Requirements */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E4E6E1] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#2D4A3E]" />
              <h2 className="font-display text-2xl font-semibold text-[#171A17]">
                {destination.city} Cultural Traditions
              </h2>
            </div>
            <span className="text-xs text-[#5A605A]">{destination.country}</span>
          </div>

          <div className="divide-y divide-[#F0F1EE]">
            {destination.culturalTraditions.map((tradition) => (
              <div key={tradition.title} className="py-3.5 first:pt-1 last:pb-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#171A17]">{tradition.title}</p>
                  <span className="text-xs text-[#5A605A] shrink-0">{tradition.timing}</span>
                </div>
                <p className="text-xs text-[#5A605A] leading-relaxed">{tradition.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E4E6E1] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#2D4A3E]" />
              <h2 className="font-display text-2xl font-semibold text-[#171A17]">
                Legal & Residency Essentials
              </h2>
            </div>
            <span className="text-xs font-mono-num text-[#2D4A3E] font-medium">
              {destination.legalResidencyDays === 0
                ? '0-day residency'
                : `${destination.legalResidencyDays}-day residency`}
            </span>
          </div>

          <div className="divide-y divide-[#F0F1EE]">
            {destination.legalRequirements.map((req) => (
              <div key={req.title} className="py-3.5 first:pt-1 last:pb-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#171A17]">{req.title}</p>
                  <span className="text-xs text-[#5A605A] shrink-0">{req.leadTime}</span>
                </div>
                <p className="text-xs text-[#5A605A] leading-relaxed">{req.details}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Workspace Launchers (3D Venue Studio, Guests, AI Concierge, Architecture) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            tab: 'studio3d' as AppTab,
            icon: Box,
            title: '3D Venue & Seating Studio',
            desc: 'Orbit your ceremony arch & assign guests to banquet tables in 3D.',
          },
          {
            tab: 'guests' as AppTab,
            icon: Users,
            title: 'Guest List & RSVPs',
            desc: 'Track dietary notes, party counts, and export seating CSVs.',
          },
          {
            tab: 'assistant' as AppTab,
            icon: MessageSquareText,
            title: 'AI Destination Concierge',
            desc: `Ask Gemini about ${destination.city} laws, customs, and budgets.`,
          },
          {
            tab: 'architecture' as AppTab,
            icon: Layers,
            title: 'Mobile Stack & Paywall Code',
            desc: 'React Native, global geolocation, and RevenueCat $20/mo blueprint.',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.tab}
              type="button"
              onClick={() => onNavigate(card.tab)}
              className="bg-white border border-[#E4E6E1] hover:border-[#2D4A3E] rounded-2xl p-5 text-left space-y-2.5 transition-colors"
            >
              <div className="w-9 h-9 rounded-xl bg-[#EEF3F0] text-[#2D4A3E] flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-[#171A17]">{card.title}</h3>
              <p className="text-xs text-[#5A605A] leading-relaxed">{card.desc}</p>
            </button>
          );
        })}
      </section>
    </div>
  );
};
