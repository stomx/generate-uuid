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

/**
 * 방문자 국가를 같은 도메인의 Cloudflare 엔드포인트에서 읽는다(`loc=KR` 줄. 블로그와 같은 방식).
 * Clarity(GTM)·AdSense는 동의 모드의 지역 기본값을 따르지 않으므로 사이트 코드가 지역을 알아야 한다.
 */
export const GEO_TRACE_URL = '/cdn-cgi/trace';
export const GEO_TIMEOUT_MS = 3000;

export interface ConsentInitConfig {
  storageKey: string;
  regions: string[];
  waitForUpdateMs: number;
  geoUrl: string;
  geoTimeoutMs: number;
}

declare global {
  interface Window {
    /** initConsent가 만든다. 선택을 동의 모드·Clarity·AdSense에 반영한다. */
    __applyCookieConsent?: (choice: ConsentChoice) => void;
    /** 분석 동의(analytics_storage)가 있을 때 콜백을 실행한다. GTM(안의 Clarity 태그)을 이것으로 불러온다. */
    __whenAnalyticsAllowed?: (callback: () => void) => void;
  }
}

/**
 * `<head>`에 인라인으로 들어가는 동의 초기화 스크립트(ConsentInit이 `toString()`으로 직렬화한다).
 * GTM·GA4·AdSense(`AnalyticsScripts`, lazyOnload)보다 먼저 실행된다.
 *
 * - 브라우저에서 단독으로 실행되므로 바깥 변수·import를 쓰지 않는다(필요한 값은 `cfg`로 받는다).
 * - AdSense는 동의 모드를 따르지 않으므로 처음에는 `pauseAdRequests=1`로 광고 요청을 막고,
 *   유럽 밖으로 확인되거나 "모두 허용"을 고르면 푼다. "필수만 허용"이면 계속 멈춘다.
 * - Clarity는 GTM 컨테이너의 태그(동의 조건 없음)가 불러오므로, GTM 자체를 분석 동의가 있을 때만 불러온다
 *   (`__whenAnalyticsAllowed`). 유럽 밖은 기본 허용이라 지금처럼 바로 불러온다.
 *   이미 불러온 뒤 "필수만 허용"을 고르면 `consentv2`로 거부를 전달한다.
 * - 국가를 알 수 없으면(trace 실패) 유럽과 같이 선택 전까지 멈춘다.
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

  const setAdsPaused = (paused: boolean) => {
    // AdSense 스크립트가 window.adsbygoogle를 자기 객체로 바꿔도 같은 속성으로 멈추고 푼다(AdSense 문서)
    (w.adsbygoogle = w.adsbygoogle || []).pauseAdRequests = paused ? 1 : 0;
  };

  let analyticsAllowed = false;
  const waiting: Array<() => void> = [];
  const allowAnalytics = () => {
    if (analyticsAllowed) return;
    analyticsAllowed = true;
    waiting.splice(0).forEach((callback) => callback());
  };

  let chosen = false;
  const apply = (choice: ConsentChoice) => {
    chosen = true;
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
      setAdsPaused(true);
      clearTrackingCookies();
    } else {
      setAdsPaused(false);
      allowAnalytics();
    }
  };

  // 선택 전 지역 판별: 유럽 밖이면 기본 허용(지금과 같은 동작), 유럽·알 수 없음이면 선택까지 멈춤
  const checkRegion = () => {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = setTimeout(() => controller && controller.abort(), cfg.geoTimeoutMs);
    fetch(cfg.geoUrl, { cache: 'no-store', signal: controller ? controller.signal : undefined })
      .then((response) => (response.ok ? response.text() : ''))
      .then((text) => {
        const match = /^loc=([A-Z]{2})\s*$/m.exec(text);
        const loc = match ? match[1] : '';
        if (!loc || loc === 'XX' || loc === 'T1' || cfg.regions.indexOf(loc) >= 0) return;
        if (chosen) return;
        setAdsPaused(false);
        allowAnalytics();
      })
      .catch(() => {
        // 네트워크 오류·시간 초과·엔드포인트 없음: 멈춘 채로 둔다
      })
      .then(() => clearTimeout(timer));
  };

  // 유럽·영국·스위스는 처음부터 거부, 그 밖은 처음부터 허용(더 구체적인 region 명령이 우선한다).
  const denied: Settings = settings('denied');
  denied.region = cfg.regions;
  denied.wait_for_update = cfg.waitForUpdateMs;
  gtag('consent', 'default', denied);
  gtag('consent', 'default', settings('granted'));

  w.__whenAnalyticsAllowed = (callback) => {
    if (analyticsAllowed) callback();
    else waiting.push(callback);
  };

  // 국가를 알기 전에는 광고 요청을 멈춘다(AdSense 스크립트가 실행되기 전이어야 한다)
  setAdsPaused(true);

  let stored: string | null = null;
  try {
    stored = localStorage.getItem(cfg.storageKey);
  } catch {
    // localStorage를 못 쓰는 환경에서는 저장된 선택이 없는 것으로 본다.
  }
  // 저장된 선택을 이 페이지에도 적용하고, 없으면 지역을 확인한다.
  if (stored === 'essential' || stored === 'all') apply(stored);
  else checkRegion();

  w.__applyCookieConsent = apply;
}
