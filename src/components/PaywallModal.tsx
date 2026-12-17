import React, { useState } from 'react';
import { Check, Lock, ShieldCheck, Smartphone, X } from 'lucide-react';
import type { SubscriptionState } from '../types/wedding';

interface PaywallModalProps {
  isOpen: boolean;
  triggerReason?: string | null;
  subscription: SubscriptionState;
  onClose: () => void;
  onActivateTrial: () => void;
  onSwitchPlatformPreview: (platform: 'ios' | 'android') => void;
  onRestoreFree: () => void;
}

export const PaywallModal: React.FC<PaywallModalProps> = ({
  isOpen,
  triggerReason,
  subscription,
  onClose,
  onActivateTrial,
  onSwitchPlatformPreview,
  onRestoreFree,
}) => {
  const [processing, setProcessing] = useState(false);

  if (!isOpen) return null;

  const isActivePro = subscription.tier === 'trial' || subscription.tier === 'pro';

  const handleSubscribe = () => {
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      onActivateTrial();
    }, 350);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171A17]/55 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paywall-heading"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-[#E4E6E1] shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E6E1]">
          <div className="flex items-center gap-2 text-xs text-[#5A605A]">
            <ShieldCheck className="w-4 h-4 text-[#2D4A3E]" />
            <span>Atelier Vow Pro</span>
            <span aria-hidden="true">·</span>
            <span>RevenueCat Billing</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close subscription sheet"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#5A605A] hover:text-[#171A17] hover:bg-[#F4F5F3]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {triggerReason && !isActivePro && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#F4F5F3] border border-[#E4E6E1] text-xs text-[#171A17]">
              <Lock className="w-4 h-4 text-[#2D4A3E] shrink-0 mt-0.5" />
              <span>{triggerReason}</span>
            </div>
          )}

          <div>
            <h2 id="paywall-heading" className="font-display text-3xl font-semibold text-[#171A17] leading-tight">
              Your global wedding planner, unlocked.
            </h2>
            <p className="text-sm text-[#5A605A] mt-1.5 leading-relaxed">
              Start with a 7-day free trial, then $20.00/month. Cancel anytime via Apple App Store or Google Play.
            </p>
          </div>

          {/* Native Billing Platform Selector (Preview) */}
          <div className="flex items-center justify-between p-1 bg-[#F4F5F3] rounded-xl">
            <button
              type="button"
              onClick={() => onSwitchPlatformPreview('ios')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg transition-colors ${
                subscription.platformPreview === 'ios'
                  ? 'bg-white text-[#171A17] shadow-xs'
                  : 'text-[#5A605A]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Apple IAP (StoreKit 2)
            </button>
            <button
              type="button"
              onClick={() => onSwitchPlatformPreview('android')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg transition-colors ${
                subscription.platformPreview === 'android'
                  ? 'bg-white text-[#171A17] shadow-xs'
                  : 'text-[#5A605A]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Google Play Billing
            </button>
          </div>

          {/* Pricing Card */}
          <div className="rounded-2xl border border-[#2D4A3E] bg-[#F8FAF8] p-5 space-y-4">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#171A17]">Atelier Vow Pro Monthly</p>
                <p className="text-xs text-[#5A605A] mt-0.5">7-day free trial included</p>
              </div>
              <div className="text-right">
                <span className="font-mono-num text-2xl font-bold text-[#171A17]">$20</span>
                <span className="text-xs text-[#5A605A]"> / month</span>
              </div>
            </div>

            <ul className="space-y-2.5 text-sm text-[#171A17]">
              {[
                'Direct venue & vendor booking requests worldwide',
                'Unlimited in-app vendor messaging & quote tracking',
                'Country-specific legal paperwork & apostille checklists',
                'Full 3D venue seating & guest dietary assignments',
                'Unlimited AI Destination Concierge consultations',
              ].map((benefit) => (
                <li key={benefit} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#2D4A3E] shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Free Preview Summary */}
          <div className="text-xs text-[#5A605A] space-y-1">
            <p className="font-medium text-[#171A17]">Included in Free Preview:</p>
            <p>
              Location auto-detection, basic 5-task starter checklist, browse venue galleries, and up to 2 introductory vendor messages.
            </p>
          </div>
        </div>

        {/* Bottom Sticky CTA */}
        <div className="p-6 pt-3 border-t border-[#E4E6E1] bg-white space-y-2.5">
          {isActivePro ? (
            <div className="space-y-2">
              <div className="w-full py-3 px-4 rounded-xl bg-[#EEF3F0] text-[#2D4A3E] text-sm font-semibold text-center">
                Pro Trial Active · Full Global Access Unlocked
              </div>
              <button
                type="button"
                onClick={onRestoreFree}
                className="w-full py-2 text-xs text-[#5A605A] hover:text-[#171A17] underline"
              >
                Switch back to Free Preview (test paywall state)
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={processing}
              onClick={handleSubscribe}
              className="w-full min-h-[48px] py-3 px-5 rounded-xl bg-[#2D4A3E] hover:bg-[#233B31] text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {processing
                ? `Connecting ${subscription.platformPreview === 'ios' ? 'App Store' : 'Google Play'}…`
                : 'Start 7-Day Free Trial · Then $20/mo'}
            </button>
          )}
          <p className="text-[11px] text-center text-[#5A605A]">
            Managed via RevenueCat entitlement <span className="font-mono-num">pro_planner_monthly</span> · Auto-renews at $20.00/mo unless canceled 24h before trial ends.
          </p>
        </div>
      </div>
    </div>
  );
};
