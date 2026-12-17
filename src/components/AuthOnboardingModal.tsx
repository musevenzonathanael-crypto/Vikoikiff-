import React, { useState } from 'react';
import {
  Briefcase,
  Check,
  Heart,
  LocateFixed,
  LogIn,
  MapPin,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AccountRole,
  DestinationProfile,
  MarketplaceKind,
  UserProfile,
} from '../types/wedding';
import { saveProviderListing, saveUserProfile, signInWithGooglePopup } from '../lib/firebase';

interface AuthOnboardingModalProps {
  isOpen: boolean;
  user: User | null;
  existingProfile: UserProfile | null;
  activeDestination: DestinationProfile;
  guestCount: number;
  weddingDate: string;
  onClose: () => void;
  onCompleted: (role: AccountRole, interests: MarketplaceKind[], city?: string, country?: string) => void;
}

const INTEREST_OPTIONS: Array<{ id: MarketplaceKind; label: string; sub: string }> = [
  { id: 'venue', label: 'Venues & Estates', sub: 'Ceremony terraces, villas & reception halls' },
  { id: 'catering', label: 'Catering & Culinary', sub: 'Chefs, tasting menus & beverage bars' },
  { id: 'floral', label: 'Florals & Decor', sub: 'Arches, centerpieces & botanical design' },
  { id: 'photography', label: 'Photo & Film', sub: 'Documentary, 35mm film & videography' },
  { id: 'music', label: 'Music & Entertainment', sub: 'String quartets, bands & reception DJs' },
  { id: 'officiant', label: 'Legal & Officiants', sub: 'Civil paperwork, translators & celebrants' },
];

const PROFESSION_PRESETS: Array<{ label: string; kind: MarketplaceKind }> = [
  { label: 'Wedding Venue Host', kind: 'venue' },
  { label: 'Private Chef / Caterer', kind: 'catering' },
  { label: 'Floral & Event Designer', kind: 'floral' },
  { label: 'Wedding Photographer / Videographer', kind: 'photography' },
  { label: 'Live Musician / Reception DJ', kind: 'music' },
  { label: 'Marriage Officiant & Legal Translator', kind: 'officiant' },
];

