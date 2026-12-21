'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { PrimaryButton, SecondaryButton } from '@/components/design/PrimaryButton';
import { copy } from '@/lib/copy';
import { typography } from '@/lib/design/typography';
import { SCAN_FADE_MS, useReducedMotion } from '@/lib/design/motion';
import { cn } from '@/lib/utils/cn';
import {
  dismissPwaInstall,
  isBeforeInstallPromptEvent,
  readInstallBannerEligible,
  subscribeInstallBanner,
  suppressInstallBanner,
  type BeforeInstallPromptEvent,
} from '@/lib/pwa/install-storage';

interface InstallPromptBannerProps {
  uid: string;
}

function detectIosUserAgent(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const isIpadOsDesktopMode =
    window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent) || isIpadOsDesktopMode;
}

interface InstallPromptBannerPanelProps {
  isIos: boolean;
  deferredPrompt: BeforeInstallPromptEvent | null;
  onDismiss: () => void;
  onInstall: () => void;
}

function InstallPromptBannerPanel({
  isIos,
  deferredPrompt,
  onDismiss,
  onInstall,
}: InstallPromptBannerPanelProps) {
  const reducedMotion = useReducedMotion();
  const [animatedVisible, setAnimatedVisible] = useState(false);
  const visible = reducedMotion || animatedVisible;

  useEffect(() => {
    if (reducedMotion) {
      return;
    }
    const frame = requestAnimationFrame(() => setAnimatedVisible(true));
    return () => cancelAnimationFrame(frame);
  }, [reducedMotion]);

  return (
    <div
      role="status"
      className={cn(
        'pt-safe mx-auto mb-4 max-w-lg rounded-2xl border border-cs-border bg-cs-surface p-4 shadow-sm',
        'transition-opacity motion-reduce:transition-none',
        visible ? 'opacity-100' : 'opacity-0',
      )}
      style={reducedMotion ? undefined : { transitionDuration: `${SCAN_FADE_MS}ms` }}
    >
      <p className={typography.csCardTitle}>{copy('pwa.install.title')}</p>
      <p className={`${typography.csCaption} mt-1`}>
        {isIos ? copy('pwa.install.body.ios') : copy('pwa.install.body.android')}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {deferredPrompt && (
          <PrimaryButton type="button" onClick={onInstall} className="min-h-11 flex-1">
            {copy('pwa.install.cta')}
          </PrimaryButton>
        )}
        <SecondaryButton type="button" onClick={onDismiss} className="min-h-11 flex-1">
          {copy('pwa.install.dismiss')}
        </SecondaryButton>
      </div>
    </div>
  );
}

export function InstallPromptBanner({ uid }: InstallPromptBannerProps) {
  const [dismissed, setDismissed] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    null,
  );

  const storedEligible = useSyncExternalStore(
    subscribeInstallBanner,
    () => readInstallBannerEligible(uid),
    () => false,
  );
  const eligible = storedEligible && !dismissed;
  const isIos = detectIosUserAgent();
  const eligibleRef = useRef(eligible);

  useEffect(() => {
    eligibleRef.current = eligible;
  }, [eligible]);

  useEffect(() => {
    // Listen from mount: beforeinstallprompt can fire before the profile (and
    // therefore eligibility) has loaded.
    const handleBeforeInstallPrompt = (event: Event) => {
      if (!isBeforeInstallPromptEvent(event)) {
        return;
      }
      // Only suppress the browser's own install UI while our banner shows;
      // otherwise a dismissed banner would hide installation forever.
      if (eligibleRef.current) {
        event.preventDefault();
      }
      setDeferredPrompt(event);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  if (!eligible) {
    return null;
  }

  const handleDismiss = () => {
    dismissPwaInstall(uid);
    suppressInstallBanner(uid);
    setDismissed(true);
  };

  const handleInstall = async () => {
    if (!deferredPrompt) {
      return;
    }
    try {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
    } catch {
      // The browser may have already consumed the prompt; stop offering it.
      setDeferredPrompt(null);
      return;
    }
    dismissPwaInstall(uid);
    suppressInstallBanner(uid);
    setDismissed(true);
  };

  return (
    <InstallPromptBannerPanel
      isIos={isIos}
      deferredPrompt={deferredPrompt}
      onDismiss={handleDismiss}
      onInstall={() => void handleInstall()}
    />
  );
}
