import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Privacy Policy | Omnia OS',
  description: 'Learn how Omnia OS collects, uses, and protects your personal information.'
}

export default function PrivacyPolicyPage() {
  return (
    <article className="max-w-[65ch] text-base text-foreground">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Privacy Policy</h1>
      <p className="mt-2 mb-10 text-sm text-muted-foreground">Last updated: 30 May 2026</p>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">1. Introduction</h2>
        <p className="leading-7 text-foreground/85">
          Welcome to <strong>Omnia OS</strong> ("we", "us", or "our"). This Privacy Policy explains
          how we collect, use, disclose, and safeguard your information when you use our platform.
          By accessing or using Omnia OS, you agree to the practices described in this policy.
        </p>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">2. Information We Collect</h2>
        <p className="leading-7 text-foreground/85">
          We may collect the following categories of information:
        </p>
        <ul className="list-disc space-y-2 pl-5 leading-7 text-foreground/85 marker:text-muted-foreground">
          <li>
            <strong>Account Information:</strong> Name, email address, and password when you
            register.
          </li>
          <li>
            <strong>Profile Data:</strong> Optional profile picture, preferences, and display
            settings.
          </li>
          <li>
            <strong>Usage Data:</strong> Pages visited, features used, and interaction logs to
            improve the product.
          </li>
          <li>
            <strong>Device Information:</strong> Browser type, operating system, and IP address for
            security purposes.
          </li>
          <li>
            <strong>Content Data:</strong> Notes, tasks, habit tracker, watchlists, and other
            content you create within the app.
          </li>
        </ul>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">3. How We Use Your Information</h2>
        <p className="leading-7 text-foreground/85">We use the information we collect to:</p>
        <ul className="list-disc space-y-2 pl-5 leading-7 text-foreground/85 marker:text-muted-foreground">
          <li>Provide, operate, and maintain the Omnia OS platform.</li>
          <li>Authenticate your identity and secure your account.</li>
          <li>Send transactional emails such as email verification and password reset links.</li>
          <li>Improve and personalise your experience over time.</li>
          <li>Analyse aggregate usage patterns to guide product development.</li>
          <li>Comply with legal obligations and enforce our Terms & Conditions.</li>
        </ul>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">4. Data Sharing & Disclosure</h2>
        <p className="leading-7 text-foreground/85">
          We do <strong>not</strong> sell your personal data. We may share information with:
        </p>
        <ul className="list-disc space-y-2 pl-5 leading-7 text-foreground/85 marker:text-muted-foreground">
          <li>
            <strong>Service Providers:</strong> Third-party vendors that help us operate the
            platform (e.g., hosting, email delivery).
          </li>
          <li>
            <strong>Legal Authorities:</strong> When required by applicable law, court order, or
            governmental regulation.
          </li>
          <li>
            <strong>Business Transfers:</strong> In connection with a merger, acquisition, or sale
            of assets, with prior notice.
          </li>
        </ul>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">5. Cookies & Tracking</h2>
        <p className="leading-7 text-foreground/85">
          We use session cookies and local storage to keep you signed in and remember your
          preferences. We do not use third-party advertising trackers. You can disable cookies in
          your browser settings, but some features may not function correctly without them.
        </p>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">6. Data Retention</h2>
        <p className="leading-7 text-foreground/85">
          We retain your personal data for as long as your account is active or as needed to provide
          services. You may request deletion of your account and associated data at any time by
          contacting us. Certain data may be retained for legal compliance purposes after deletion.
        </p>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">7. Security</h2>
        <p className="leading-7 text-foreground/85">
          We implement industry-standard security measures including encrypted connections (HTTPS),
          hashed passwords, and regular security audits. However, no method of transmission over the
          internet is 100% secure, and we cannot guarantee absolute security.
        </p>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">8. Your Rights</h2>
        <p className="leading-7 text-foreground/85">
          Depending on your jurisdiction, you may have the right to:
        </p>
        <ul className="list-disc space-y-2 pl-5 leading-7 text-foreground/85 marker:text-muted-foreground">
          <li>Access a copy of the personal data we hold about you.</li>
          <li>Request correction of inaccurate or incomplete data.</li>
          <li>Request deletion of your personal data ("right to be forgotten").</li>
          <li>Object to or restrict certain processing activities.</li>
          <li>Data portability: receive your data in a machine-readable format.</li>
        </ul>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">9. Children's Privacy</h2>
        <p className="leading-7 text-foreground/85">
          Omnia OS is not directed at children under the age of 13. We do not knowingly collect
          personal information from children. If you believe a child has provided us with personal
          data, please contact us and we will promptly delete it.
        </p>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">10. Changes to This Policy</h2>
        <p className="leading-7 text-foreground/85">
          We may update this Privacy Policy from time to time. We will notify you of significant
          changes by updating the "Last updated" date at the top of this page. Continued use of the
          platform after changes constitutes your acceptance of the revised policy.
        </p>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">11. Contact Us</h2>
        <p className="leading-7 text-foreground/85">
          If you have questions or concerns about this Privacy Policy, please reach out via GitHub:{' '}
          <a
            href="https://github.com/ikaushiksharma"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline underline-offset-4 hover:no-underline"
          >
            github.com/ikaushiksharma
          </a>
        </p>
      </section>

      <div className="mt-10 border-t pt-6">
        <p className="text-sm text-muted-foreground">
          Also see our{' '}
          <Link
            href="/terms-of-service"
            className="text-primary underline underline-offset-4 hover:no-underline"
          >
            Terms of Service
          </Link>
          .
        </p>
      </div>
    </article>
  )
}