export const AuthOnboardingModal: React.FC<AuthOnboardingModalProps> = ({
  isOpen,
  user,
  existingProfile,
  activeDestination,
  guestCount,
  weddingDate,
  onClose,
  onCompleted,
}) => {
  const [role, setRole] = useState<AccountRole>(existingProfile?.role ?? 'booker');
  const [displayName, setDisplayName] = useState(
    existingProfile?.displayName || user?.displayName || ''
  );

  // Booker state ("What are you interested in?")
  const [interests, setInterests] = useState<MarketplaceKind[]>(
    existingProfile?.interests?.length ? existingProfile.interests : ['venue', 'catering', 'photography']
  );
  const [bookerCity, setBookerCity] = useState(
    existingProfile?.preferredCity || activeDestination.city
  );
  const [bookerCountry, setBookerCountry] = useState(
    existingProfile?.preferredCountry || activeDestination.country
  );

  // Provider state ("Asking profession & location")
  const [businessName, setBusinessName] = useState('');
  const [profession, setProfession] = useState('Wedding Photographer');
  const [providerKind, setProviderKind] = useState<MarketplaceKind>('photography');
  const [providerCity, setProviderCity] = useState(activeDestination.city);
  const [providerCountry, setProviderCountry] = useState(activeDestination.country);
  const [providerNeighborhood, setProviderNeighborhood] = useState('');
  const [coords, setCoords] = useState<{ lat?: number; lng?: number }>({});
  const [basePriceUsd, setBasePriceUsd] = useState('2800');
  const [pricingUnit, setPricingUnit] = useState<'event' | 'per_guest' | 'package'>('package');
  const [description, setDescription] = useState('');

  const [geoLoading, setGeoLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleInterest = (id: MarketplaceKind) => {
    setInterests((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setAuthLoading(true);
    try {
      const cred = await signInWithGooglePopup();
      if (!displayName && cred.user.displayName) {
        setDisplayName(cred.user.displayName);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete sign-in.');
    } finally {
      setAuthLoading(false);
    }
  };

  const detectLocationForForm = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Browser geolocation is unavailable. Enter your city and country manually.');
      return;
    }
    setGeoLoading(true);
    setErrorMsg(null);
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
              address?: {
                city?: string;
                town?: string;
                village?: string;
                suburb?: string;
                country?: string;
              };
            };
            const city =
              data.address?.city || data.address?.town || data.address?.village || '';
            const country = data.address?.country || '';
            const hood = data.address?.suburb || '';
            if (role === 'provider') {
              if (city) setProviderCity(city);
              if (country) setProviderCountry(country);
              if (hood) setProviderNeighborhood(hood);
            } else {
              if (city) setBookerCity(city);
              if (country) setBookerCountry(country);
            }
          }
        } catch {
          // Coordinates still saved even if reverse lookup fails
        } finally {
          setGeoLoading(false);
        }
      },
      () => {
        setGeoLoading(false);
        setErrorMsg('Could not access GPS location. Please type your city and country.');
      },
      { timeout: 8000 }
    );
  };

  const handleSaveOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMsg(null);

    if (role === 'booker' && interests.length === 0) {
      setErrorMsg('Select at least one service you are interested in booking.');
      return;
    }

    if (role === 'provider') {
      if (!businessName.trim() || !profession.trim() || !providerCity.trim() || !providerCountry.trim()) {
        setErrorMsg('Please enter your business name, profession, city, and country.');
        return;
      }
      if (!description.trim() || description.trim().length < 5) {
        setErrorMsg('Please add a brief description of your services (at least 5 characters).');
        return;
      }
    }

    setSaving(true);
    try {
      await saveUserProfile(user.uid, user.email || '', {
        role,
        displayName: displayName.trim() || user.displayName || 'Atelier Member',
        interests: role === 'booker' ? interests : [providerKind],
        preferredCity: role === 'booker' ? bookerCity : providerCity,
        preferredCountry: role === 'booker' ? bookerCountry : providerCountry,
        guestCount,
        weddingDate,
        onboardingComplete: true,
      });

      if (role === 'provider') {
        await saveProviderListing(user.uid, {
          businessName: businessName.trim(),
          profession: profession.trim(),
          kind: providerKind,
          city: providerCity.trim(),
          country: providerCountry.trim(),
          neighborhood: providerNeighborhood.trim() || undefined,
          lat: coords.lat,
          lng: coords.lng,
          basePriceUsd: Math.max(50, Number(basePriceUsd) || 1500),
          pricingUnit,
          description: description.trim(),
          availableDates: ['2027-05-15', '2027-06-19', '2027-09-18'],
          isActive: true,
        });
      }

      onCompleted(
        role,
        role === 'booker' ? interests : [providerKind],
        role === 'booker' ? bookerCity : providerCity,
        role === 'booker' ? bookerCountry : providerCountry
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171A17]/55 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-2xl border border-[#E4E6E1] shadow-xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E4E6E1] flex items-center justify-between">
          <div>
            <p className="text-xs text-[#5A605A]">Atelier Vow Account</p>
            <h2 id="auth-modal-title" className="font-display text-2xl font-semibold text-[#171A17]">
              {user ? 'Set Up Your Role & Preferences' : 'Sign In as Booker or Provider'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account setup"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#5A605A] hover:bg-[#F4F5F3]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Role Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole('booker')}
              className={`p-4 rounded-2xl border text-left transition-colors space-y-1.5 ${
                role === 'booker'
                  ? 'border-[#2D4A3E] bg-[#F8FAF8]'
                  : 'border-[#E4E6E1] bg-white hover:border-[#B8BDB4]'
              }`}
            >
              <div className="flex items-center justify-between">
                <Heart className={`w-4 h-4 ${role === 'booker' ? 'text-[#2D4A3E]' : 'text-[#5A605A]'}`} />
                {role === 'booker' && <Check className="w-4 h-4 text-[#2D4A3E]" />}
              </div>
              <p className="text-sm font-semibold text-[#171A17]">Login as Booker</p>
              <p className="text-xs text-[#5A605A]">
                Planning a wedding and looking to discover & book local pros.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setRole('provider')}
              className={`p-4 rounded-2xl border text-left transition-colors space-y-1.5 ${
                role === 'provider'
                  ? 'border-[#2D4A3E] bg-[#F8FAF8]'
                  : 'border-[#E4E6E1] bg-white hover:border-[#B8BDB4]'
              }`}
            >
              <div className="flex items-center justify-between">
                <Briefcase className={`w-4 h-4 ${role === 'provider' ? 'text-[#2D4A3E]' : 'text-[#5A605A]'}`} />
                {role === 'provider' && <Check className="w-4 h-4 text-[#2D4A3E]" />}
              </div>
              <p className="text-sm font-semibold text-[#171A17]">Get Booked (Provider)</p>
              <p className="text-xs text-[#5A605A]">
                List your profession & location so couples can book you.
              </p>
            </button>
          </div>

          {!user ? (
            <div className="bg-[#F8F8F6] border border-[#E4E6E1] rounded-2xl p-6 text-center space-y-4">
              <p className="text-sm text-[#171A17] font-medium">
                {role === 'booker'
                  ? 'Sign in with Google to tell us what wedding services you are interested in.'
                  : 'Sign in with Google to list your profession and location in our global directory.'}
              </p>
              <button
                type="button"
                disabled={authLoading}
                onClick={handleGoogleSignIn}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-[#2D4A3E] hover:bg-[#233B31] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                {authLoading ? 'Signing in…' : 'Continue with Google'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSaveOnboarding} className="space-y-5">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#171A17]">Your Name</span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name or couple name"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4D7D0] text-sm text-[#171A17]"
                />
              </label>

              {role === 'booker' ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#171A17]">
                      What are you interested in booking?
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {INTEREST_OPTIONS.map((opt) => {
                        const selected = interests.includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => toggleInterest(opt.id)}
                            className={`p-3 rounded-xl border text-left transition-colors flex items-start justify-between gap-2 ${
                              selected
                                ? 'border-[#2D4A3E] bg-[#EEF3F0]'
                                : 'border-[#E4E6E1] bg-white hover:bg-[#FAFAFA]'
                            }`}
                          >
                            <div>
                              <p className="text-xs font-semibold text-[#171A17]">{opt.label}</p>
                              <p className="text-[11px] text-[#5A605A] mt-0.5">{opt.sub}</p>
                            </div>
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center shrink-0 mt-0.5 ${
                                selected ? 'bg-[#2D4A3E] text-white' : 'border border-[#B8BDB4]'
                              }`}
                            >
                              {selected && <Check className="w-3 h-3" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#171A17]">
                        Target Wedding Location
                      </span>
                      <button
                        type="button"
                        onClick={detectLocationForForm}
                        disabled={geoLoading}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#2D4A3E] hover:underline"
                      >
                        <LocateFixed className="w-3.5 h-3.5" />
                        {geoLoading ? 'Detecting…' : 'Detect GPS'}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={bookerCity}
                        onChange={(e) => setBookerCity(e.target.value)}
                        placeholder="City"
                        className="min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs"
                      />
                      <input
                        type="text"
                        value={bookerCountry}
                        onChange={(e) => setBookerCountry(e.target.value)}
                        placeholder="Country"
                        className="min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-[#171A17]">
                      What is your profession?
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {PROFESSION_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setProfession(preset.label);
                            setProviderKind(preset.kind);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                            profession === preset.label
                              ? 'bg-[#2D4A3E] text-white'
                              : 'bg-[#F4F5F3] text-[#171A17] hover:bg-[#EAECE7]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <input
                        type="text"
                        value={profession}
                        onChange={(e) => setProfession(e.target.value)}
                        placeholder="Exact profession title"
                        className="min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs"
                      />
                      <input
                        type="text"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="Studio or Venue Name"
                        className="min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs"
                      />
                    </div>
                  </div>

                  {/* Provider Location */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#171A17]">
                        <MapPin className="w-3.5 h-3.5 text-[#2D4A3E]" />
                        Where are you located? (Shown to Bookers)
                      </span>
                      <button
                        type="button"
                        onClick={detectLocationForForm}
                        disabled={geoLoading}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#2D4A3E] hover:underline"
                      >
                        <LocateFixed className="w-3.5 h-3.5" />
                        {geoLoading ? 'Detecting…' : 'Auto-Detect Location'}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={providerCity}
                        onChange={(e) => setProviderCity(e.target.value)}
                        placeholder="City"
                        className="min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs"
                      />
                      <input
                        type="text"
                        value={providerCountry}
                        onChange={(e) => setProviderCountry(e.target.value)}
                        placeholder="Country"
                        className="min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs"
                      />
                      <input
                        type="text"
                        value={providerNeighborhood}
                        onChange={(e) => setProviderNeighborhood(e.target.value)}
                        placeholder="District / Area"
                        className="min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="space-y-1">
                      <span className="text-xs font-semibold text-[#171A17]">Starting Rate (USD)</span>
                      <input
                        type="number"
                        min={50}
                        value={basePriceUsd}
                        onChange={(e) => setBasePriceUsd(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs font-mono-num"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-xs font-semibold text-[#171A17]">Pricing Basis</span>
                      <select
                        value={pricingUnit}
                        onChange={(e) =>
                          setPricingUnit(e.target.value as 'event' | 'per_guest' | 'package')
                        }
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs bg-white"
                      >
                        <option value="package">Full Package</option>
                        <option value="event">Per Event / Day</option>
                        <option value="per_guest">Per Guest</option>
                      </select>
                    </label>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#171A17]">About Your Work</span>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe your style, languages spoken, and what couples receive when booking you…"
                      className="w-full px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs"
                    />
                  </label>
                </div>
              )}

              {errorMsg && (
                <p className="text-xs text-[#8A2C2C] bg-[#FDF2F2] border border-[#F5CACA] rounded-xl p-3">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full min-h-[48px] py-3 px-5 rounded-xl bg-[#2D4A3E] hover:bg-[#233B31] text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {saving
                  ? 'Saving to Profile…'
                  : role === 'booker'
                  ? 'Save Booker Interests & Tailor App'
                  : 'Publish Profession & Location to Directory'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
