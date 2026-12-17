import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  LocateFixed,
  MapPin,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  LiveBooking,
  LiveBookingMessage,
  LiveProviderListing,
  MarketplaceKind,
} from '../types/wedding';
import {
  deleteProviderListing,
  fetchBookingMessages,
  saveProviderListing,
  sendBookingMessage,
  updateLiveBookingStatus,
} from '../lib/firebase';

interface ProviderHubScreenProps {
  user: User | null;
  myListings: LiveProviderListing[];
  incomingBookings: LiveBooking[];
  onRefresh: () => Promise<void>;
  onOpenAuthModal: () => void;
}

export const ProviderHubScreen: React.FC<ProviderHubScreenProps> = ({
  user,
  myListings,
  incomingBookings,
  onRefresh,
  onOpenAuthModal,
}) => {
  const [businessName, setBusinessName] = useState('');
  const [profession, setProfession] = useState('Wedding Photographer');
  const [kind, setKind] = useState<MarketplaceKind>('photography');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [coords, setCoords] = useState<{ lat?: number; lng?: number }>({});
  const [basePriceUsd, setBasePriceUsd] = useState('2400');
  const [pricingUnit, setPricingUnit] = useState<'event' | 'per_guest' | 'package'>('package');
  const [description, setDescription] = useState('');
  const [datesCsv, setDatesCsv] = useState('2027-05-22, 2027-06-19, 2027-09-18');
  const [saving, setSaving] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [activeBookingId, setActiveBookingId] = useState<string | null>(null);
  const [threadMessages, setThreadMessages] = useState<LiveBookingMessage[]>([]);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    if (!activeBookingId) return;
    let active = true;
    fetchBookingMessages(activeBookingId).then((msgs) => {
      if (active) setThreadMessages(msgs);
    });
    return () => {
      active = false;
    };
  }, [activeBookingId]);

  if (!user) {
    return (
      <div className="bg-white border border-[#E4E6E1] rounded-2xl p-10 text-center space-y-4 max-w-xl mx-auto">
        <Briefcase className="w-8 h-8 text-[#2D4A3E] mx-auto" />
        <h2 className="font-display text-3xl font-semibold text-[#171A17]">
          Get Booked by Couples Worldwide
        </h2>
        <p className="text-sm text-[#5A605A]">
          Sign in as a Provider to register your profession, showcase your exact location, and accept direct booking requests.
        </p>
        <button
          type="button"
          onClick={onOpenAuthModal}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#2D4A3E] text-white text-sm font-semibold"
        >
          Sign In as Provider
        </button>
      </div>
    );
  }

  const handleDetectLocation = () => {
    if (!navigator.geolocation) return;
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setCoords({ lat: latitude, lng: longitude });
        try {
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
          );
          if (resp.ok) {
            const data = (await resp.json()) as {
              address?: { city?: string; town?: string; suburb?: string; country?: string };
            };
            if (data.address?.city || data.address?.town) {
              setCity(data.address.city || data.address.town || '');
            }
            if (data.address?.country) setCountry(data.address.country);
            if (data.address?.suburb) setNeighborhood(data.address.suburb);
          }
        } finally {
          setGeoLoading(false);
        }
      },
      () => setGeoLoading(false),
      { timeout: 8000 }
    );
  };

  const handlePublishListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim() || !profession.trim() || !city.trim() || !country.trim() || description.trim().length < 5) {
      setFeedback('Complete your business name, profession, city, country, and description.');
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const parsedDates = datesCsv
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 12);

      await saveProviderListing(user.uid, {
        businessName: businessName.trim(),
        profession: profession.trim(),
        kind,
        city: city.trim(),
        country: country.trim(),
        neighborhood: neighborhood.trim() || undefined,
        lat: coords.lat,
        lng: coords.lng,
        basePriceUsd: Math.max(50, Number(basePriceUsd) || 1500),
        pricingUnit,
        description: description.trim(),
        availableDates: parsedDates.length > 0 ? parsedDates : ['2027-06-19'],
        isActive: true,
      });

      setBusinessName('');
      setDescription('');
      setFeedback('Your profession and location are now live in the Booker directory.');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (
    bookingId: string,
    status: 'Confirmed' | 'Declined'
  ) => {
    await updateLiveBookingStatus(bookingId, status);
    await onRefresh();
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBookingId || !replyText.trim()) return;
    await sendBookingMessage(activeBookingId, user.uid, 'provider', replyText.trim());
    setReplyText('');
    const updated = await fetchBookingMessages(activeBookingId);
    setThreadMessages(updated);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white border border-[#E4E6E1] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#5A605A]">Provider Portal · Get Booked</p>
          <h2 className="font-display text-3xl font-semibold text-[#171A17] mt-1">
            Your Profession, Location & Incoming Bookings
          </h2>
        </div>
        <div className="text-xs text-[#5A605A] font-mono-num">
          {myListings.length} active {myListings.length === 1 ? 'listing' : 'listings'} ·{' '}
          {incomingBookings.length} booking requests
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Publish / Add Profession & Location */}
        <form
          onSubmit={handlePublishListing}
          className="lg:col-span-5 bg-white border border-[#E4E6E1] rounded-2xl p-6 space-y-4 h-fit"
        >
          <h3 className="font-display text-2xl font-semibold text-[#171A17]">
            Add Service Profile
          </h3>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[#171A17]">Profession</span>
            <input
              type="text"
              value={profession}
              onChange={(e) => setProfession(e.target.value)}
              placeholder="e.g. Floral Architect, Wedding Photographer"
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs"
            />
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#171A17]">Category</span>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as MarketplaceKind)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs bg-white"
              >
                <option value="venue">Venue Host</option>
                <option value="catering">Catering</option>
                <option value="floral">Florals & Decor</option>
                <option value="photography">Photography / Film</option>
                <option value="music">Music & DJ</option>
                <option value="officiant">Legal & Officiant</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#171A17]">Business Name</span>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Studio / Venue Name"
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs"
              />
            </label>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#171A17]">Service Location</span>
              <button
                type="button"
                onClick={handleDetectLocation}
                disabled={geoLoading}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2D4A3E] hover:underline"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                {geoLoading ? 'Detecting…' : 'Use GPS Location'}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                className="min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs"
              />
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Country"
                className="min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs"
              />
              <input
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder="Area"
                className="min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#171A17]">Rate (USD)</span>
              <input
                type="number"
                min={50}
                value={basePriceUsd}
                onChange={(e) => setBasePriceUsd(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs font-mono-num"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#171A17]">Unit</span>
              <select
                value={pricingUnit}
                onChange={(e) =>
                  setPricingUnit(e.target.value as 'event' | 'per_guest' | 'package')
                }
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs bg-white"
              >
                <option value="package">Package</option>
                <option value="event">Per Event</option>
                <option value="per_guest">Per Guest</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[#171A17]">Open Dates (comma separated)</span>
            <input
              type="text"
              value={datesCsv}
              onChange={(e) => setDatesCsv(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs font-mono-num"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[#171A17]">Description</span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Share your experience, travel availability, and packages…"
              className="w-full px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs"
            />
          </label>

          {feedback && (
            <p className="text-xs text-[#2D4A3E] bg-[#EEF3F0] rounded-xl p-3">{feedback}</p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#2D4A3E] hover:bg-[#233B31] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Publishing…' : 'Publish to Global Directory'}
          </button>
        </form>

        {/* Published Listings + Incoming Bookings */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E4E6E1] rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-2xl font-semibold text-[#171A17]">
              Your Published Profiles
            </h3>
            {myListings.length === 0 ? (
              <p className="text-sm text-[#5A605A]">
                No published profiles yet. Add your profession and location on the left so Bookers can find you.
              </p>
            ) : (
              <div className="divide-y divide-[#F0F1EE]">
                {myListings.map((item) => (
                  <div key={item.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[#171A17]">{item.businessName}</p>
                      <p className="text-xs text-[#2D4A3E] font-medium">{item.profession}</p>
                      <p className="text-xs text-[#5A605A] inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {item.neighborhood ? `${item.neighborhood}, ` : ''}
                        {item.city}, {item.country}
                        {typeof item.lat === 'number' && typeof item.lng === 'number'
                          ? ` (${item.lat.toFixed(2)}, ${item.lng.toFixed(2)})`
                          : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteProviderListing(item.id);
                        await onRefresh();
                      }}
                      aria-label={`Remove ${item.businessName}`}
                      className="p-2 rounded-lg text-[#8A908A] hover:text-[#B43C3C] hover:bg-[#FDF2F2]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E4E6E1] rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-2xl font-semibold text-[#171A17]">
              Incoming Booking Requests
            </h3>

            {incomingBookings.length === 0 ? (
              <p className="text-sm text-[#5A605A]">
                Booking requests from Bookers will appear here in real time.
              </p>
            ) : (
              <div className="space-y-3">
                {incomingBookings.map((bk) => (
                  <div
                    key={bk.id}
                    className="p-4 rounded-xl border border-[#E4E6E1] bg-[#FAFAFA] space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#171A17]">
                          {bk.bookerName} · {bk.providerName}
                        </p>
                        <p className="text-xs text-[#5A605A] font-mono-num">
                          Date: {bk.eventDate} · {bk.guestCount} guests · ${bk.totalUsd.toLocaleString()}
                        </p>
                        {bk.notes && <p className="text-xs text-[#5A605A] mt-1">{bk.notes}</p>}
                      </div>
                      <span className="text-xs font-semibold text-[#2D4A3E]">{bk.status}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {bk.status === 'Requested' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(bk.id, 'Confirmed')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2D4A3E] text-white text-xs font-semibold"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Confirm Booking
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(bk.id, 'Declined')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D4D7D0] text-[#5A605A] text-xs font-semibold"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Decline
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setActiveBookingId(activeBookingId === bk.id ? null : bk.id)
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#E4E6E1] text-xs font-medium text-[#171A17]"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        {activeBookingId === bk.id ? 'Hide Messages' : 'Message Booker'}
                      </button>
                    </div>

                    {activeBookingId === bk.id && (
                      <div className="pt-3 border-t border-[#E4E6E1] space-y-2.5">
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                          {threadMessages.length === 0 ? (
                            <p className="text-xs text-[#5A605A]">No messages yet.</p>
                          ) : (
                            threadMessages.map((msg) => (
                              <div
                                key={msg.id}
                                className={`text-xs p-2.5 rounded-xl max-w-[85%] ${
                                  msg.senderRole === 'provider'
                                    ? 'bg-[#2D4A3E] text-white ml-auto'
                                    : 'bg-white border border-[#E4E6E1] text-[#171A17]'
                                }`}
                              >
                                <p>{msg.text}</p>
                                <span className="text-[10px] opacity-70">{msg.createdAtLabel}</span>
                              </div>
                            ))
                          )}
                        </div>
                        <form onSubmit={handleSendReply} className="flex gap-2">
                          <input
                            type="text"
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Reply to Booker…"
                            className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl border border-[#D4D7D0] text-xs bg-white"
                          />
                          <button
                            type="submit"
                            className="px-3.5 rounded-xl bg-[#171A17] text-white text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Send
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
