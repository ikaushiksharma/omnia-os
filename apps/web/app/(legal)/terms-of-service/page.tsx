import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Terms of Service | Omnia OS',
  description: 'Read the Terms of Service governing your use of Omnia OS.'
}

export default function TermsConditionsPage() {
  return (
    <article className="max-w-[65ch] text-base text-foreground">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Terms of Service</h1>
      <p className="mt-2 mb-10 text-sm text-muted-foreground">Last updated: 30 May 2026</p>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">1. Acceptance of Terms</h2>
        <p className="leading-7 text-foreground/85">
          By accessing or using <strong>Omnia OS</strong> ("the Platform"), you agree to be bound by
          these Terms &amp; Conditions ("Terms"). If you do not agree with any part of these Terms,
          you may not use the Platform. These Terms apply to all visitors, users, and others who
          access or use the Platform.
        </p>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">2. Description of Service</h2>
        <p className="leading-7 text-foreground/85">
          Omnia OS is a personal productivity and lifestyle management platform that provides tools
          for note-taking, task management, watchlists, recipe management, email, calendar, and
          more, all in one unified dashboard. The Platform is provided "as is" and we reserve the
          right to modify, suspend, or discontinue any part of the service at any time.
        </p>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">3. User Accounts</h2>
        <p className="leading-7 text-foreground/85">
          To use certain features of the Platform, you must create an account. You agree to:
        </p>
        <ul className="list-disc space-y-2 pl-5 leading-7 text-foreground/85 marker:text-muted-foreground">
          <li>Provide accurate, current, and complete information during registration.</li>
          <li>
            Maintain the security of your password and promptly notify us of any unauthorised use.
          </li>
          <li>Accept responsibility for all activities that occur under your account.</li>
          <li>Not share your account credentials with any third party.</li>
        </ul>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">4. Acceptable Use</h2>
        <p className="leading-7 text-foreground/85">You agree not to use the Platform to:</p>
        <ul className="list-disc space-y-2 pl-5 leading-7 text-foreground/85 marker:text-muted-foreground">
          <li>Violate any applicable local, national, or international law or regulation.</li>
          <li>Transmit any unsolicited or unauthorised advertising or promotional material.</li>
          <li>
            Attempt to gain unauthorised access to any part of the Platform or its related systems.
          </li>
          <li>Upload or transmit any viruses, malware, or other malicious code.</li>
          <li>Harvest or collect email addresses or other contact information of other users.</li>
          <li>Impersonate any person or entity or misrepresent your affiliation.</li>
          <li>
            Engage in any conduct that restricts or inhibits anyone's use or enjoyment of the
            Platform.
          </li>
        </ul>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">5. Intellectual Property</h2>
        <p className="leading-7 text-foreground/85">
          The Platform and its original content, features, and functionality are owned by Omnia OS
          and are protected by applicable intellectual property laws. You retain ownership of any
          content you create and store within the Platform. By using the Platform, you grant us a
          limited, non-exclusive licence to process your content solely to provide the services you
          request.
        </p>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">6. Open Source</h2>
        <p className="leading-7 text-foreground/85">
          Omnia OS is an open-source project maintained by{' '}
          <a
            href="https://github.com/ikaushiksharma"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline underline-offset-4 hover:no-underline"
          >
            @ikaushiksharma
          </a>{' '}
          on GitHub. Contributions, bug reports, and feature requests are welcome under the terms of
          the project's open-source licence. The source code is provided under the applicable
          licence found in the repository.
        </p>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">7. Disclaimer of Warranties</h2>
        <p className="leading-7 text-foreground/85">
          The Platform is provided on an <strong>"AS IS"</strong> and{' '}
          <strong>"AS AVAILABLE"</strong> basis without warranties of any kind, either express or
          implied, including but not limited to implied warranties of merchantability, fitness for a
          particular purpose, or non-infringement. We do not warrant that the Platform will be
          uninterrupted, error-free, or completely secure.
        </p>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">8. Limitation of Liability</h2>
        <p className="leading-7 text-foreground/85">
          To the fullest extent permitted by law, Omnia OS and its contributors shall not be liable
          for any indirect, incidental, special, consequential, or punitive damages, including but
          not limited to loss of data, loss of profits, or business interruption, arising out of
          your use or inability to use the Platform, even if we have been advised of the possibility
          of such damages.
        </p>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">
          9. Third-Party Links &amp; Services
        </h2>
        <p className="leading-7 text-foreground/85">
          The Platform may contain links to third-party websites or integrate with third-party
          services (e.g., Google, GitHub for OAuth). We are not responsible for the content, privacy
          policies, or practices of any third-party sites. Your use of third-party services is
          governed by their respective terms and privacy policies.
        </p>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">10. Termination</h2>
        <p className="leading-7 text-foreground/85">
          We reserve the right to terminate or suspend your account at our sole discretion, without
          notice, for conduct that we believe violates these Terms or is harmful to other users, us,
          or third parties. Upon termination, your right to use the Platform will immediately cease.
        </p>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">11. Changes to Terms</h2>
        <p className="leading-7 text-foreground/85">
          We reserve the right to modify these Terms at any time. We will indicate the date of last
          revision at the top of this page. Your continued use of the Platform after changes are
          posted constitutes your acceptance of the revised Terms. It is your responsibility to
          review these Terms periodically.
        </p>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">12. Governing Law</h2>
        <p className="leading-7 text-foreground/85">
          These Terms shall be governed by and construed in accordance with applicable laws. Any
          disputes arising from these Terms shall be resolved through good-faith negotiation. If a
          dispute cannot be resolved informally, it shall be submitted to the appropriate courts of
          competent jurisdiction.
        </p>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">13. Contact</h2>
        <p className="leading-7 text-foreground/85">
          If you have questions about these Terms, please contact the developer via GitHub:{' '}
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
            href="/privacy-policy"
            className="text-primary underline underline-offset-4 hover:no-underline"
          >
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </article>
  )
}
