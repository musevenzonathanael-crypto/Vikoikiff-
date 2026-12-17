export type AppTab =
  | 'dashboard'
  | 'checklist'
  | 'marketplace'
  | 'budget'
  | 'guests'
  | 'studio3d'
  | 'assistant'
  | 'providerHub'
  | 'architecture';

export type AccountRole = 'booker' | 'provider';

export interface UserProfile {
  uid: string;
  role: AccountRole;
  displayName: string;
  interests: MarketplaceKind[];
  preferredCity?: string;
  preferredCountry?: string;
  guestCount?: number;
  weddingDate?: string;
  onboardingComplete: boolean;
}

export interface LiveProviderListing {
  id: string;
  ownerId: string;
  businessName: string;
  profession: string;
  kind: MarketplaceKind;
  city: string;
  country: string;
  neighborhood?: string;
  lat?: number;
  lng?: number;
  basePriceUsd: number;
  pricingUnit: 'event' | 'per_guest' | 'package';
  description: string;
  availableDates: string[];
  isActive: boolean;
}

export interface LiveBooking {
  id: string;
  bookerId: string;
  bookerName: string;
  providerId: string;
  providerOwnerId: string;
  providerName: string;
  providerProfession: string;
  providerLocation: string;
  eventDate: string;
  guestCount: number;
  totalUsd: number;
  notes?: string;
  status: 'Requested' | 'Confirmed' | 'Declined' | 'Cancelled';
}

export interface LiveBookingMessage {
  id: string;
  senderId: string;
  senderRole: AccountRole;
  text: string;
  createdAtLabel: string;
}

export interface SubscriptionState {
  tier: 'free' | 'trial' | 'pro';
  trialEndsAt: string | null;
  messagesSentFreeCount: number;
  platformPreview: 'ios' | 'android';
}

export interface CulturalTradition {
  title: string;
  timing: string;
  description: string;
}

export interface LegalRequirement {
  title: string;
  leadTime: string;
  details: string;
}

export interface DestinationProfile {
  id: string;
  city: string;
  country: string;
  region: string;
  coordinates: { lat: number; lng: number };
  currencyCode: string;
  currencySymbol: string;
  usdToLocalRate: number;
  peakSeasons: string[];
  avgCostPerGuestUsd: number;
  ceremonyStyle: string;
  summary: string;
  heroImage: string;
  legalResidencyDays: number;
  legalRequirements: LegalRequirement[];
  culturalTraditions: CulturalTradition[];
}

export type MarketplaceKind = 'venue' | 'catering' | 'floral' | 'photography' | 'music' | 'officiant';

export interface MarketplaceListing {
  id: string;
  destinationId: string;
  kind: MarketplaceKind;
  name: string;
  neighborhood: string;
  rating: number;
  reviewCount: number;
  basePriceUsd: number;
  pricingUnit: 'event' | 'per_guest' | 'package';
  maxCapacity?: number;
  image?: string;
  highlights: string[];
  availableDates: string[];
  description: string;
  responseTime: string;
}

export type ChecklistTimeline =
  | '12+ Months'
  | '6–9 Months'
  | '3–6 Months'
  | '1 Month'
  | 'Wedding Week';

export type ResourceCategory =
  | 'Venue & Catering'
  | 'Attire & Beauty'
  | 'Decor & Florals'
  | 'Photography & Music'
  | 'Legal & Paperwork'
  | 'Guest Logistics';

export interface ChecklistItem {
  id: string;
  title: string;
  timeline: ChecklistTimeline;
  category: ResourceCategory;
  completed: boolean;
  isRegionalSpecific?: boolean;
  estimatedDaysOut: number;
  notes?: string;
}

export interface BudgetItem {
  id: string;
  category: ResourceCategory;
  label: string;
  allocatedUsd: number;
  spentUsd: number;
  status: 'Paid' | 'Deposit Paid' | 'Planned';
  vendorName?: string;
}

export type RsvpStatus = 'Confirmed' | 'Pending' | 'Declined';

export interface GuestEntry {
  id: string;
  name: string;
  email: string;
  partySize: number;
  rsvp: RsvpStatus;
  dietary: string;
  tableNumber: number | null;
  side: 'Partner A' | 'Partner B' | 'Mutual';
}

export interface VendorMessage {
  id: string;
  listingId: string;
  sender: 'couple' | 'vendor';
  text: string;
  timestamp: string;
}

export interface BookingRecord {
  id: string;
  listingId: string;
  listingName: string;
  date: string;
  guestCount: number;
  totalUsd: number;
  status: 'Requested' | 'Confirmed';
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  destinationLabel?: string;
  timestamp: string;
}
