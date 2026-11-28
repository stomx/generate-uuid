'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { CONSENT_STORAGE_KEY, type ConsentChoice } from '@/lib/consent';
import type { Locale } from '@/lib/i18n';
import { getTranslations } from '@/lib/i18n/translations';

// 배너 상태: 저장된 선택 + 푸터의 "Cookie Settings"로 다시 열었는지
const listeners = new Set<() => void>();
let reopened = false;

function readChoice(): ConsentChoice | null {
  try {
    const stored = localStorage.getItem(CONSENT_STORAGE_KEY);
    return stored === 'all' || stored === 'essential' ? stored : null;
  } catch {
    return null;
  }
}

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// 서버 렌더·하이드레이션 중에는 그리지 않는다
const getSnapshot = () => (reopened || !readChoice() ? 'visible' : 'hidden');
const getServerSnapshot = () => 'hidden';

function choose(choice: ConsentChoice) {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // 저장하지 못해도 이 페이지에는 반영한다.
  }
  window.__applyCookieConsent?.(choice);
  reopened = false;
  notify();
}

/** 푸터의 "Cookie Settings": 배너를 다시 연다 */
export function openCookieSettings() {
  reopened = true;
  notify();
}

/**
 * 쿠키 동의 배너. 선택은 Google 동의 모드·Clarity·AdSense에 반영된다(`lib/consent.ts`).
 * - 유럽(EEA·영국·스위스): 처음에는 거부 상태이고 "모두 허용"을 누르면 허용한다.
 * - 그 밖: 처음부터 허용 상태이고 "필수만 허용"을 누르면 분석·광고 쿠키를 끈다.
 */
export function CookieConsent({ lang }: { lang: Locale }) {
  const visible = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot) === 'visible';
  const buttonsRef = useRef<HTMLDivElement>(null);
  const t = getTranslations(lang).cookie;
  const privacyHref = lang === 'ko' ? '/ko/privacy' : '/privacy';

  // "Cookie Settings"로 다시 열었을 때 키보드 사용자가 바로 고를 수 있게 초점을 옮긴다
  useEffect(() => {
    if (visible && reopened) buttonsRef.current?.querySelector('button')?.focus();
  }, [visible]);

  if (!visible) return null;

  return (
    <section
      aria-label={t.bannerLabel}
      data-testid="cookie-consent"
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-border-subtle bg-bg-elevated"
    >
      <div className="max-w-2xl mx-auto px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
        <p className="flex-1 font-mono text-xs text-text-secondary leading-snug">
          {t.message}{' '}
          <Link href={privacyHref} className="text-accent-mint underline underline-offset-2 whitespace-nowrap">
            {t.privacy}
          </Link>
        </p>
        <div ref={buttonsRef} className="flex gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => choose('essential')}
            className="flex-1 sm:flex-none min-h-[44px]"
          >
            {t.essentialOnly}
          </Button>
          <Button variant="primary" size="sm" onClick={() => choose('all')} className="flex-1 sm:flex-none min-h-[44px]">
            {t.acceptAll}
          </Button>
        </div>
      </div>
    </section>
  );
}
