import React, { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  CalendarCheck2,
  Coins,
  Home,
  LogIn,
  LogOut,
  MapPin,
  MessageSquareText,
  Store,
  Box,
  Users,
  Layers,
  Crown,
} from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import type {
  AccountRole,
  AppTab,
  BookingRecord,
  BudgetItem,
  ChatMessage,
  ChecklistItem,
  ChecklistTimeline,
  DestinationProfile,
  GuestEntry,
  LiveBooking,
  LiveProviderListing,
  MarketplaceKind,
  MarketplaceListing,
  ResourceCategory,
  SubscriptionState,
  UserProfile,
  VendorMessage,
} from './types/wedding';
import {
  GLOBAL_DESTINATIONS,
  INITIAL_GUESTS,
  MARKETPLACE_LISTINGS,
  buildDestinationBudget,
  buildDestinationChecklist,
  synthesizeCustomDestination,
} from './data/globalDestinations';
import {
  auth,
  fetchActiveProviders,
  fetchMyProviderListings,
  fetchUserBookings,
  fetchUserProfile,
  signOutUser,
} from './lib/firebase';
import { DashboardScreen } from './components/DashboardScreen';
import { ChecklistScreen } from './components/ChecklistScreen';
import { MarketplaceScreen } from './components/MarketplaceScreen';
import { BudgetScreen } from './components/BudgetScreen';
import { GuestsScreen } from './components/GuestsScreen';
import { Venue3DScene } from './components/Venue3DScene';
import { AssistantChatScreen } from './components/AssistantChatScreen';
import { ArchitectureBlueprint } from './components/ArchitectureBlueprint';
import { ProviderHubScreen } from './components/ProviderHubScreen';
import { PaywallModal } from './components/PaywallModal';
import { AuthOnboardingModal } from './components/AuthOnboardingModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

const STORAGE_KEY = 'atelier_vow_state_v1';

interface PersistedAppState {
  destination: DestinationProfile;
  guestCount: number;
  weddingDate: string;
  checklist: ChecklistItem[];
  budget: BudgetItem[];
  guests: GuestEntry[];
  vendorMessages: VendorMessage[];
  bookings: BookingRecord[];
  subscription: SubscriptionState;
}

