import { formatUuid } from './common';

// 카운터 상태 (RFC 9562 6.2 Method 1: 12비트 고정 길이 카운터)
let lastTimestamp = 0n;
let counter = 0;
const MAX_COUNTER = 0xfff; // 12비트

/**
 * 새 밀리초의 카운터 시작값: 무작위, 최상위 비트는 0 (RFC 9562 6.2 권고)
 */
function randomCounterStart(): number {
  const r = crypto.getRandomValues(new Uint16Array(1));
  return r[0] & 0x7ff;
}

/**
 * UUID v7 생성 (시간순 정렬 가능)
 *
 * 구조 (RFC 9562 5.7, 6.2 Method 1):
 * - 48비트 Unix 밀리초 타임스탬프
 * - 4비트 버전 (0111 = 7)
 * - 12비트 카운터 rand_a (같은 ms 내 순서 보장, ms마다 무작위 시작)
 * - 2비트 variant (10)
 * - 62비트 rand_b (UUID마다 crypto.getRandomValues)
 */
export function generateV7(): string {
  let now = BigInt(Date.now());

  // 카운터 관리 (같은 ms 내 순서 보장)
  if (now <= lastTimestamp) {
    // 같은 ms 또는 시계 역행: 마지막 타임스탬프 유지하고 카운터 증가
    now = lastTimestamp;
    counter++;
    if (counter > MAX_COUNTER) {
      // 오버플로우 시 타임스탬프 1ms 증가 (논리적 증가)
      now = lastTimestamp + 1n;
      counter = randomCounterStart();
    }
  } else {
    counter = randomCounterStart();
  }

  lastTimestamp = now;
  return formatV7(now, counter);
}

/**
 * v7 UUID 바이트 배열 생성 및 포맷팅
 */
function formatV7(timestamp: bigint, counter: number): string {
  // 8~15바이트(rand_b)는 매번 새 난수
  const bytes = crypto.getRandomValues(new Uint8Array(16));

  // timestamp (48 bits) - 상위 6바이트
  let ts = timestamp;
  for (let i = 5; i >= 0; i--) {
    bytes[i] = Number(ts & 0xffn);
    ts >>= 8n;
  }

  // version (4 bits) + counter high (4 bits)
  bytes[6] = 0x70 | ((counter >> 8) & 0x0f);

  // counter low (8 bits)
  bytes[7] = counter & 0xff;

  // variant (2 bits) + rand_b 상위 6비트
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  return formatUuid(bytes);
}

/**
 * v7 UUID에서 타임스탬프 추출
 */
export function extractV7Timestamp(uuid: string): Date | null {
  const hex = uuid.replace(/-/g, '');
  if (hex.length !== 32) return null;

  // 상위 48비트 (12 hex chars)가 타임스탬프
  const timestampHex = hex.slice(0, 12);
  const timestamp = parseInt(timestampHex, 16);

  return new Date(timestamp);
}

/**
 * 테스트용: 카운터 상태 리셋
 */
export function resetSessionForTesting(): void {
  lastTimestamp = 0n;
  counter = 0;
}
