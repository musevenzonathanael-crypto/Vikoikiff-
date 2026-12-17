import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  deleteDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AccountRole,
  LiveBooking,
  LiveBookingMessage,
  LiveProviderListing,
  MarketplaceKind,
  UserProfile,
} from '../types/wedding';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Required startup connection verification
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function signInWithGooglePopup() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  return firebaseSignOut(auth);
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid ?? uid),
      role: data.role === 'provider' ? 'provider' : 'booker',
      displayName: String(data.displayName ?? 'Guest'),
      interests: Array.isArray(data.interests) ? (data.interests as MarketplaceKind[]) : [],
      preferredCity: typeof data.preferredCity === 'string' ? data.preferredCity : undefined,
      preferredCountry: typeof data.preferredCountry === 'string' ? data.preferredCountry : undefined,
      guestCount: typeof data.guestCount === 'number' ? data.guestCount : undefined,
      weddingDate: typeof data.weddingDate === 'string' ? data.weddingDate : undefined,
      onboardingComplete: Boolean(data.onboardingComplete),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(
  uid: string,
  email: string,
  payload: {
    role: AccountRole;
    displayName: string;
    interests: MarketplaceKind[];
    preferredCity?: string;
    preferredCountry?: string;
    guestCount?: number;
    weddingDate?: string;
    onboardingComplete: boolean;
    subscriptionTier?: 'free' | 'trial' | 'pro';
  }
): Promise<void> {
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;
  const cleanName = payload.displayName.trim().slice(0, 100) || 'Couple Member';
  const cleanInterests = payload.interests.slice(0, 8);

  try {
    const existingSnap = await getDoc(doc(db, 'users', uid));
    const baseData: Record<string, unknown> = {
      uid,
      role: payload.role,
      displayName: cleanName,
      interests: cleanInterests,
      onboardingComplete: payload.onboardingComplete,
      updatedAt: serverTimestamp(),
    };

    if (payload.preferredCity && payload.preferredCity.trim()) {
      baseData.preferredCity = payload.preferredCity.trim().slice(0, 100);
    }
    if (payload.preferredCountry && payload.preferredCountry.trim()) {
      baseData.preferredCountry = payload.preferredCountry.trim().slice(0, 100);
    }
    if (typeof payload.guestCount === 'number') {
      baseData.guestCount = Math.max(1, Math.min(2000, Math.round(payload.guestCount)));
    }
    if (payload.weddingDate && payload.weddingDate.trim()) {
      baseData.weddingDate = payload.weddingDate.trim().slice(0, 20);
    }

    if (existingSnap.exists()) {
      await updateDoc(doc(db, 'users', uid), baseData);
    } else {
      await setDoc(doc(db, 'users', uid), {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    }

    await setDoc(doc(db, 'users', uid, 'private', 'info'), {
      uid,
      email: (email || 'user@example.com').slice(0, 160),
      subscriptionTier: payload.subscriptionTier ?? 'free',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath || privatePath);
  }
}

export async function fetchActiveProviders(): Promise<LiveProviderListing[]> {
  const path = 'providers';
  try {
    const q = query(
      collection(db, 'providers'),
      where('isActive', '==', true),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? ''),
        businessName: String(data.businessName ?? ''),
        profession: String(data.profession ?? ''),
        kind: (data.kind as MarketplaceKind) ?? 'venue',
        city: String(data.city ?? ''),
        country: String(data.country ?? ''),
        neighborhood: typeof data.neighborhood === 'string' ? data.neighborhood : undefined,
        lat: typeof data.lat === 'number' ? data.lat : undefined,
        lng: typeof data.lng === 'number' ? data.lng : undefined,
        basePriceUsd: Number(data.basePriceUsd ?? 500),
        pricingUnit: (data.pricingUnit as 'event' | 'per_guest' | 'package') ?? 'package',
        description: String(data.description ?? ''),
        availableDates: Array.isArray(data.availableDates) ? (data.availableDates as string[]) : [],
        isActive: Boolean(data.isActive),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyProviderListings(uid: string): Promise<LiveProviderListing[]> {
  const path = 'providers';
  try {
    const q = query(
      collection(db, 'providers'),
      where('ownerId', '==', uid),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? ''),
        businessName: String(data.businessName ?? ''),
        profession: String(data.profession ?? ''),
        kind: (data.kind as MarketplaceKind) ?? 'venue',
        city: String(data.city ?? ''),
        country: String(data.country ?? ''),
        neighborhood: typeof data.neighborhood === 'string' ? data.neighborhood : undefined,
        lat: typeof data.lat === 'number' ? data.lat : undefined,
        lng: typeof data.lng === 'number' ? data.lng : undefined,
        basePriceUsd: Number(data.basePriceUsd ?? 500),
        pricingUnit: (data.pricingUnit as 'event' | 'per_guest' | 'package') ?? 'package',
        description: String(data.description ?? ''),
        availableDates: Array.isArray(data.availableDates) ? (data.availableDates as string[]) : [],
        isActive: Boolean(data.isActive),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProviderListing(
  uid: string,
  listing: Omit<LiveProviderListing, 'id' | 'ownerId'> & { id?: string }
): Promise<string> {
  const providerId = listing.id || `prov_${uid}_${Date.now()}`;
  const path = `providers/${providerId}`;

  const docData: Record<string, unknown> = {
    ownerId: uid,
    businessName: listing.businessName.trim().slice(0, 120),
    profession: listing.profession.trim().slice(0, 80),
    kind: listing.kind,
    city: listing.city.trim().slice(0, 100),
    country: listing.country.trim().slice(0, 100),
    basePriceUsd: Math.max(1, Math.min(1000000, Math.round(listing.basePriceUsd))),
    pricingUnit: listing.pricingUnit,
    description: listing.description.trim().slice(0, 600),
    availableDates: listing.availableDates.slice(0, 12),
    isActive: listing.isActive,
    updatedAt: serverTimestamp(),
  };

  if (listing.neighborhood && listing.neighborhood.trim()) {
    docData.neighborhood = listing.neighborhood.trim().slice(0, 100);
  }
  if (typeof listing.lat === 'number' && Number.isFinite(listing.lat)) {
    docData.lat = listing.lat;
  }
  if (typeof listing.lng === 'number' && Number.isFinite(listing.lng)) {
    docData.lng = listing.lng;
  }

  try {
    const existingSnap = await getDoc(doc(db, 'providers', providerId));
    if (existingSnap.exists()) {
      await updateDoc(doc(db, 'providers', providerId), docData);
    } else {
      await setDoc(doc(db, 'providers', providerId), {
        ...docData,
        createdAt: serverTimestamp(),
      });
    }
    return providerId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProviderListing(providerId: string): Promise<void> {
  const path = `providers/${providerId}`;
  try {
    await deleteDoc(doc(db, 'providers', providerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createLiveBooking(
  uid: string,
  bookerName: string,
  provider: LiveProviderListing,
  eventDate: string,
  guestCount: number,
  notes: string
): Promise<string> {
  const bookingId = `bk_${uid.slice(0, 8)}_${Date.now()}`;
  const path = `bookings/${bookingId}`;
  const totalUsd =
    provider.pricingUnit === 'per_guest' ? provider.basePriceUsd * guestCount : provider.basePriceUsd;

  const payload: Record<string, unknown> = {
    bookerId: uid,
    bookerName: bookerName.trim().slice(0, 100) || 'Booker',
    providerId: provider.id,
    providerOwnerId: provider.ownerId,
    providerName: provider.businessName.slice(0, 120),
    providerProfession: provider.profession.slice(0, 80),
    providerLocation: `${provider.city}, ${provider.country}`.slice(0, 140),
    eventDate: eventDate.slice(0, 30),
    guestCount: Math.max(1, Math.min(2000, Math.round(guestCount))),
    totalUsd: Math.max(0, Math.round(totalUsd)),
    status: 'Requested',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (notes.trim()) {
    payload.notes = notes.trim().slice(0, 500);
  }

  try {
    await setDoc(doc(db, 'bookings', bookingId), payload);
    return bookingId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserBookings(uid: string, role: AccountRole): Promise<LiveBooking[]> {
  const path = 'bookings';
  const field = role === 'provider' ? 'providerOwnerId' : 'bookerId';
  try {
    const q = query(collection(db, 'bookings'), where(field, '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        bookerId: String(data.bookerId ?? ''),
        bookerName: String(data.bookerName ?? ''),
        providerId: String(data.providerId ?? ''),
        providerOwnerId: String(data.providerOwnerId ?? ''),
        providerName: String(data.providerName ?? ''),
        providerProfession: String(data.providerProfession ?? ''),
        providerLocation: String(data.providerLocation ?? ''),
        eventDate: String(data.eventDate ?? ''),
        guestCount: Number(data.guestCount ?? 1),
        totalUsd: Number(data.totalUsd ?? 0),
        notes: typeof data.notes === 'string' ? data.notes : undefined,
        status: (data.status as LiveBooking['status']) ?? 'Requested',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateLiveBookingStatus(
  bookingId: string,
  status: 'Confirmed' | 'Declined' | 'Cancelled'
): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchBookingMessages(bookingId: string): Promise<LiveBookingMessage[]> {
  const path = `bookings/${bookingId}/messages`;
  try {
    const q = query(
      collection(db, 'bookings', bookingId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.createdAt?.toDate ? data.createdAt.toDate() : new Date();
      return {
        id: d.id,
        senderId: String(data.senderId ?? ''),
        senderRole: data.senderRole === 'provider' ? 'provider' : 'booker',
        text: String(data.text ?? ''),
        createdAtLabel: ts.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function sendBookingMessage(
  bookingId: string,
  uid: string,
  senderRole: AccountRole,
  text: string
): Promise<void> {
  const msgId = `msg_${uid.slice(0, 6)}_${Date.now()}`;
  const path = `bookings/${bookingId}/messages/${msgId}`;
  try {
    await setDoc(doc(db, 'bookings', bookingId, 'messages', msgId), {
      senderId: uid,
      senderRole,
      text: text.trim().slice(0, 800),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
