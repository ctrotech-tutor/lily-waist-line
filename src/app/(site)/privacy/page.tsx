import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — Lily Waist Line",
  description: "How Lily Waist Line collects, uses, and protects your personal information.",
};

export default function PrivacyPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">Privacy Policy</h1>
      <div className="space-y-4 leading-relaxed text-neutral-700">
        <p>Last updated: December 2026</p>

        <h2 className="text-xl font-semibold text-neutral-950">What we collect</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Account information:</strong> name, email address, and (optionally) phone
            number and avatar when you create an account.
          </li>
          <li>
            <strong>Order information:</strong> shipping addresses, items ordered, and payment
            proofs you upload (screenshots of your Cash App/PayPal payment). We never see or
            store your bank or card details — payments happen on Cash App&apos;s, PayPal&apos;s,
            and your bank&apos;s own systems.
          </li>
          <li>
            <strong>Technical information:</strong> basic sign-in and security logs (such as IP
            address and timestamp of security-relevant actions) used to protect accounts and
            prevent abuse.
          </li>
        </ul>

        <h2 className="text-xl font-semibold text-neutral-950">How we use it</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>To create and secure your account, and to sign you in.</li>
          <li>To process, verify, ship, and support your orders.</li>
          <li>To send transactional emails (confirmations, payment and shipping updates, security alerts).</li>
          <li>To respond to support requests and prevent fraud or abuse.</li>
        </ul>

        <h2 className="text-xl font-semibold text-neutral-950">Who we share it with</h2>
        <p>
          We use a small number of service providers strictly to run the store: Supabase (auth,
          database, and file storage), our email delivery provider, and carriers for delivery.
          We do not sell your personal information. Payment proofs are stored privately and are
          only accessible to our team for order verification, served through short-lived signed
          links.
        </p>

        <h2 className="text-xl font-semibold text-neutral-950">Your choices</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>You can update your profile and addresses from your account page at any time.</li>
          <li>You can ask us to delete your account and personal data by emailing support — we&apos;ll confirm once done.</li>
          <li>Order records may be retained where needed for accounting or legal obligations.</li>
        </ul>

        <h2 className="text-xl font-semibold text-neutral-950">Security</h2>
        <p>
          Passwords are hashed by our auth provider and never stored in plain text. Access to
          admin tools is restricted by role, and sensitive actions are recorded in an audit log.
        </p>

        <h2 className="text-xl font-semibold text-neutral-950">Changes</h2>
        <p>
          If we materially change this policy, we&apos;ll post the updated version here with a
          new date. Questions? Email support@lilywaistline.com.
        </p>
      </div>
    </div>
  );
}
