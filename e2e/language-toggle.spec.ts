import { test, expect } from '@playwright/test';

test.describe('Language Toggle', () => {
  test.beforeEach(async ({}, testInfo) => {
    // Desktop에서만 실행 (언어 토글은 헤더에 있음)
    test.skip(testInfo.project.name === 'mobile', 'Desktop tests only');
  });

  // Helper: 언어 선택 드롭다운에서 언어 변경
  async function selectLanguage(page: import('@playwright/test').Page, targetLang: 'en' | 'ko', currentLang: 'en' | 'ko' = 'en') {
    // 언어 선택 드롭다운의 aria-label은 현재 언어에 따라 다름
    const ariaLabel = currentLang === 'en' ? 'Language' : '언어';
    const trigger = page.locator(`[aria-label="${ariaLabel}"]`);
    await trigger.click();

    // 옵션 선택
    const optionText = targetLang === 'ko' ? '한국어' : 'English';
    await page.getByRole('option', { name: optionText }).click();
  }

  test('영어 페이지에서 한국어 선택 시 한국어로 전환', async ({ page }) => {
    await page.goto('/generate/v7');

    // HTML lang 속성 확인
    const htmlLang = await page.getAttribute('html', 'lang');
    expect(htmlLang).toBe('en');

    // 언어 선택 드롭다운에서 한국어 선택
    await selectLanguage(page, 'ko');

    // URL이 /ko/generate/v7로 변경되었는지 확인
    await expect(page).toHaveURL('/ko/generate/v7/');

    // HTML lang 속성이 ko로 변경되었는지 확인
    const htmlLangAfter = await page.getAttribute('html', 'lang');
    expect(htmlLangAfter).toBe('ko');
  });

  test('한국어 페이지에서 English 선택 시 영어로 전환', async ({ page }) => {
    await page.goto('/ko/validate');

    // HTML lang 속성 확인
    const htmlLang = await page.getAttribute('html', 'lang');
    expect(htmlLang).toBe('ko');

    // 언어 선택 드롭다운에서 English 선택
    await selectLanguage(page, 'en', 'ko');

    // URL이 /validate로 변경되었는지 확인
    await expect(page).toHaveURL('/validate/');

    // HTML lang 속성이 en으로 변경되었는지 확인
    const htmlLangAfter = await page.getAttribute('html', 'lang');
    expect(htmlLangAfter).toBe('en');
  });

  test('언어 전환 시 현재 경로 유지 - parse 페이지', async ({ page }) => {
    await page.goto('/parse');

    // 한국어로 전환
    await selectLanguage(page, 'ko', 'en');
    await page.waitForURL('/ko/parse/');
    await expect(page).toHaveURL('/ko/parse/');

    // 영어로 다시 전환
    await selectLanguage(page, 'en', 'ko');
    await page.waitForURL('/parse/');
    await expect(page).toHaveURL('/parse/');
  });

  test('언어 전환 시 현재 경로 유지 - v4 페이지', async ({ page }) => {
    await page.goto('/generate/v4');

    await selectLanguage(page, 'ko', 'en');
    await page.waitForURL('/ko/generate/v4/');
    await expect(page).toHaveURL('/ko/generate/v4/');

    await selectLanguage(page, 'en', 'ko');
    await page.waitForURL('/generate/v4/');
    await expect(page).toHaveURL('/generate/v4/');
  });

  test('언어 전환 시 현재 경로 유지 - v1 페이지', async ({ page }) => {
    await page.goto('/generate/v1');

    await selectLanguage(page, 'ko', 'en');
    await page.waitForURL('/ko/generate/v1/');
    await expect(page).toHaveURL('/ko/generate/v1/');

    await selectLanguage(page, 'en', 'ko');
    await page.waitForURL('/generate/v1/');
    await expect(page).toHaveURL('/generate/v1/');
  });

  test('언어 선택 드롭다운 aria-label 확인', async ({ page }) => {
    await page.goto('/generate/v7');

    // 영어 페이지의 드롭다운 aria-label
    const enTrigger = page.locator('[aria-label="Language"]');
    await expect(enTrigger).toBeVisible();

    // 한국어로 전환
    await selectLanguage(page, 'ko', 'en');
    await expect(page).toHaveURL('/ko/generate/v7/');

    // 한국어 페이지의 드롭다운 aria-label
    const koTrigger = page.locator('[aria-label="언어"]');
    await expect(koTrigger).toBeVisible();
  });

  test('브라우저 뒤로가기/앞으로가기 시 언어 컨텍스트 유지', async ({ page }) => {
    await page.goto('/generate/v7');

    // 한국어로 전환
    await selectLanguage(page, 'ko', 'en');
    await expect(page).toHaveURL('/ko/generate/v7/');

    // 뒤로가기
    await page.goBack();
    await expect(page).toHaveURL('/generate/v7/');
    const htmlLang = await page.getAttribute('html', 'lang');
    expect(htmlLang).toBe('en');

    // 앞으로가기
    await page.goForward();
    await expect(page).toHaveURL('/ko/generate/v7/');
    const htmlLangKo = await page.getAttribute('html', 'lang');
    expect(htmlLangKo).toBe('ko');
  });

  test('한국어 루트(/) 리다이렉트 확인', async ({ page }) => {
    await page.goto('/ko');

    // /ko/generate/v7로 리다이렉트되어야 함
    await expect(page).toHaveURL('/ko/generate/v7/');

    // HTML lang이 ko여야 함
    const htmlLang = await page.getAttribute('html', 'lang');
    expect(htmlLang).toBe('ko');
  });

  test('영어 루트(/) 리다이렉트 확인', async ({ page }) => {
    await page.goto('/');

    // /generate/v7로 리다이렉트되어야 함
    await expect(page).toHaveURL('/generate/v7/');

    // HTML lang이 en이어야 함
    const htmlLang = await page.getAttribute('html', 'lang');
    expect(htmlLang).toBe('en');
  });

  test('새로고침 후 언어 유지', async ({ page }) => {
    await page.goto('/ko/validate');

    // HTML lang 확인
    let htmlLang = await page.getAttribute('html', 'lang');
    expect(htmlLang).toBe('ko');

    // 새로고침
    await page.reload();

    // 여전히 한국어여야 함
    await expect(page).toHaveURL('/ko/validate/');
    htmlLang = await page.getAttribute('html', 'lang');
    expect(htmlLang).toBe('ko');
  });
});
