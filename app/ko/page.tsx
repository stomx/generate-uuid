import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createAlternateLinks } from '@/lib/i18n';

export const metadata: Metadata = {
  alternates: createAlternateLinks('ko', '/generate/v7/'),
};

export default function KoHomePage() {
  redirect('/ko/generate/v7');
}
