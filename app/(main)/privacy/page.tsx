import type { Metadata } from 'next';
import { createAlternateLinks } from '@/lib/i18n';
import { PolicyBody, PolicyLink, PolicySection } from '@/components/common/PrivacyPolicy';

export const metadata: Metadata = {
  title: 'Privacy Policy | UUID Generator',
  description: 'Privacy policy for uuid.stomx.net - data handling, cookies, and third-party services.',
  alternates: createAlternateLinks('en', '/privacy/'),
};

export default function PrivacyPage() {
  return (
    <PolicyBody updated="Last updated: November 29, 2026">
      <p className="mb-6">
        This policy explains what information uuid.stomx.net (the &quot;site&quot;) collects and how it is used.
      </p>

      <PolicySection title="1. Information we collect">
        <p>
          The site does not ask for your name, email, or any account. UUIDs you generate, validate, or parse are
          processed in your browser and are not sent to the site&apos;s server. Validation and parsing history is kept
          in this browser tab (sessionStorage), and your theme and cookie choice are kept in this browser
          (localStorage).
        </p>
        <p>The third-party services below may automatically collect information such as:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Pages viewed and time of visit</li>
          <li>Device and browser information</li>
          <li>Referrer (search engine, social media, etc.)</li>
          <li>Approximate location (based on IP address)</li>
        </ul>
      </PolicySection>

      <PolicySection title="2. Third-party services">
        <p>
          <strong className="text-text-primary">Google Analytics 4</strong> - measures site traffic.{' '}
          <PolicyLink href="https://policies.google.com/privacy">Google Privacy Policy</PolicyLink>
        </p>
        <p>
          <strong className="text-text-primary">Google Tag Manager</strong> - manages the tags above and below. It
          does not collect data itself.
        </p>
        <p>
          <strong className="text-text-primary">Google AdSense</strong> - may show ads using cookies based on prior
          visits and interests.{' '}
          <PolicyLink href="https://policies.google.com/technologies/ads">How Google uses cookies in advertising</PolicyLink>
        </p>
        <p>
          <strong className="text-text-primary">Microsoft Clarity</strong> - analyzes clicks, scrolls, and page
          content to improve the site, including session replay. Text masked by Clarity&apos;s masking settings is not
          recorded.{' '}
          <PolicyLink href="https://privacy.microsoft.com/privacystatement">Microsoft Privacy Statement</PolicyLink>
        </p>
      </PolicySection>

      <PolicySection title="3. Cookies">
        <p>Analytics and advertising cookies are applied depending on where you visit from:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong className="text-text-primary">European Economic Area, UK, and Switzerland</strong>: analytics and
            advertising cookies are not used until you choose &quot;Accept all&quot; in the cookie banner.
          </li>
          <li>
            <strong className="text-text-primary">Other regions</strong>: analytics and advertising cookies are used
            from your first visit. If you choose &quot;Essential only&quot;, they are no longer used and ad requests
            stop. Analytics and advertising cookies set on this site are deleted right away.
          </li>
        </ul>
        <p>
          Your choice is saved in this browser and can be changed at any time with &quot;Cookie Settings&quot; at the
          bottom of the page. Without consent, Google Analytics may still send basic information such as page views
          without cookies. Cookies stored by other domains (Google, Microsoft) can be deleted in your browser settings,
          and personalized ads can be turned off in{' '}
          <PolicyLink href="https://adssettings.google.com">Google Ad Settings</PolicyLink>.
        </p>
      </PolicySection>

      <PolicySection title="4. Data retention">
        <p>
          The site does not keep personal information on its own server. Data collected by third-party services is
          retained according to each service&apos;s policy.
        </p>
      </PolicySection>

      <PolicySection title="5. Your rights and contact">
        <p>
          You can change your cookie choice with &quot;Cookie Settings&quot;, manage cookies in your browser, and turn
          off personalized ads in Google Ad Settings. For questions about your data, contact the site operator via{' '}
          <PolicyLink href="https://stomx.net/contact">stomx.net/contact</PolicyLink>.
        </p>
      </PolicySection>

      <PolicySection title="6. Changes">
        <p>This policy may change. When it does, this page and its &quot;Last updated&quot; date will be updated.</p>
      </PolicySection>
    </PolicyBody>
  );
}
