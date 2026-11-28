import { CONSENT_REGIONS, CONSENT_STORAGE_KEY, CONSENT_WAIT_FOR_UPDATE_MS, GEO_TIMEOUT_MS, GEO_TRACE_URL, initConsent } from '@/lib/consent';

/**
 * 동의 모드 기본값을 GTM·GA4·AdSense보다 먼저 정하는 인라인 스크립트(서버 HTML `<head>`).
 * Google 문서의 순서: dataLayer·gtag 정의 → `consent default` → 태그 로드 → 선택 후 `consent update`.
 * 분석 스크립트는 lazyOnload라 항상 이 스크립트 뒤에 실행된다.
 */
export function ConsentInit() {
  const config = {
    storageKey: CONSENT_STORAGE_KEY,
    regions: CONSENT_REGIONS,
    waitForUpdateMs: CONSENT_WAIT_FOR_UPDATE_MS,
    geoUrl: GEO_TRACE_URL,
    geoTimeoutMs: GEO_TIMEOUT_MS,
  };

  return (
    <script
      id="consent-init"
      dangerouslySetInnerHTML={{ __html: `(${initConsent.toString()})(${JSON.stringify(config)});` }}
    />
  );
}