function getInitialState(): PersistedAppState {
  const defaultDest = GLOBAL_DESTINATIONS[0];
  const defaultGuests = 85;
  const fallback: PersistedAppState = {
    destination: defaultDest,
    guestCount: defaultGuests,
    weddingDate: '2027-06-19',
    checklist: buildDestinationChecklist(defaultDest, defaultGuests),
    budget: buildDestinationBudget(defaultDest, defaultGuests),
    guests: INITIAL_GUESTS,
    vendorMessages: [],
    bookings: [],
    subscription: {
      tier: 'free',
      trialEndsAt: null,
      messagesSentFreeCount: 0,
      platformPreview: 'ios',
    },
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    return {
      ...fallback,
      ...parsed,
      subscription: { ...fallback.subscription, ...(parsed.subscription ?? {}) },
    };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [state, setState] = useState<PersistedAppState>(getInitialState);
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallReason, setPaywallReason] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);

  // Firebase Auth & Live Booker/Provider state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [liveProviders, setLiveProviders] = useState<LiveProviderListing[]>([]);
  const [myProviderListings, setMyProviderListings] = useState<LiveProviderListing[]>([]);
  const [liveBookings, setLiveBookings] = useState<LiveBooking[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const loadDirectoryAndAccount = useCallback(
    async (currentUser: User | null) => {
      try {
        const publicProviders = await fetchActiveProviders();
        setLiveProviders(publicProviders);
      } catch {
        // Handled cleanly if rules or offline
      }

      if (!currentUser) {
        setUserProfile(null);
        setMyProviderListings([]);
        setLiveBookings([]);
        return;
      }

      const profile = await fetchUserProfile(currentUser.uid);
      setUserProfile(profile);

      if (!profile || !profile.onboardingComplete) {
        setAuthModalOpen(true);
      } else {
        const role = profile.role;
        const [myProvs, userBookings] = await Promise.all([
          role === 'provider' ? fetchMyProviderListings(currentUser.uid) : Promise.resolve([]),
          fetchUserBookings(currentUser.uid, role),
        ]);
        setMyProviderListings(myProvs);
        setLiveBookings(userBookings);
      }
    },
    []
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      void loadDirectoryAndAccount(firebaseUser);
    });
    return unsubscribe;
  }, [loadDirectoryAndAccount]);

  const applyDestination = (nextDest: DestinationProfile, nextGuestCount = state.guestCount) => {
    setState((prev) => ({
      ...prev,
      destination: nextDest,
      checklist: buildDestinationChecklist(nextDest, nextGuestCount),
      budget: buildDestinationBudget(nextDest, nextGuestCount),
    }));
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Geolocation is unavailable in this browser. Search any city below.');
      return;
    }

    setGeoLoading(true);
    setGeoStatus('Requesting location coordinates…');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
          );
          if (!resp.ok) throw new Error('Reverse geocode error');
          const data = (await resp.json()) as {
            address?: {
              city?: string;
              town?: string;
              village?: string;
              state?: string;
              country?: string;
            };
          };
          const city =
            data.address?.city ||
            data.address?.town ||
            data.address?.village ||
            data.address?.state ||
            'Detected City';
          const country = data.address?.country || 'International';

          const matched = GLOBAL_DESTINATIONS.find(
            (d) =>
              d.city.toLowerCase().includes(city.toLowerCase()) ||
              (d.country.toLowerCase() === country.toLowerCase() &&
                Math.hypot(d.coordinates.lat - latitude, d.coordinates.lng - longitude) < 2.2)
          );

          if (matched) {
            applyDestination(matched);
            setGeoStatus(`Detected ${matched.city}, ${matched.country}. Tailored local data loaded.`);
          } else {
            const custom = synthesizeCustomDestination(city, country, latitude, longitude);
            applyDestination(custom);
            setGeoStatus(`Detected ${city}, ${country}. Localized currency & regional plan ready.`);
          }
        } catch {
          setGeoStatus('Coordinates captured. Type your preferred city below to localize.');
        } finally {
          setGeoLoading(false);
        }
      },
      (err) => {
        setGeoLoading(false);
        setGeoStatus(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission declined — choose any city or country manually below.'
            : 'Unable to determine GPS position — select a destination below.'
        );
      },
      { timeout: 8000 }
    );
  };

  const handleSelectPresetDestination = (destId: string) => {
    const found = GLOBAL_DESTINATIONS.find((d) => d.id === destId);
    if (found) {
      applyDestination(found);
      setGeoStatus(null);
    }
  };

  const handleSelectCustomDestination = (city: string, country: string) => {
    const matched = GLOBAL_DESTINATIONS.find(
      (d) =>
        d.city.toLowerCase().includes(city.toLowerCase()) ||
        d.country.toLowerCase() === city.toLowerCase()
    );
    if (matched) {
      applyDestination(matched);
      setGeoStatus(`Loaded curated profile for ${matched.city}, ${matched.country}.`);
    } else {
      const custom = synthesizeCustomDestination(city, country);
      applyDestination(custom);
      setGeoStatus(`Localized workspace created for ${custom.city}, ${custom.country}.`);
    }
  };

  const handleGuestCountChange = (nextCount: number) => {
    setState((prev) => ({
      ...prev,
      guestCount: nextCount,
    }));
  };

  const openPaywall = (reason?: string) => {
    setPaywallReason(reason ?? null);
    setPaywallOpen(true);
  };

  const handleSendVendorMessage = (listingId: string, text: string): boolean => {
    const isPro = state.subscription.tier === 'trial' || state.subscription.tier === 'pro';
    if (!isPro && state.subscription.messagesSentFreeCount >= 2) {
      openPaywall(
        'You have used your 2 free introductory vendor messages. Start your 7-day free trial ($20/month after) for unlimited messaging.'
      );
      return false;
    }

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const coupleMsg: VendorMessage = {
      id: `vm-${Date.now()}`,
      listingId,
      sender: 'couple',
      text,
      timestamp: now,
    };
    const autoReply: VendorMessage = {
      id: `vr-${Date.now() + 1}`,
      listingId,
      sender: 'vendor',
      text: `Thank you for reaching out! We have received your inquiry for ${state.guestCount} guests in ${state.destination.city} and will share a bespoke proposal shortly.`,
      timestamp: now,
    };

    setState((prev) => ({
      ...prev,
      vendorMessages: [...prev.vendorMessages, coupleMsg, autoReply],
      subscription: {
        ...prev.subscription,
        messagesSentFreeCount: prev.subscription.messagesSentFreeCount + 1,
      },
    }));
    return true;
  };

  const handleBookListing = (listing: MarketplaceListing, date: string) => {
    const totalUsd =
      listing.pricingUnit === 'per_guest'
        ? listing.basePriceUsd * state.guestCount
        : listing.basePriceUsd;

    const record: BookingRecord = {
      id: `bk-${Date.now()}`,
      listingId: listing.id,
      listingName: listing.name,
      date,
      guestCount: state.guestCount,
      totalUsd,
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      bookings: [...prev.bookings, record],
    }));
  };

  const handleOnboardingCompleted = async (
    role: AccountRole,
    _interests: MarketplaceKind[],
    city?: string,
    country?: string
  ) => {
    setAuthModalOpen(false);
    if (city) {
      handleSelectCustomDestination(city, country || 'International');
    }
    await loadDirectoryAndAccount(user);
    if (role === 'provider') {
      setActiveTab('providerHub');
    } else {
      setActiveTab('marketplace');
    }
  };

  const handleDownloadPlan = () => {
    const exportPayload = {
      exportedAt: new Date().toISOString(),
      destination: `${state.destination.city}, ${state.destination.country}`,
      weddingDate: state.weddingDate,
      guestCount: state.guestCount,
      currency: state.destination.currencyCode,
      checklist: state.checklist,
      budget: state.budget,
      guests: state.guests,
      bookings: state.bookings,
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `atelier-vow-${state.destination.city.toLowerCase().replace(/\s+/g, '-')}-plan.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const isPro = state.subscription.tier === 'trial' || state.subscription.tier === 'pro';
  const totalBudgetUsd = state.budget.reduce((s, b) => s + b.allocatedUsd, 0);

  return (
    <div className="min-h-screen bg-[#F8F8F6] text-[#171A17] pb-24 md:pb-12">
      {/* Desktop & Mobile Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E4E6E1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="font-display text-2xl font-semibold tracking-tight text-[#171A17] whitespace-nowrap shrink-0"
          >
            Atelier Vow
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5A605A]">
            {[
              { id: 'dashboard' as AppTab, label: 'Dashboard' },
              { id: 'checklist' as AppTab, label: 'Checklist' },
              { id: 'marketplace' as AppTab, label: 'Venues & Vendors' },
              { id: 'budget' as AppTab, label: 'Budget' },
              { id: 'assistant' as AppTab, label: 'AI Concierge' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                  activeTab === item.id
                    ? 'text-[#171A17] border-[#2D4A3E] font-semibold'
                    : 'border-transparent hover:text-[#171A17]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => openPaywall()}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                isPro
                  ? 'bg-[#EEF3F0] text-[#2D4A3E]'
                  : 'bg-[#2D4A3E] hover:bg-[#233B31] text-white'
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              {isPro ? 'Pro Trial Active' : 'Go Pro · $20/mo'}
            </button>
          </div>
        </div>
      </header>

      {/* Secondary Workspace Sub-Toolbar (Location + Account Role + Secondary Tools) */}
      <div className="border-b border-[#E4E6E1] bg-[#FAFAFA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A605A]">
            <MapPin className="w-3.5 h-3.5 text-[#2D4A3E]" />
            <span className="font-medium text-[#171A17]">{state.destination.city}</span>
            <span aria-hidden="true">·</span>
            <span>{state.destination.currencyCode}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{state.guestCount} guests</span>
            {authReady && userProfile && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="text-[#2D4A3E] font-medium hover:underline"
                >
                  {userProfile.role === 'provider'
                    ? `Provider (${userProfile.displayName})`
                    : `Booker · ${userProfile.interests.length} interests`}
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            {[
              { id: 'studio3d' as AppTab, label: '3D Venue Studio', icon: Box },
              { id: 'guests' as AppTab, label: 'Guests & RSVP', icon: Users },
              { id: 'providerHub' as AppTab, label: 'Get Booked', icon: Briefcase },
              { id: 'architecture' as AppTab, label: 'Mobile Stack', icon: Layers },
            ].map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setActiveTab(tool.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    activeTab === tool.id
                      ? 'bg-[#2D4A3E] text-white'
                      : 'bg-white border border-[#E4E6E1] text-[#171A17] hover:bg-[#F4F5F3]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tool.label}
                </button>
              );
            })}

            {user ? (
              <button
                type="button"
                onClick={async () => {
                  await signOutUser();
                  setUserProfile(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-[#E4E6E1] text-[#5A605A] hover:text-[#171A17] whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#171A17] text-white hover:bg-[#2D4A3E] whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                Login Booker / Pro
              </button>
            )}

            <PWAInstallButton onDownloadPlan={handleDownloadPlan} />
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'dashboard' && (
          <DashboardScreen
            destination={state.destination}
            guestCount={state.guestCount}
            weddingDate={state.weddingDate}
            checklist={state.checklist}
            budget={state.budget}
            guests={state.guests}
            geoLoading={geoLoading}
            geoStatus={geoStatus}
            onDetectLocation={handleDetectLocation}
            onSelectPresetDestination={handleSelectPresetDestination}
            onSelectCustomDestination={handleSelectCustomDestination}
            onChangeGuestCount={handleGuestCountChange}
            onChangeWeddingDate={(date) =>
              setState((prev) => ({ ...prev, weddingDate: date }))
            }
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'checklist' && (
          <ChecklistScreen
            destination={state.destination}
            items={state.checklist}
            subscription={state.subscription}
            onToggleItem={(id) =>
              setState((prev) => ({
                ...prev,
                checklist: prev.checklist.map((c) =>
                  c.id === id ? { ...c, completed: !c.completed } : c
                ),
              }))
            }
            onAddItem={(title: string, timeline: ChecklistTimeline, category: ResourceCategory) =>
              setState((prev) => ({
                ...prev,
                checklist: [
                  ...prev.checklist,
                  {
                    id: `chk-custom-${Date.now()}`,
                    title,
                    timeline,
                    category,
                    completed: false,
                    estimatedDaysOut: 90,
                  },
                ],
              }))
            }
            onDeleteItem={(id) =>
              setState((prev) => ({
                ...prev,
                checklist: prev.checklist.filter((c) => c.id !== id),
              }))
            }
            onOpenPaywall={openPaywall}
          />
        )}

        {activeTab === 'marketplace' && (
          <MarketplaceScreen
            user={user}
            userProfile={userProfile}
            destination={state.destination}
            listings={MARKETPLACE_LISTINGS}
            liveProviders={liveProviders}
            liveBookings={liveBookings}
            guestCount={state.guestCount}
            subscription={state.subscription}
            messages={state.vendorMessages}
            bookings={state.bookings}
            onSendVendorMessage={handleSendVendorMessage}
            onBookListing={handleBookListing}
            onRefreshLiveData={() => loadDirectoryAndAccount(user)}
            onOpenPaywall={openPaywall}
            onOpenAuthModal={() => setAuthModalOpen(true)}
          />
        )}

        {activeTab === 'budget' && (
          <BudgetScreen
            destination={state.destination}
            guestCount={state.guestCount}
            items={state.budget}
            onAddBudgetItem={(label, category, allocatedUsd, spentUsd) =>
              setState((prev) => ({
                ...prev,
                budget: [
                  ...prev.budget,
                  {
                    id: `b-custom-${Date.now()}`,
                    label,
                    category,
                    allocatedUsd,
                    spentUsd,
                    status: spentUsd >= allocatedUsd ? 'Paid' : spentUsd > 0 ? 'Deposit Paid' : 'Planned',
                  },
                ],
              }))
            }
            onUpdateStatus={(id, status) =>
              setState((prev) => ({
                ...prev,
                budget: prev.budget.map((b) => (b.id === id ? { ...b, status } : b)),
              }))
            }
            onDeleteItem={(id) =>
              setState((prev) => ({
                ...prev,
                budget: prev.budget.filter((b) => b.id !== id),
              }))
            }
          />
        )}

        {activeTab === 'guests' && (
          <GuestsScreen
            guests={state.guests}
            onAddGuest={(guest) =>
              setState((prev) => ({
                ...prev,
                guests: [...prev.guests, { ...guest, id: `g-${Date.now()}` }],
              }))
            }
            onUpdateGuest={(id, patch) =>
              setState((prev) => ({
                ...prev,
                guests: prev.guests.map((g) => (g.id === id ? { ...g, ...patch } : g)),
              }))
            }
            onDeleteGuest={(id) =>
              setState((prev) => ({
                ...prev,
                guests: prev.guests.filter((g) => g.id !== id),
              }))
            }
            onOpen3DStudio={() => setActiveTab('studio3d')}
          />
        )}

        {activeTab === 'studio3d' && (
          <Venue3DScene
            destination={state.destination}
            guests={state.guests}
            onAssignGuestTable={(guestId, tableNumber) =>
              setState((prev) => ({
                ...prev,
                guests: prev.guests.map((g) =>
                  g.id === guestId ? { ...g, tableNumber } : g
                ),
              }))
            }
          />
        )}

        {activeTab === 'assistant' && (
          <AssistantChatScreen
            destination={state.destination}
            guestCount={state.guestCount}
            totalBudgetUsd={totalBudgetUsd}
            messages={chatMessages}
            onUpdateMessages={setChatMessages}
          />
        )}

        {activeTab === 'providerHub' && (
          <ProviderHubScreen
            user={user}
            myListings={myProviderListings}
            incomingBookings={liveBookings}
            onRefresh={() => loadDirectoryAndAccount(user)}
            onOpenAuthModal={() => setAuthModalOpen(true)}
          />
        )}

        {activeTab === 'architecture' && <ArchitectureBlueprint />}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E4E6E1] pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16">
          {[
            { id: 'dashboard' as AppTab, label: 'Dashboard', icon: Home },
            { id: 'checklist' as AppTab, label: 'Checklist', icon: CalendarCheck2 },
            { id: 'marketplace' as AppTab, label: 'Venues', icon: Store },
            { id: 'budget' as AppTab, label: 'Budget', icon: Coins },
            { id: 'assistant' as AppTab, label: 'AI Plan', icon: MessageSquareText },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center transition-colors ${
                  active ? 'text-[#2D4A3E] font-semibold' : 'text-[#5A605A]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] tracking-tight mt-1 whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Booker / Provider Login & Onboarding Modal */}
      <AuthOnboardingModal
        isOpen={authModalOpen}
        user={user}
        existingProfile={userProfile}
        activeDestination={state.destination}
        guestCount={state.guestCount}
        weddingDate={state.weddingDate}
        onClose={() => setAuthModalOpen(false)}
        onCompleted={handleOnboardingCompleted}
      />

      {/* $20/Month Subscription Paywall Modal */}
      <PaywallModal
        isOpen={paywallOpen}
        triggerReason={paywallReason}
        subscription={state.subscription}
        onClose={() => setPaywallOpen(false)}
        onActivateTrial={() => {
          const trialEnd = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
          setState((prev) => ({
            ...prev,
            subscription: {
              ...prev.subscription,
              tier: 'trial',
              trialEndsAt: trialEnd,
            },
          }));
          setPaywallOpen(false);
        }}
        onSwitchPlatformPreview={(platformPreview) =>
          setState((prev) => ({
            ...prev,
            subscription: { ...prev.subscription, platformPreview },
          }))
        }
        onRestoreFree={() => {
          setState((prev) => ({
            ...prev,
            subscription: {
              ...prev.subscription,
              tier: 'free',
              trialEndsAt: null,
            },
          }));
        }}
      />

      <OfflineIndicator />
    </div>
  );
}
