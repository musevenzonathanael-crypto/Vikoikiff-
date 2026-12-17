import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Globe2,
  Lock,
  MapPin,
  MessageSquare,
  Search,
  Send,
  Star,
  Users,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  BookingRecord,
  DestinationProfile,
  LiveBooking,
  LiveBookingMessage,
  LiveProviderListing,
  MarketplaceKind,
  MarketplaceListing,
  SubscriptionState,
  UserProfile,
  VendorMessage,
} from '../types/wedding';
import { formatLocalCurrency, formatShortLocalCurrency } from '../data/globalDestinations';
import {
  createLiveBooking,
  fetchBookingMessages,
  sendBookingMessage,
} from '../lib/firebase';

interface MarketplaceScreenProps {
  user: User | null;
  userProfile: UserProfile | null;
  destination: DestinationProfile;
  listings: MarketplaceListing[];
  liveProviders: LiveProviderListing[];
  liveBookings: LiveBooking[];
  guestCount: number;
  subscription: SubscriptionState;
  messages: VendorMessage[];
  bookings: BookingRecord[];
  onSendVendorMessage: (listingId: string, text: string) => boolean;
  onBookListing: (listing: MarketplaceListing, date: string) => void;
  onRefreshLiveData: () => Promise<void>;
  onOpenPaywall: (reason: string) => void;
  onOpenAuthModal: () => void;
}

const CATEGORY_TABS: Array<{ id: 'all' | MarketplaceKind; label: string }> = [
  { id: 'all', label: 'All Services' },
  { id: 'venue', label: 'Venues' },
  { id: 'catering', label: 'Catering' },
  { id: 'floral', label: 'Florals' },
  { id: 'photography', label: 'Photo & Film' },
  { id: 'music', label: 'Music' },
  { id: 'officiant', label: 'Legal & Officiants' },
];

