import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CONSENT_REGIONS, CONSENT_STORAGE_KEY, CONSENT_WAIT_FOR_UPDATE_MS, GEO_TIMEOUT_MS, GEO_TRACE_URL, initConsent } from '../consent';

type TestWindow = Window & {
  dataLayer?: IArguments[];
  gtag?: unknown;
  clarity?: { q?: IArguments[] };
  adsbygoogle?: { pauseAdRequests?: number };
  __applyCookieConsent?: (choice: 'all' | 'essential') => void;
  __whenAnalyticsAllowed?: (callback: () => void) => void;
};

const w = window as TestWindow;
const config = { storageKey: CONSENT_STORAGE_KEY, regions: CONSENT_REGIONS, waitForUpdateMs: CONSENT_WAIT_FOR_UPDATE_MS, geoUrl: GEO_TRACE_URL, geoTimeoutMs: GEO_TIMEOUT_MS };
const commands = () => (w.dataLayer ?? []).map((args) => Array.from(args));

// /cdn-cgi/trace 응답 (Cloudflare, `loc=XX` 줄)
const mockGeo = (loc: string | null) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      loc === null
        ? Promise.reject(new Error('network'))
        : Promise.resolve(new Response(`fl=1\nip=1.2.3.4\nloc=${loc}\ntls=TLSv1.3\n`))
    )
  );
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('initConsent (Google 동의 모드 v2)', () => {
  beforeEach(() => {
    delete w.dataLayer;
    delete w.gtag;
    delete w.clarity;
    delete w.adsbygoogle;
    delete w.__applyCookieConsent;
    delete w.__whenAnalyticsAllowed;
    localStorage.clear();
    mockGeo('KR');
    document.cookie.split(';').forEach((c) => {
      document.cookie = c.split('=')[0].trim() + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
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
    expect(w.adsbygoogle?.pauseAdRequests).toBe(0);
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

  describe('지역별 선택 전 동작 (Clarity·GTM 로드, AdSense 일시정지)', () => {
    const loads = () => {
      const loader = vi.fn();
      w.__whenAnalyticsAllowed!(loader);
      return loader;
    };

    it('유럽(DE)은 선택 전 광고 요청을 멈추고 분석 태그(GTM·Clarity)를 불러오지 않아야 함', async () => {
      mockGeo('DE');
      initConsent(config);
      const loader = loads();
      await flush();
      expect(w.adsbygoogle?.pauseAdRequests).toBe(1);
      expect(loader).not.toHaveBeenCalled();
    });

    it('영국(GB)·스위스(CH)도 유럽과 같아야 함', async () => {
      for (const loc of ['GB', 'CH']) {
        delete w.__applyCookieConsent;
        delete w.adsbygoogle;
        mockGeo(loc);
        initConsent(config);
        const loader = loads();
        await flush();
        expect((window as TestWindow).adsbygoogle?.pauseAdRequests).toBe(1);
        expect(loader).not.toHaveBeenCalled();
      }
    });

    it('유럽에서 "모두 허용"을 고르면 분석 태그를 불러오고 광고 요청을 연다', async () => {
      mockGeo('DE');
      initConsent(config);
      const loader = loads();
      await flush();
      w.__applyCookieConsent!('all');
      expect(loader).toHaveBeenCalledTimes(1);
      expect(w.adsbygoogle?.pauseAdRequests).toBe(0);
    });

    it('유럽에서 "필수만 허용"이면 계속 멈춰 있어야 함', async () => {
      mockGeo('DE');
      initConsent(config);
      const loader = loads();
      await flush();
      w.__applyCookieConsent!('essential');
      expect(loader).not.toHaveBeenCalled();
      expect(w.adsbygoogle?.pauseAdRequests).toBe(1);
    });

    it('유럽 밖(KR)은 선택 전에도 지금처럼 분석 태그를 불러오고 광고 요청을 연다', async () => {
      mockGeo('KR');
      initConsent(config);
      const loader = loads();
      await flush();
      expect(loader).toHaveBeenCalledTimes(1);
      expect(w.adsbygoogle?.pauseAdRequests).toBe(0);
      // 나중에 등록한 콜백은 바로 실행
      expect(loads()).toHaveBeenCalledTimes(1);
    });

    it('국가를 알 수 없으면(trace 실패) 유럽처럼 멈춘 채로 둬야 함', async () => {
      mockGeo(null);
      initConsent(config);
      const loader = loads();
      await flush();
      expect(loader).not.toHaveBeenCalled();
      expect(w.adsbygoogle?.pauseAdRequests).toBe(1);
    });

    it('저장된 "필수만 허용"이면 유럽 밖이어도 분석 태그를 불러오지 않아야 함', async () => {
      localStorage.setItem(CONSENT_STORAGE_KEY, 'essential');
      mockGeo('KR');
      initConsent(config);
      const loader = loads();
      await flush();
      expect(loader).not.toHaveBeenCalled();
      expect(w.adsbygoogle?.pauseAdRequests).toBe(1);
    });

    it('저장된 "모두 허용"이면 국가 확인 없이 바로 불러와야 함', () => {
      localStorage.setItem(CONSENT_STORAGE_KEY, 'all');
      mockGeo('DE');
      initConsent(config);
      expect(loads()).toHaveBeenCalledTimes(1);
      expect(w.adsbygoogle?.pauseAdRequests).toBe(0);
    });
  });
});
