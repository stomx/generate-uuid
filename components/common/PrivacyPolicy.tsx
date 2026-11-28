import type { ReactNode } from 'react';

// 개인정보 처리방침 본문의 공통 틀 (내용은 app/(main)/privacy, app/ko/privacy)
export function PolicySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-6">
      <h2 className="font-mono text-sm sm:text-base text-text-primary mb-2 pb-1 border-b border-border-subtle">
        {title}
      </h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

export function PolicyLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-accent-mint underline underline-offset-2"
    >
      {children}
    </a>
  );
}

export function PolicyBody({ updated, children }: { updated: string; children: ReactNode }) {
  return (
    <article className="max-w-2xl mx-auto py-2 text-xs sm:text-sm text-text-secondary leading-relaxed">
      <p className="font-mono text-[10px] sm:text-xs text-text-muted mb-4">{updated}</p>
      {children}
    </article>
  );
}