export const MarketplaceScreen: React.FC<MarketplaceScreenProps> = ({
  user,
  userProfile,
  destination,
  listings,
  liveProviders,
  liveBookings,
  guestCount,
  subscription,
  messages,
  bookings,
  onSendVendorMessage,
  onBookListing,
  onRefreshLiveData,
  onOpenPaywall,
  onOpenAuthModal,
}) => {
  const [kindFilter, setKindFilter] = useState<'all' | MarketplaceKind>('all');
  const [onlyMyInterests, setOnlyMyInterests] = useState(false);
  const [showAllGlobalProviders, setShowAllGlobalProviders] = useState(true);
  const [query, setQuery] = useState('');

  // Curated detail modal
  const [selectedListing, setSelectedListing] = useState<MarketplaceListing | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [draftMessage, setDraftMessage] = useState('');

  // Live Provider modal
  const [selectedProvider, setSelectedProvider] = useState<LiveProviderListing | null>(null);
  const [providerDate, setProviderDate] = useState<string>('');
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [liveThread, setLiveThread] = useState<LiveBookingMessage[]>([]);
  const [liveMsgInput, setLiveMsgInput] = useState('');

  const isPro = subscription.tier === 'trial' || subscription.tier === 'pro';
  const bookerInterests = userProfile?.role === 'booker' ? userProfile.interests : [];

  const activeProviderBooking = useMemo(() => {
    if (!selectedProvider) return null;
    return liveBookings.find((b) => b.providerId === selectedProvider.id) ?? null;
  }, [liveBookings, selectedProvider]);

  useEffect(() => {
    if (!activeProviderBooking) {
      setLiveThread([]);
      return;
    }
    let active = true;
    fetchBookingMessages(activeProviderBooking.id).then((msgs) => {
      if (active) setLiveThread(msgs);
    });
    return () => {
      active = false;
    };
  }, [activeProviderBooking]);

  const filteredLiveProviders = useMemo(() => {
    return liveProviders.filter((prov) => {
      const matchesKind = kindFilter === 'all' || prov.kind === kindFilter;
      const matchesInterest =
        !onlyMyInterests || bookerInterests.length === 0 || bookerInterests.includes(prov.kind);
      const matchesLocation =
        showAllGlobalProviders ||
        prov.city.toLowerCase().includes(destination.city.toLowerCase()) ||
        prov.country.toLowerCase().includes(destination.country.toLowerCase());
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        prov.businessName.toLowerCase().includes(q) ||
        prov.profession.toLowerCase().includes(q) ||
        prov.city.toLowerCase().includes(q) ||
        prov.country.toLowerCase().includes(q);
      return matchesKind && matchesInterest && matchesLocation && matchesQuery;
    });
  }, [liveProviders, kindFilter, onlyMyInterests, bookerInterests, showAllGlobalProviders, destination, query]);

  const regionalListings = useMemo(() => {
    const exact = listings.filter((l) => l.destinationId === destination.id);
    if (exact.length > 0) return exact;
    return [
      {
        id: `custom-ven-${destination.id}`,
        destinationId: destination.id,
        kind: 'venue' as MarketplaceKind,
        name: `${destination.city} Heritage Courtyard & Terrace`,
        neighborhood: `${destination.city} Center`,
        rating: 4.92,
        reviewCount: 44,
        basePriceUsd: Math.round(destination.avgCostPerGuestUsd * 26),
        pricingUnit: 'event' as const,
        maxCapacity: 130,
        image: destination.heroImage,
        highlights: ['Exclusive full-day buyout', 'Indoor rain backup salon', 'Local concierge team'],
        availableDates: ['2027-05-15', '2027-06-19', '2027-09-18'],
        description: `Curated flagship venue space in ${destination.city}, ${destination.country} tailored for international destination celebrations.`,
        responseTime: 'Replies within 3h',
      },
      {
        id: `custom-cat-${destination.id}`,
        destinationId: destination.id,
        kind: 'catering' as MarketplaceKind,
        name: `${destination.city} Artisanal Culinary & Wine`,
        neighborhood: destination.country,
        rating: 4.89,
        reviewCount: 38,
        basePriceUsd: Math.round(destination.avgCostPerGuestUsd * 0.42),
        pricingUnit: 'per_guest' as const,
        highlights: ['Seasonal regional tasting menu', 'Dietary adaptations included', 'Local sommelier pairing'],
        availableDates: ['2027-05-15', '2027-06-19', '2027-09-18'],
        description: `Full-service regional banquet catering celebrating the culinary heritage of ${destination.country}.`,
        responseTime: 'Replies within 2h',
      },
    ];
  }, [listings, destination]);

  const filteredCurated = useMemo(() => {
    return regionalListings.filter((item) => {
      const matchesKind = kindFilter === 'all' || item.kind === kindFilter;
      const matchesInterest =
        !onlyMyInterests || bookerInterests.length === 0 || bookerInterests.includes(item.kind);
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.neighborhood.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchesKind && matchesInterest && matchesQuery;
    });
  }, [regionalListings, kindFilter, onlyMyInterests, bookerInterests, query]);

  const estimateTotalUsd = (basePriceUsd: number, pricingUnit: 'event' | 'per_guest' | 'package') =>
    pricingUnit === 'per_guest' ? basePriceUsd * guestCount : basePriceUsd;

  const openListing = (item: MarketplaceListing) => {
    setSelectedListing(item);
    setSelectedDate(item.availableDates[0] ?? '');
    setDraftMessage('');
  };

  const openProvider = (prov: LiveProviderListing) => {
    setSelectedProvider(prov);
    setProviderDate(prov.availableDates[0] ?? '2027-06-19');
    setBookingNotes('');
    setLiveMsgInput('');
  };

  const listingMessages = useMemo(() => {
    if (!selectedListing) return [];
    return messages.filter((m) => m.listingId === selectedListing.id);
  }, [messages, selectedListing]);

  const existingCuratedBooking = useMemo(() => {
    if (!selectedListing) return null;
    return bookings.find((b) => b.listingId === selectedListing.id) ?? null;
  }, [bookings, selectedListing]);

  const handleMessageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedListing || !draftMessage.trim()) return;
    const ok = onSendVendorMessage(selectedListing.id, draftMessage.trim());
    if (ok) setDraftMessage('');
  };

  const handleLiveBookProvider = async () => {
    if (!selectedProvider || !providerDate) return;
    if (!user) {
      onOpenAuthModal();
      return;
    }
    if (!isPro) {
      onOpenPaywall(
        'Direct provider booking requests require Atelier Vow Pro ($20/month after 7-day free trial).'
      );
      return;
    }

    setBookingBusy(true);
    try {
      await createLiveBooking(
        user.uid,
        userProfile?.displayName || user.displayName || 'Booker',
        selectedProvider,
        providerDate,
        guestCount,
        bookingNotes
      );
      await onRefreshLiveData();
    } finally {
      setBookingBusy(false);
    }
  };

  const handleSendLiveThreadMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeProviderBooking || !liveMsgInput.trim()) return;
    await sendBookingMessage(activeProviderBooking.id, user.uid, 'booker', liveMsgInput.trim());
    setLiveMsgInput('');
    const updated = await fetchBookingMessages(activeProviderBooking.id);
    setLiveThread(updated);
  };

  return (
    <div className="space-y-8">
      {/* Header & Search */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A605A]">
            <MapPin className="w-3.5 h-3.5 text-[#2D4A3E]" />
            <span>{destination.city}, {destination.country}</span>
            <span aria-hidden="true">·</span>
            <span>Prices in {destination.currencyCode}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{guestCount} guests</span>
          </div>
          <h2 className="font-display text-3xl font-semibold text-[#171A17] mt-1">
            Professionals, Venues & Local Vendors
          </h2>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-[#7A807A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search profession, city, or venue…"
            className="w-full min-h-[44px] pl-10 pr-4 py-2 bg-white border border-[#D4D7D0] rounded-xl text-sm text-[#171A17] focus:outline-none focus:ring-2 focus:ring-[#2D4A3E]"
          />
        </div>
      </div>

      {/* Category Filter Tabs + Booker Interest Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setKindFilter(tab.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                kindFilter === tab.id
                  ? 'bg-[#2D4A3E] text-white'
                  : 'bg-white border border-[#E4E6E1] text-[#5A605A] hover:text-[#171A17]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {bookerInterests.length > 0 && (
            <button
              type="button"
              onClick={() => setOnlyMyInterests((prev) => !prev)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                onlyMyInterests
                  ? 'bg-[#2D4A3E] text-white'
                  : 'bg-[#EEF3F0] text-[#2D4A3E] hover:bg-[#E1EBE5]'
              }`}
            >
              {onlyMyInterests ? 'Showing My Interests' : `Match My Interests (${bookerInterests.length})`}
            </button>
          )}
        </div>
      </div>

      {/* Live Registered Providers ("The ones getting booked" with Profession & Location) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#171A17]">
              Professionals Available to Book
            </h3>
            <p className="text-xs text-[#5A605A]">
              Live professionals registered with their profession and service location.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAllGlobalProviders((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E4E6E1] text-xs font-medium text-[#171A17] hover:bg-[#F4F5F3]"
            >
              <Globe2 className="w-3.5 h-3.5 text-[#2D4A3E]" />
              {showAllGlobalProviders ? 'Showing Global Locations' : `Filtered to ${destination.city}`}
            </button>
          </div>
        </div>

        {filteredLiveProviders.length === 0 ? (
          <div className="bg-white border border-[#E4E6E1] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#171A17]">
                No registered providers match this filter yet
              </p>
              <p className="text-xs text-[#5A605A] mt-0.5">
                Are you a photographer, chef, florist, or venue host? List your profession and location to get booked.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#2D4A3E] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              List Your Profession
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredLiveProviders.map((prov) => {
              const booked = liveBookings.find((b) => b.providerId === prov.id);
              const totalUsd = estimateTotalUsd(prov.basePriceUsd, prov.pricingUnit);
              const isInterestMatch = bookerInterests.includes(prov.kind);

              return (
                <article
                  key={prov.id}
                  className="bg-white border border-[#E4E6E1] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:shadow-md transition-shadow"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#5A605A]">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#2D4A3E]">
                        <Briefcase className="w-3.5 h-3.5" />
                        {prov.profession}
                      </span>
                      {isInterestMatch && (
                        <span className="text-[11px] font-medium text-[#9A7B4F]">Matches Interest</span>
                      )}
                    </div>

                    <div>
                      <h4 className="font-display text-xl font-semibold text-[#171A17]">
                        {prov.businessName}
                      </h4>
                      <p className="text-xs text-[#5A605A] mt-1 inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#2D4A3E] shrink-0" />
                        <span>
                          {prov.neighborhood ? `${prov.neighborhood}, ` : ''}
                          {prov.city}, {prov.country}
                        </span>
                      </p>
                      {typeof prov.lat === 'number' && typeof prov.lng === 'number' && (
                        <p className="text-[11px] font-mono-num text-[#7A807A] mt-0.5">
                          Coordinates: {prov.lat.toFixed(3)}, {prov.lng.toFixed(3)}
                        </p>
                      )}
                    </div>

                    <p className="text-xs text-[#5A605A] line-clamp-2 leading-relaxed">
                      {prov.description}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-[#F0F1EE]">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <p className="font-mono-num text-base font-semibold text-[#171A17]">
                          {formatShortLocalCurrency(totalUsd, destination)}
                        </p>
                        <p className="text-[11px] text-[#5A605A]">
                          {prov.pricingUnit === 'per_guest' ? `Per guest · ${guestCount} guests` : `${prov.pricingUnit} rate`}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-[#2D4A3E]">
                        {booked ? `Status: ${booked.status}` : `${prov.availableDates.length} dates open`}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openProvider(prov)}
                      className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#2D4A3E] hover:bg-[#233B31] text-white text-xs font-semibold transition-colors"
                    >
                      {booked ? 'View Booking & Messages' : 'Book & View Location'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Curated Regional Venues & Vendors */}
      <section className="space-y-4">
        <div>
          <h3 className="font-display text-2xl font-semibold text-[#171A17]">
            Curated {destination.city} Venues & Studios
          </h3>
          <p className="text-xs text-[#5A605A]">
            Regional highlights calibrated to {destination.currencyCode} pricing.
          </p>
        </div>

        {filteredCurated.length === 0 ? (
          <div className="bg-white border border-[#E4E6E1] rounded-2xl p-8 text-center">
            <p className="text-sm text-[#5A605A]">No curated listings match the active filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCurated.map((item) => {
              const booked = bookings.find((b) => b.listingId === item.id);
              const totalUsd = estimateTotalUsd(item.basePriceUsd, item.pricingUnit);

              return (
                <article
                  key={item.id}
                  className="bg-white border border-[#E4E6E1] rounded-2xl overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-md"
                >
                  <div>
                    {item.image ? (
                      <div className="relative h-48 bg-[#EAECE7] overflow-hidden">
                        <img
                          src={item.image}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="h-24 bg-gradient-to-br from-[#EEF3F0] to-[#F4F5F3] px-5 flex items-center justify-between border-b border-[#E4E6E1]">
                        <span className="text-xs font-medium text-[#2D4A3E] capitalize">{item.kind}</span>
                        <span className="text-xs text-[#5A605A]">{item.responseTime}</span>
                      </div>
                    )}

                    <div className="p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#5A605A]">
                        <span className="truncate">{item.neighborhood}</span>
                        <span className="inline-flex items-center gap-1 text-[#171A17] font-medium shrink-0">
                          <Star className="w-3.5 h-3.5 fill-[#9A7B4F] text-[#9A7B4F]" />
                          <span className="font-mono-num">{item.rating.toFixed(2)}</span>
                          <span className="text-[#5A605A]">({item.reviewCount})</span>
                        </span>
                      </div>

                      <h4 className="font-display text-xl font-semibold text-[#171A17] leading-snug">
                        {item.name}
                      </h4>

                      <p className="text-xs text-[#5A605A] line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>

                      <div className="pt-2 border-t border-[#F0F1EE] flex items-baseline justify-between gap-2">
                        <div>
                          <p className="font-mono-num text-base font-semibold text-[#171A17]">
                            {formatShortLocalCurrency(totalUsd, destination)}
                          </p>
                          <p className="text-[11px] text-[#5A605A]">
                            {item.pricingUnit === 'per_guest'
                              ? `${formatShortLocalCurrency(item.basePriceUsd, destination)} / guest`
                              : item.maxCapacity
                              ? `Up to ${item.maxCapacity} guests`
                              : 'Complete regional package'}
                          </p>
                        </div>

                        <span className="text-xs text-[#2D4A3E] font-medium">
                          {booked ? `Booked · ${booked.date}` : `${item.availableDates.length} dates open`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-1 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openListing(item)}
                      className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-[#2D4A3E] hover:bg-[#233B31] text-white text-xs font-semibold transition-colors"
                    >
                      {booked ? 'Manage Booking' : 'Availability & Book'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openListing(item)}
                      aria-label={`Message ${item.name}`}
                      className="min-w-[44px] min-h-[44px] rounded-xl border border-[#D4D7D0] text-[#171A17] hover:bg-[#F4F5F3] flex items-center justify-center"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Live Provider Detail & Booking Modal */}
      {selectedProvider && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171A17]/55 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-2xl border border-[#E4E6E1] shadow-xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4E6E1] flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#2D4A3E] font-medium">{selectedProvider.profession}</p>
                <h3 className="font-display text-2xl font-semibold text-[#171A17]">
                  {selectedProvider.businessName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProvider(null)}
                aria-label="Close provider details"
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#5A605A] hover:bg-[#F4F5F3]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E6E1] space-y-1.5">
                <p className="text-xs font-semibold text-[#171A17] inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#2D4A3E]" />
                  Service Location
                </p>
                <p className="text-sm text-[#171A17]">
                  {selectedProvider.neighborhood ? `${selectedProvider.neighborhood}, ` : ''}
                  {selectedProvider.city}, {selectedProvider.country}
                </p>
                {typeof selectedProvider.lat === 'number' && typeof selectedProvider.lng === 'number' && (
                  <p className="text-xs font-mono-num text-[#5A605A]">
                    GPS Pin: {selectedProvider.lat.toFixed(4)}, {selectedProvider.lng.toFixed(4)}
                  </p>
                )}
              </div>

              <p className="text-sm text-[#5A605A] leading-relaxed">{selectedProvider.description}</p>

              <div className="space-y-3 pt-2 border-t border-[#E4E6E1]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#171A17]">Select Date</span>
                  <span className="font-mono-num font-semibold text-[#171A17]">
                    {formatLocalCurrency(
                      estimateTotalUsd(selectedProvider.basePriceUsd, selectedProvider.pricingUnit),
                      destination
                    )}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {selectedProvider.availableDates.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setProviderDate(d)}
                      className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-mono-num font-medium ${
                        providerDate === d
                          ? 'bg-[#2D4A3E] text-white'
                          : 'bg-[#F4F5F3] text-[#171A17]'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>

                {activeProviderBooking ? (
                  <div className="space-y-4 pt-2">
                    <div className="p-3.5 rounded-xl bg-[#EEF3F0] text-[#2D4A3E] text-xs font-medium flex items-center justify-between">
                      <span>
                        Booking {activeProviderBooking.status} for {activeProviderBooking.eventDate}
                      </span>
                      <span className="font-mono-num">
                        ${activeProviderBooking.totalUsd.toLocaleString()}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-[#171A17]">Direct Chat</p>
                      <div className="bg-[#F8F8F6] border border-[#E4E6E1] rounded-xl p-3 space-y-2 max-h-40 overflow-y-auto">
                        {liveThread.length === 0 ? (
                          <p className="text-xs text-[#5A605A]">Send a message to coordinate details.</p>
                        ) : (
                          liveThread.map((m) => (
                            <div
                              key={m.id}
                              className={`text-xs p-2.5 rounded-xl max-w-[85%] ${
                                m.senderRole === 'booker'
                                  ? 'bg-[#2D4A3E] text-white ml-auto'
                                  : 'bg-white border border-[#E4E6E1] text-[#171A17]'
                              }`}
                            >
                              <p>{m.text}</p>
                              <span className="text-[10px] opacity-70">{m.createdAtLabel}</span>
                            </div>
                          ))
                        )}
                      </div>
                      <form onSubmit={handleSendLiveThreadMessage} className="flex gap-2">
                        <input
                          type="text"
                          value={liveMsgInput}
                          onChange={(e) => setLiveMsgInput(e.target.value)}
                          placeholder={`Message ${selectedProvider.businessName}…`}
                          className="flex-1 min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs"
                        />
                        <button
                          type="submit"
                          className="px-4 rounded-xl bg-[#171A17] text-white text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Send
                        </button>
                      </form>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <textarea
                      rows={2}
                      value={bookingNotes}
                      onChange={(e) => setBookingNotes(e.target.value)}
                      placeholder="Optional note about your venue, ceremony vision, or questions…"
                      className="w-full px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs"
                    />
                    <button
                      type="button"
                      disabled={bookingBusy}
                      onClick={handleLiveBookProvider}
                      className="w-full min-h-[46px] py-2.5 px-4 rounded-xl bg-[#2D4A3E] hover:bg-[#233B31] text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {!isPro && <Lock className="w-4 h-4" />}
                      {!user
                        ? 'Sign In to Send Booking Request'
                        : !isPro
                        ? 'Unlock Direct Booking · $20/mo'
                        : bookingBusy
                        ? 'Sending Request…'
                        : `Request Booking for ${providerDate}`}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Curated Listing Modal */}
      {selectedListing && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171A17]/55 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-2xl border border-[#E4E6E1] shadow-xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4E6E1] flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#5A605A]">
                  {selectedListing.neighborhood} · {selectedListing.responseTime}
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#171A17]">
                  {selectedListing.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedListing(null)}
                aria-label="Close vendor details"
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#5A605A] hover:bg-[#F4F5F3]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {selectedListing.image && (
                <img
                  src={selectedListing.image}
                  alt={selectedListing.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-52 object-cover rounded-xl"
                />
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E6E1] space-y-1">
                  <p className="text-xs text-[#5A605A]">Estimated Investment ({guestCount} guests)</p>
                  <p className="font-mono-num text-xl font-semibold text-[#171A17]">
                    {formatLocalCurrency(
                      estimateTotalUsd(selectedListing.basePriceUsd, selectedListing.pricingUnit),
                      destination
                    )}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E6E1] space-y-1">
                  <p className="text-xs text-[#5A605A]">Guest Rating & Capacity</p>
                  <p className="text-sm font-semibold text-[#171A17] flex items-center gap-2">
                    <Star className="w-4 h-4 fill-[#9A7B4F] text-[#9A7B4F]" />
                    <span className="font-mono-num">{selectedListing.rating.toFixed(2)}</span>
                    <span className="text-[#5A605A] font-normal">({selectedListing.reviewCount} reviews)</span>
                    {selectedListing.maxCapacity && (
                      <>
                        <span aria-hidden="true">·</span>
                        <Users className="w-3.5 h-3.5 text-[#5A605A]" />
                        <span className="font-mono-num">{selectedListing.maxCapacity}</span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#171A17]">Included Highlights</p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#5A605A]">
                  {selectedListing.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2D4A3E] shrink-0" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3 pt-2 border-t border-[#E4E6E1]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#171A17]">
                    <Calendar className="w-4 h-4 text-[#2D4A3E]" />
                    Select Available Date
                  </span>
                  {!isPro && (
                    <span className="inline-flex items-center gap-1 text-xs text-[#9A7B4F] font-medium">
                      <Lock className="w-3.5 h-3.5" />
                      Pro required to book
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {selectedListing.availableDates.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDate(d)}
                      className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-mono-num font-medium transition-colors ${
                        selectedDate === d
                          ? 'bg-[#2D4A3E] text-white'
                          : 'bg-[#F4F5F3] text-[#171A17] hover:bg-[#EAECE7]'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>

                {existingCuratedBooking ? (
                  <div className="p-3.5 rounded-xl bg-[#EEF3F0] text-[#2D4A3E] text-xs font-medium flex items-center justify-between">
                    <span>Booking Request Confirmed for {existingCuratedBooking.date}</span>
                    <span className="font-mono-num">
                      {formatShortLocalCurrency(existingCuratedBooking.totalUsd, destination)}
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!isPro) {
                        onOpenPaywall(
                          'Direct venue & vendor booking is part of Atelier Vow Pro ($20/month after 7-day free trial).'
                        );
                        return;
                      }
                      if (selectedDate) {
                        onBookListing(selectedListing, selectedDate);
                      }
                    }}
                    className="w-full min-h-[46px] py-2.5 px-4 rounded-xl bg-[#2D4A3E] hover:bg-[#233B31] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
                  >
                    {!isPro && <Lock className="w-4 h-4" />}
                    {isPro ? `Request Booking for ${selectedDate}` : 'Unlock Direct Booking · $20/mo'}
                  </button>
                )}
              </div>

              <div className="space-y-3 pt-3 border-t border-[#E4E6E1]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#171A17]">Direct Vendor Thread</span>
                  {!isPro && (
                    <span className="text-[#5A605A]">
                      {Math.max(0, 2 - subscription.messagesSentFreeCount)} of 2 free messages remaining
                    </span>
                  )}
                </div>

                <div className="bg-[#F8F8F6] border border-[#E4E6E1] rounded-xl p-3.5 space-y-2.5 max-h-44 overflow-y-auto">
                  {listingMessages.length === 0 ? (
                    <p className="text-xs text-[#5A605A]">
                      Ask {selectedListing.name} about custom menus, rain plans, or local permits.
                    </p>
                  ) : (
                    listingMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${msg.sender === 'couple' ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-xl px-3 py-2 text-xs ${
                            msg.sender === 'couple'
                              ? 'bg-[#2D4A3E] text-white'
                              : 'bg-white border border-[#E4E6E1] text-[#171A17]'
                          }`}
                        >
                          {msg.text}
                        </div>
                        <span className="text-[10px] text-[#7A807A] mt-0.5">{msg.timestamp}</span>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleMessageSubmit} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={draftMessage}
                    onChange={(e) => setDraftMessage(e.target.value)}
                    placeholder={`Message ${selectedListing.name}…`}
                    className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4D7D0] text-xs text-[#171A17] focus:outline-none focus:ring-2 focus:ring-[#2D4A3E]"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 rounded-xl bg-[#171A17] hover:bg-[#2D4A3E] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
