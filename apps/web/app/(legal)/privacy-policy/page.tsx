import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Privacy Policy – Everything OS',
  description: 'Learn how Everything OS collects, uses, and protects your personal information.'
}

export default function PrivacyPolicyPage() {
  return (
    <article className="prose prose-neutral dark:prose-invert max-w-none">
      <h1 className="text-3xl font-bold tracking-tight mb-2">Privacy Policy</h1>
      <p className="text-sm text-muted-foreground mt-0 mb-8">Last updated: 30 May 2026</p>

      <section className="space-y-4 mb-8">
        <h2 className="text-xl font-semibold">1. Introduction</h2>
        <p className="text-muted-foreground leading-relaxed">
          Welcome to <strong>Everything OS</strong> ("we", "us", or "our"). This Privacy Policy
          explains how we collect, use, disclose, and safeguard your information when you use our
          platform. By accessing or using Everything OS, you agree to the practices described in
          this policy.
        </p>
      </section>

      <section className="space-y-4 mb-8">
        <h2 className="text-xl font-semibold">2. Information We Collect</h2>
        <p className="text-muted-foreground leading-relaxed">
          We may collect the following categories of information:
        </p>
        <ul className="list-disc list-inside space-y-2 text-muted-foreground">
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
            <strong>Content Data:</strong> Notes, tasks, recipes, watchlists, and other content you
            create within the app.
          </li>
        </ul>
      </section>

      <section className="space-y-4 mb-8">
        <h2 className="text-xl font-semibold">3. How We Use Your Information</h2>
        <p className="text-muted-foreground leading-relaxed">
          We use the information we collect to:
        </p>
        <ul className="list-disc list-inside space-y-2 text-muted-foreground">
          <li>Provide, operate, and maintain the Everything OS platform.</li>
          <li>Authenticate your identity and secure your account.</li>
          <li>Send transactional emails such as email verification and password reset links.</li>
          <li>Improve and personalise your experience over time.</li>
          <li>Analyse aggregate usage patterns to guide product development.</li>
          <li>Comply with legal obligations and enforce our Terms & Conditions.</li>
        </ul>
      </section>

      <section className="space-y-4 mb-8">
        <h2 className="text-xl font-semibold">4. Data Sharing & Disclosure</h2>
        <p className="text-muted-foreground leading-relaxed">
          We do <strong>not</strong> sell your personal data. We may share information with:
        </p>
        <ul className="list-disc list-inside space-y-2 text-muted-foreground">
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

      <section className="space-y-4 mb-8">
        <h2 className="text-xl font-semibold">5. Cookies & Tracking</h2>
        <p className="text-muted-foreground leading-relaxed">
          We use session cookies and local storage to keep you signed in and remember your
          preferences. We do not use third-party advertising trackers. You can disable cookies in
          your browser settings, but some features may not function correctly without them.
        </p>
      </section>

      <section className="space-y-4 mb-8">
        <h2 className="text-xl font-semibold">6. Data Retention</h2>
        <p className="text-muted-foreground leading-relaxed">
          We retain your personal data for as long as your account is active or as needed to provide
          services. You may request deletion of your account and associated data at any time by
          contacting us. Certain data may be retained for legal compliance purposes after deletion.
        </p>
      </section>

      <section className="space-y-4 mb-8">
        <h2 className="text-xl font-semibold">7. Security</h2>
        <p className="text-muted-foreground leading-relaxed">
          We implement industry-standard security measures including encrypted connections (HTTPS),
          hashed passwords, and regular security audits. However, no method of transmission over the
          internet is 100% secure, and we cannot guarantee absolute security.
        </p>
      </section>

      <section className="space-y-4 mb-8">
        <h2 className="text-xl font-semibold">8. Your Rights</h2>
        <p className="text-muted-foreground leading-relaxed">
          Depending on your jurisdiction, you may have the right to:
        </p>
        <ul className="list-disc list-inside space-y-2 text-muted-foreground">
          <li>Access a copy of the personal data we hold about you.</li>
          <li>Request correction of inaccurate or incomplete data.</li>
          <li>Request deletion of your personal data ("right to be forgotten").</li>
          <li>Object to or restrict certain processing activities.</li>
          <li>Data portability — receive your data in a machine-readable format.</li>
        </ul>
      </section>

      <section className="space-y-4 mb-8">
        <h2 className="text-xl font-semibold">9. Children's Privacy</h2>
        <p className="text-muted-foreground leading-relaxed">
          Everything OS is not directed at children under the age of 13. We do not knowingly collect
          personal information from children. If you believe a child has provided us with personal
          data, please contact us and we will promptly delete it.
        </p>
      </section>

      <section className="space-y-4 mb-8">
        <h2 className="text-xl font-semibold">10. Changes to This Policy</h2>
        <p className="text-muted-foreground leading-relaxed">
          We may update this Privacy Policy from time to time. We will notify you of significant
          changes by updating the "Last updated" date at the top of this page. Continued use of the
          platform after changes constitutes your acceptance of the revised policy.
        </p>
      </section>

      <section className="space-y-4 mb-8">
        <h2 className="text-xl font-semibold">11. Contact Us</h2>
        <p className="text-muted-foreground leading-relaxed">
          If you have questions or concerns about this Privacy Policy, please reach out via GitHub:{' '}
          <a
            href="https://github.com/ikaushiksharma"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            github.com/ikaushiksharma
          </a>
        </p>
      </section>

      <div className="border-t border-border/40 pt-6 mt-8">
        <p className="text-sm text-muted-foreground">
          Also see our{' '}
          <Link href="/terms-of-service" className="text-primary hover:underline">
            Terms of Service
          </Link>
          .
        </p>
      </div>
    </article>
  )
}
