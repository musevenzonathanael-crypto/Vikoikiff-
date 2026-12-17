import React, { useState } from 'react';
import { Layers, Globe2, CreditCard, Database, Copy, Check } from 'lucide-react';

const RN_ARCHITECTURE_SNIPPET = `// 1. Global Location + Regional Hydrator (React Native / Expo)
import * as Location from 'expo-location';
import Purchases, { LOG_LEVEL } from 'react-native-purchases';

export async function detectWeddingRegion(): Promise<{
  city: string;
  countryCode: string;
  currencyCode: string;
}> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') throw new Error('Location permission denied');

  const coords = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  const [place] = await Location.reverseGeocodeAsync(coords.coords);

  return {
    city: place?.city ?? place?.subregion ?? 'Unknown City',
    countryCode: place?.isoCountryCode ?? 'US',
    currencyCode: resolveCurrencyFromISO(place?.isoCountryCode ?? 'US'),
  };
}`;

const RN_PAYWALL_SNIPPET = `// 2. RevenueCat $20/mo Paywall Hook (iOS StoreKit 2 + Google Play Billing)
import { Platform } from 'react-native';
import Purchases from 'react-native-purchases';

export async function initBilling(userId: string) {
  Purchases.configure({
    apiKey: Platform.select({
      ios: process.env.EXPO_PUBLIC_RC_IOS_KEY!,
      android: process.env.EXPO_PUBLIC_RC_ANDROID_KEY!,
    })!,
    appUserID: userId,
  });
}

export async function purchaseProMonthly(): Promise<boolean> {
  const offerings = await Purchases.getOfferings();
  const monthlyPkg = offerings.current?.monthly; // $20/mo + 7-day intro trial
  if (!monthlyPkg) return false;

  const { customerInfo } = await Purchases.purchasePackage(monthlyPkg);
  return Boolean(customerInfo.entitlements.active['pro_planner_monthly']);
}`;

export const ArchitectureBlueprint: React.FC = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyCode = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E4E6E1] rounded-2xl p-6 space-y-2">
        <p className="text-xs text-[#5A605A]">Cross-Platform Mobile Specification (iOS & Android)</p>
        <h2 className="font-display text-3xl font-semibold text-[#171A17]">
          Recommended Architecture & Global Tech Stack
        </h2>
        <p className="text-sm text-[#5A605A] max-w-3xl leading-relaxed">
          Blueprint for shipping Atelier Vow natively to the Apple App Store and Google Play Store using React Native (Expo SDK) with real-time global location hydration, RevenueCat subscriptions, and synced cloud persistence.
        </p>
      </div>

      {/* 4 Architecture Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E4E6E1] rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2.5 text-[#2D4A3E]">
            <Layers className="w-5 h-5" />
            <h3 className="font-semibold text-base text-[#171A17]">01. Cross-Platform Mobile Core</h3>
          </div>
          <p className="text-sm text-[#5A605A] leading-relaxed">
            <strong>React Native + Expo Router (TypeScript)</strong> with Bottom Tabs (<code className="text-xs bg-[#F4F5F3] px-1.5 py-0.5 rounded">Dashboard</code>, <code className="text-xs bg-[#F4F5F3] px-1.5 py-0.5 rounded">Checklist</code>, <code className="text-xs bg-[#F4F5F3] px-1.5 py-0.5 rounded">Venues</code>, <code className="text-xs bg-[#F4F5F3] px-1.5 py-0.5 rounded">Budget</code>) and <code className="text-xs bg-[#F4F5F3] px-1.5 py-0.5 rounded">expo-three</code> / <code className="text-xs bg-[#F4F5F3] px-1.5 py-0.5 rounded">react-three-fiber</code> for the 3D venue table layout.
          </p>
        </div>

        <div className="bg-white border border-[#E4E6E1] rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2.5 text-[#2D4A3E]">
            <Globe2 className="w-5 h-5" />
            <h3 className="font-semibold text-base text-[#171A17]">02. Global Location & Currency Stack</h3>
          </div>
          <p className="text-sm text-[#5A605A] leading-relaxed">
            <strong>expo-location</strong> + <strong>Google Places Autocomplete / Nominatim</strong> for instant city/country resolution, paired with ISO-4217 currency mapping, live FX conversion rates, and localized cultural/legal rulesets per municipality.
          </p>
        </div>

        <div className="bg-white border border-[#E4E6E1] rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2.5 text-[#2D4A3E]">
            <CreditCard className="w-5 h-5" />
            <h3 className="font-semibold text-base text-[#171A17]">03. $20/mo Monetization (RevenueCat)</h3>
          </div>
          <p className="text-sm text-[#5A605A] leading-relaxed">
            <strong>react-native-purchases (RevenueCat SDK)</strong> unifies Apple StoreKit 2 and Google Play Billing v6 behind one entitlement (<code className="text-xs bg-[#F4F5F3] px-1.5 py-0.5 rounded">pro_planner_monthly</code>), 7-day introductory trial eligibility, and server-side webhook sync.
          </p>
        </div>

        <div className="bg-white border border-[#E4E6E1] rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2.5 text-[#2D4A3E]">
            <Database className="w-5 h-5" />
            <h3 className="font-semibold text-base text-[#171A17]">04. Backend, Messaging & Gemini AI</h3>
          </div>
          <p className="text-sm text-[#5A605A] leading-relaxed">
            <strong>Cloud Firestore / Supabase</strong> for multi-partner real-time checklist, guest RSVP, and vendor chat sync, plus a server-side <strong>Gemini 4 Hydrogen</strong> endpoint for destination-specific legal and budget Q&A.
          </p>
        </div>
      </div>

      {/* Starter Native Snippets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {[
          { id: 'loc', title: 'React Native Location & Currency Hook', code: RN_ARCHITECTURE_SNIPPET },
          { id: 'rc', title: 'RevenueCat $20/mo Paywall Service', code: RN_PAYWALL_SNIPPET },
        ].map((block) => (
          <div key={block.id} className="bg-[#171A17] text-[#F4F5F3] rounded-2xl overflow-hidden border border-[#2A2F2A]">
            <div className="px-4 py-3 border-b border-[#2A2F2A] flex items-center justify-between">
              <span className="text-xs font-medium text-[#D4D7D0]">{block.title}</span>
              <button
                type="button"
                onClick={() => copyCode(block.id, block.code)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#2A2F2A] hover:bg-[#383F38] text-[11px] text-white"
              >
                {copiedId === block.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === block.id ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="p-4 text-xs font-mono-num overflow-x-auto leading-relaxed text-[#E2E6DF]">
              <code>{block.code}</code>
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
};
