import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  FileDown,
  Monitor,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onDownloadPlan?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ onDownloadPlan }) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      setCopiedUrl(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#EEF3F0] text-[#2D4A3E] border border-[#C7D6CE] hover:bg-[#E2ECE6] whitespace-nowrap shrink-0 transition-colors"
      >
        <Download className="w-3.5 h-3.5" />
        {isInstallable ? 'Install App' : isIOS ? 'Install on iOS' : 'Get App'}
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171A17]/50 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#E4E6E1] shadow-2xl overflow-hidden">
            <div className="px-6 py-5 bg-[#2D4A3E] text-white flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#D7E3DC] font-semibold">
                  iOS · Android · Desktop
                </p>
                <h3
                  id="pwa-install-guide-title"
                  className="font-display text-2xl font-semibold mt-1"
                >
                  Install Atelier Vow
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm text-[#171A17]">
              {isInIframe && (
                <div className="rounded-xl bg-[#F8F8F6] border border-[#E4E6E1] p-3.5 text-xs text-[#5A605A] leading-relaxed">
                  Browser home-screen installation requires opening the app directly in your
                  mobile or desktop browser tab (outside embedded preview). Copy the app URL or use
                  the Publish button in chat to launch it standalone.
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E4E6E1] text-[#171A17] font-medium hover:bg-[#F4F5F3]"
                    >
                      {copiedUrl ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#2D4A3E]" />
                          Link Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy App URL
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div className="rounded-xl border border-[#E4E6E1] p-3.5 flex items-start gap-3">
                  <Smartphone className="w-5 h-5 text-[#2D4A3E] shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-[#171A17]">iPhone &amp; iPad (Safari)</p>
                    <p className="text-[#5A605A] leading-relaxed">
                      1. Tap the <Share className="inline w-3.5 h-3.5 mx-0.5 text-[#2D4A3E]" />{' '}
                      <strong>Share</strong> button in Safari.
                      <br />
                      2. Scroll down and tap <strong>Add to Home Screen</strong>.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E4E6E1] p-3.5 flex items-start gap-3">
                  <Smartphone className="w-5 h-5 text-[#2D4A3E] shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-[#171A17]">Android (Chrome)</p>
                    <p className="text-[#5A605A] leading-relaxed">
                      1. Open the browser menu (three dots) in the top right.
                      <br />
                      2. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E4E6E1] p-3.5 flex items-start gap-3">
                  <Monitor className="w-5 h-5 text-[#2D4A3E] shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-[#171A17]">Mac &amp; Windows (Chrome / Edge)</p>
                    <p className="text-[#5A605A] leading-relaxed">
                      Click the <strong>Install Atelier Vow</strong> icon on the right side of your
                      browser address bar to run offline as a standalone desktop app.
                    </p>
                  </div>
                </div>
              </div>

              {onDownloadPlan && (
                <button
                  type="button"
                  onClick={onDownloadPlan}
                  className="w-full py-2.5 px-4 rounded-xl border border-[#E4E6E1] bg-[#FAFAFA] hover:bg-[#F2F3F0] text-xs font-semibold text-[#171A17] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <FileDown className="w-4 h-4 text-[#2D4A3E]" />
                  Download Wedding Plan Backup (.json)
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2.5 rounded-xl bg-[#2D4A3E] hover:bg-[#233B31] text-white text-xs font-semibold transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#171A17] border border-[#2D4A3E] px-3.5 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#E5B97B]" />
      <span>Offline Mode — Cached wedding data is active.</span>
    </div>
  );
};
