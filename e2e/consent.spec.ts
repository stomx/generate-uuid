import { test, expect } from '@playwright/test';

test.describe('Cookie consent', () => {
  test('배너 선택 후 다시 보이지 않고, 쿠키 설정으로 다시 열 수 있어야 함', async ({ page }) => {
    await page.goto('/generate/v7');
    const banner = page.getByTestId('cookie-consent');
    await expect(banner).toBeVisible();
    await expect(banner.getByRole('link', { name: 'Privacy Policy' })).toBeVisible();

    await banner.getByRole('button', { name: 'Essential only' }).click();
    await expect(banner).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('cookie-consent'))).toBe('essential');

    await page.reload();
    await expect(page.locator('[data-testid="uuid-display"]')).toHaveText(/[0-9a-f]{8}-/);
    await expect(banner).toBeHidden();

    await page.getByRole('button', { name: 'Cookie Settings' }).click();
    await expect(banner).toBeVisible();
    await banner.getByRole('button', { name: 'Accept all' }).click();
    expect(await page.evaluate(() => localStorage.getItem('cookie-consent'))).toBe('all');
  });

  test('푸터에서 개인정보 처리방침으로 이동 (영어·한국어)', async ({ page }) => {
    await page.goto('/generate/v7');
    // 선택 전에는 배너(안에 같은 링크가 있음)가 푸터를 덮는다
    await page.getByTestId('cookie-consent').getByRole('button', { name: 'Accept all' }).click();
    await page.locator('footer').getByRole('link', { name: 'Privacy Policy' }).click();
    await expect(page).toHaveURL(/\/privacy\/?$/);
    await expect(page.getByRole('heading', { name: '3. Cookies' })).toBeVisible();

    await page.goto('/ko/generate/v7');
    await page.locator('footer').getByRole('link', { name: '개인정보 처리방침' }).click();
    await expect(page).toHaveURL(/\/ko\/privacy\/?$/);
    await expect(page.getByRole('heading', { name: '3. 쿠키 사용' })).toBeVisible();
  });

  test('동의 모드 기본값이 서버 HTML에 있어야 함', async ({ page }) => {
    await page.goto('/generate/v7');
    const consent = await page.evaluate(() =>
      ((window as unknown as { dataLayer: IArguments[] }).dataLayer || [])
        .map((a) => Array.from(a))
        .filter((a) => a[0] === 'consent')
        .map((a) => `${a[1]}:${(a[2] as { analytics_storage: string }).analytics_storage}`)
    );
    expect(consent.slice(0, 2)).toEqual(['default:denied', 'default:granted']);
  });
});
