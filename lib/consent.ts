// 쿠키 동의 (stomx.net 블로그와 같은 방식: Google 동의 모드 v2)
// - 기본값: 유럽(EEA·영국·스위스)은 거부, 그 밖은 허용
// - 배너에서 "필수만 허용"을 고르면 분석·광고 쿠키를 끄고 광고 요청을 멈춘다
// 서버 컴포넌트(ConsentInit)와 클라이언트(CookieConsent)가 함께 쓴다.

/** localStorage에 저장하는 방문자의 선택 */
export const CONSENT_STORAGE_KEY = 'cookie-consent';

export type ConsentChoice = 'all' | 'essential';

/**
 * 동의 모드에서 "처음부터 거부"로 둘 지역: EEA(EU 27개국 + 아이슬란드·리히텐슈타인·노르웨이), 영국, 스위스.
 * 값은 ISO 3166-2 (영국은 `GB`). 이 밖의 방문자는 처음부터 허용으로 둔다.
 */
export const CONSENT_REGIONS = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV',
  'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', // EU 27개국
  'IS', 'LI', 'NO', // EEA
  'GB', 'CH',
];

/** 거부 기본값 지역에서 태그가 `consent update`를 기다리는 시간(ms). Google 문서 예시 값 */
export const CONSENT_WAIT_FOR_UPDATE_MS = 500;

export interface ConsentInitConfig {
  storageKey: string;
  regions: string[];
  waitForUpdateMs: number;
}

declare global {
  interface Window {
    /** initConsent가 만든다. 선택을 동의 모드·Clarity·AdSense에 반영한다. */
    __applyCookieConsent?: (choice: ConsentChoice) => void;
  }
}

/**
 * `<head>`에 인라인으로 들어가는 동의 초기화 스크립트(ConsentInit이 `toString()`으로 직렬화한다).
 * GTM·GA4·AdSense(`AnalyticsScripts`, lazyOnload)보다 먼저 실행된다.
 *
 * - 브라우저에서 단독으로 실행되므로 바깥 변수·import를 쓰지 않는다(필요한 값은 `cfg`로 받는다).
 * - AdSense는 동의 모드를 따르지 않으므로 "필수만 허용"이면 `pauseAdRequests=1`로 광고 요청을 막는다.
 * - Clarity(GTM 태그)는 `consentv2`로 선택을 전달한다. 스니펫은 이미 정의된 window.clarity 큐를 이어받는다.
 */
export function initConsent(cfg: ConsentInitConfig): void {
  type Settings = Record<string, string | number | string[]>;
  type Win = Window &
    typeof globalThis & {
      dataLayer?: unknown[];
      gtag?: (...args: unknown[]) => void;
      clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
      adsbygoogle?: unknown[] & { pauseAdRequests?: number };
    };

  const w = window as Win;
  if (w.__applyCookieConsent) return;

  const dataLayer = (w.dataLayer = w.dataLayer || []);

  // gtag.js 표준 정의. dataLayer에는 Arguments 객체를 넣어야 GTM이 명령으로 읽는다.
  const gtag =
    w.gtag ||
    (w.gtag = function () {
      // eslint-disable-next-line prefer-rest-params
      dataLayer.push(arguments);
    });

  const settings = (value: 'granted' | 'denied'): Settings => ({
    ad_storage: value,
    ad_user_data: value,
    ad_personalization: value,
    analytics_storage: value,
  });

  // 이 사이트 도메인에 생기는 분석·광고 쿠키(Google·Clarity). 호스트와 상위 도메인 모두 지운다.
  const trackingCookie = /^(_ga|_ga_.+|_gid|_gat.*|_gcl_.+|__gads|__gpi|_clck|_clsk)$/;
  const clearTrackingCookies = () => {
    const parts = location.hostname.split('.');
    const domains: string[] = [''];
    for (let i = 0; i < parts.length - 1; i++) {
      domains.push(parts.slice(i).join('.'));
    }
    document.cookie.split(';').forEach((cookie) => {
      const name = cookie.split('=')[0].trim();
      if (!trackingCookie.test(name)) return;
      domains.forEach((domain) => {
        document.cookie =
          name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (domain ? '; domain=' + domain : '');
      });
    });
  };

  let adsPaused = false;
  const apply = (choice: ConsentChoice) => {
    const value = choice === 'all' ? 'granted' : 'denied';

    gtag('consent', 'update', settings(value));

    const clarity: NonNullable<Win['clarity']> =
      w.clarity ||
      (w.clarity = function () {
        // eslint-disable-next-line prefer-rest-params
        (clarity.q = clarity.q || []).push(arguments);
      });
    clarity('consentv2', { ad_Storage: value, analytics_Storage: value });

    if (choice === 'essential') {
      (w.adsbygoogle = w.adsbygoogle || []).pauseAdRequests = 1;
      adsPaused = true;
      clearTrackingCookies();
    } else if (adsPaused) {
      (w.adsbygoogle = w.adsbygoogle || []).pauseAdRequests = 0;
      adsPaused = false;
    }
  };

  // 유럽·영국·스위스는 처음부터 거부, 그 밖은 처음부터 허용(더 구체적인 region 명령이 우선한다).
  const denied: Settings = settings('denied');
  denied.region = cfg.regions;
  denied.wait_for_update = cfg.waitForUpdateMs;
  gtag('consent', 'default', denied);
  gtag('consent', 'default', settings('granted'));

  try {
    // 저장된 선택을 이 페이지에도 적용한다.
    const stored = localStorage.getItem(cfg.storageKey);
    if (stored === 'essential' || stored === 'all') apply(stored);
  } catch {
    // localStorage를 못 쓰는 환경에서는 기본값을 그대로 쓴다.
  }

  w.__applyCookieConsent = apply;
}
