import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { CookieConsent, openCookieSettings } from '../CookieConsent';
import { CONSENT_STORAGE_KEY } from '@/lib/consent';

describe('CookieConsent', () => {
  beforeEach(() => {
    localStorage.clear();
    window.__applyCookieConsent = vi.fn();
  });

  it('선택하기 전에는 배너와 개인정보 처리방침 링크를 보여야 함', () => {
    render(<CookieConsent lang="en" />);
    expect(screen.getByTestId('cookie-consent')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('button', { name: 'Essential only' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Accept all' })).toBeInTheDocument();
  });

  it('한국어 페이지에서는 한국어 문구와 /ko/privacy 링크', () => {
    render(<CookieConsent lang="ko" />);
    expect(screen.getByRole('link', { name: '개인정보 처리방침' })).toHaveAttribute('href', '/ko/privacy');
    expect(screen.getByRole('button', { name: '필수만 허용' })).toBeInTheDocument();
  });

  it('"필수만 허용"을 누르면 저장·적용하고 배너를 닫아야 함', () => {
    render(<CookieConsent lang="en" />);
    fireEvent.click(screen.getByRole('button', { name: 'Essential only' }));
    expect(localStorage.getItem(CONSENT_STORAGE_KEY)).toBe('essential');
    expect(window.__applyCookieConsent).toHaveBeenCalledWith('essential');
    expect(screen.queryByTestId('cookie-consent')).not.toBeInTheDocument();
  });

  it('이미 선택했으면 보이지 않고, Cookie Settings로 다시 열 수 있어야 함', () => {
    localStorage.setItem(CONSENT_STORAGE_KEY, 'all');
    render(<CookieConsent lang="en" />);
    expect(screen.queryByTestId('cookie-consent')).not.toBeInTheDocument();

    act(() => openCookieSettings());
    expect(screen.getByTestId('cookie-consent')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Essential only' })).toHaveFocus();

    fireEvent.click(screen.getByRole('button', { name: 'Accept all' }));
    expect(window.__applyCookieConsent).toHaveBeenCalledWith('all');
    expect(screen.queryByTestId('cookie-consent')).not.toBeInTheDocument();
  });
});
