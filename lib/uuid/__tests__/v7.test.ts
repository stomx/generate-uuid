import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { generateV7, extractV7Timestamp, resetSessionForTesting } from '../v7';

describe('UUID v7', () => {
  beforeEach(() => {
    resetSessionForTesting();
  });

  it('RFC4122 v7 형식으로 생성해야 함', () => {
    const uuid = generateV7();
    // v7 UUID 정규식: 7이 버전
    expect(uuid).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );
  });

  it('버전 비트가 7이어야 함', () => {
    const uuid = generateV7();
    const versionChar = uuid.charAt(14);
    expect(versionChar).toBe('7');
  });

  it('variant 비트가 RFC4122여야 함', () => {
    const uuid = generateV7();
    const variantChar = uuid.charAt(19);
    expect(['8', '9', 'a', 'b']).toContain(variantChar);
  });

  it('고유한 UUID를 생성해야 함', () => {
    const uuids = new Set(Array.from({ length: 1000 }, () => generateV7()));
    expect(uuids.size).toBe(1000);
  });

  it('시간순으로 정렬 가능해야 함', () => {
    const uuids: string[] = [];
    for (let i = 0; i < 100; i++) {
      uuids.push(generateV7());
    }
    // 문자열로 정렬해도 시간순 유지
    const sorted = [...uuids].sort();
    expect(sorted).toEqual(uuids);
  });

  it('같은 밀리초 내에서도 순서가 유지되어야 함', () => {
    const uuids: string[] = [];
    // 빠르게 여러 개 생성
    for (let i = 0; i < 100; i++) {
      uuids.push(generateV7());
    }
    // 생성 순서대로 정렬되어야 함
    const sorted = [...uuids].sort();
    expect(sorted).toEqual(uuids);
  });
});

// RFC 9562 6.2 Method 1: 12비트 카운터(rand_a) + 매번 새 난수(rand_b 62비트)
describe('UUID v7 카운터·난수 (RFC 9562 6.2 Method 1)', () => {
  const NOW = 1_700_000_000_000;

  const hexOf = (uuid: string) => uuid.replace(/-/g, '');
  const counterOf = (uuid: string) => parseInt(hexOf(uuid).slice(13, 16), 16);
  const timestampOf = (uuid: string) => parseInt(hexOf(uuid).slice(0, 12), 16);
  // rand_b 62비트: variant 2비트를 뺀 8~15바이트
  const randBOf = (uuid: string) => (BigInt('0x' + hexOf(uuid).slice(16)) & ((1n << 62n) - 1n)).toString(16);

  beforeEach(() => {
    resetSessionForTesting();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rand_b 62비트를 매번 새 난수로 채워야 함 (고정 부분 없음)', () => {
    const uuids = Array.from({ length: 100 }, () => generateV7());
    // 8~13바이트(이전 구현의 세션 고정 영역)도 UUID마다 달라야 함
    const fixedRegion = new Set(uuids.map((u) => hexOf(u).slice(16, 28)));
    expect(fixedRegion.size).toBe(100);
    expect(new Set(uuids.map(randBOf)).size).toBe(100);
  });

  it('새 밀리초마다 카운터를 최상위 비트가 0인 무작위 값으로 시작해야 함', () => {
    const starts: number[] = [];
    for (let i = 0; i < 50; i++) {
      vi.spyOn(Date, 'now').mockReturnValue(NOW + i);
      starts.push(counterOf(generateV7()));
    }
    starts.forEach((c) => expect(c).toBeLessThan(0x800));
    // 매번 0에서 시작하지 않음 (생성 개수가 드러나지 않게)
    expect(new Set(starts).size).toBeGreaterThan(1);
  });

  it('같은 밀리초 안에서는 카운터가 1씩 늘어 정렬 순서를 지켜야 함', () => {
    vi.spyOn(Date, 'now').mockReturnValue(NOW);
    const uuids = Array.from({ length: 100 }, () => generateV7());
    const start = counterOf(uuids[0]);
    uuids.forEach((u, i) => {
      expect(timestampOf(u)).toBe(NOW);
      expect(counterOf(u)).toBe(start + i);
    });
    expect([...uuids].sort()).toEqual(uuids);
  });

  it('카운터가 넘치면 타임스탬프를 1ms 올리고 정렬 순서를 지켜야 함', () => {
    vi.spyOn(Date, 'now').mockReturnValue(NOW);
    const uuids = Array.from({ length: 4200 }, () => generateV7());
    expect([...uuids].sort()).toEqual(uuids);
    expect(new Set(uuids).size).toBe(uuids.length);
    const last = uuids[uuids.length - 1];
    expect(timestampOf(last)).toBe(NOW + 1);
    expect(counterOf(last)).toBeLessThanOrEqual(0xfff);
  });

  it('시계가 뒤로 가도 마지막 타임스탬프를 유지하며 정렬 순서를 지켜야 함', () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(NOW);
    const a = generateV7();
    now.mockReturnValue(NOW - 5000);
    const b = generateV7();
    expect(timestampOf(b)).toBe(NOW);
    expect([a, b].sort()).toEqual([a, b]);
  });
});

describe('UUID v7 파싱', () => {
  beforeEach(() => {
    resetSessionForTesting();
  });

  it('타임스탬프를 추출할 수 있어야 함', () => {
    const uuid = generateV7();
    const timestamp = extractV7Timestamp(uuid);
    expect(timestamp).toBeInstanceOf(Date);
    // 현재 시간과 비교 (1초 이내)
    const now = Date.now();
    expect(Math.abs(timestamp!.getTime() - now)).toBeLessThan(1000);
  });
});
