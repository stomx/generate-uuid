import { describe, it, expect, beforeEach } from 'vitest';
import { CONSENT_REGIONS, CONSENT_STORAGE_KEY, CONSENT_WAIT_FOR_UPDATE_MS, initConsent } from '../consent';

type TestWindow = Window & {
  dataLayer?: IArguments[];
  gtag?: unknown;
  clarity?: { q?: IArguments[] };
  adsbygoogle?: { pauseAdRequests?: number };
  __applyCookieConsent?: (choice: 'all' | 'essential') => void;
};

const w = window as TestWindow;
const config = { storageKey: CONSENT_STORAGE_KEY, regions: CONSENT_REGIONS, waitForUpdateMs: CONSENT_WAIT_FOR_UPDATE_MS };
const commands = () => (w.dataLayer ?? []).map((args) => Array.from(args));

describe('initConsent (Google 동의 모드 v2)', () => {
  beforeEach(() => {
    delete w.dataLayer;
    delete w.gtag;
    delete w.clarity;
    delete w.adsbygoogle;
    delete w.__applyCookieConsent;
    localStorage.clear();
    document.cookie.split(';').forEach((c) => {
      document.cookie = c.split('=')[0].trim() + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    });
  });

  it('유럽·영국·스위스는 거부, 그 밖은 허용을 기본값으로 둬야 함', () => {
    initConsent(config);
    const [first, second] = commands();
    expect(first[0]).toBe('consent');
    expect(first[1]).toBe('default');
    expect(first[2]).toMatchObject({
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      wait_for_update: 500,
    });
    expect(first[2].region).toEqual(expect.arrayContaining(['DE', 'FR', 'IS', 'LI', 'NO', 'GB', 'CH']));
    expect(first[2].region).toHaveLength(32);
    expect(second).toEqual([
      'consent',
      'default',
      { analytics_storage: 'granted', ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' },
    ]);
    expect(commands()).toHaveLength(2);
  });

  it('저장된 "필수만 허용"을 바로 적용해야 함 (동의 모드·Clarity·AdSense)', () => {
    localStorage.setItem(CONSENT_STORAGE_KEY, 'essential');
    initConsent(config);
    expect(commands()[2]).toEqual([
      'consent',
      'update',
      { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' },
    ]);
    expect(Array.from(w.clarity!.q![0])).toEqual(['consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' }]);
    expect(w.adsbygoogle?.pauseAdRequests).toBe(1);
  });

  it('저장된 "모두 허용"을 적용해야 함 (유럽 방문자의 동의 유지)', () => {
    localStorage.setItem(CONSENT_STORAGE_KEY, 'all');
    initConsent(config);
    expect(commands()[2][1]).toBe('update');
    expect(commands()[2][2]).toMatchObject({ analytics_storage: 'granted', ad_storage: 'granted' });
    expect(w.adsbygoogle?.pauseAdRequests).toBeUndefined();
  });

  it('"필수만 허용"을 고르면 분석·광고 쿠키를 지우고, "모두 허용"이면 광고 요청을 다시 연다', () => {
    initConsent(config);
    document.cookie = '_ga=GA1.1.123; path=/';
    document.cookie = '_clck=abc; path=/';
    document.cookie = 'theme=dark; path=/';

    w.__applyCookieConsent!('essential');
    expect(document.cookie).not.toMatch(/_ga=|_clck=/);
    expect(document.cookie).toContain('theme=dark');
    expect(w.adsbygoogle?.pauseAdRequests).toBe(1);

    w.__applyCookieConsent!('all');
    expect(w.adsbygoogle?.pauseAdRequests).toBe(0);
    expect(commands().at(-1)?.[2]).toMatchObject({ analytics_storage: 'granted' });
  });

  it('두 번 실행돼도 기본값을 한 번만 보내야 함', () => {
    initConsent(config);
    initConsent(config);
    expect(commands()).toHaveLength(2);
  });

  it('직렬화해 단독 실행해도 동작해야 함 (ConsentInit 인라인 스크립트)', () => {
    new Function(`(${initConsent.toString()})(${JSON.stringify(config)});`)();
    expect(commands()).toHaveLength(2);
    expect(typeof w.__applyCookieConsent).toBe('function');
  });
});
