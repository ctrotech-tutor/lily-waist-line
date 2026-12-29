import type { Metadata } from "next";
import { Check } from "lucide-react";

import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Lily Waist Line collects, uses, and protects your personal information.",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-3 font-serif text-2xl tracking-tight text-neutral-950">
        <span aria-hidden className="h-px w-6 bg-gold" />
        {title}
      </h2>
      <div className="leading-[1.85] text-neutral-700">{children}</div>
    </section>
  );
}

function BulletList({ children }: { children: React.ReactNode }) {
  return <ul className="space-y-3">{children}</ul>;
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-1.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-gold-soft/70 text-neutral-900">
        <Check className="size-3" aria-hidden />
      </span>
      <span>{children}</span>
    </li>
  );
}

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-10">
      <div className="space-y-4">
        <p className="flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-rose-700">
          <span aria-hidden className="h-px w-8 bg-gold" />
          Help and policies
        </p>
        <h1 className="font-serif text-4xl leading-[1.08] tracking-tight text-neutral-950 sm:text-5xl">
          Privacy Policy
        </h1>
        <Badge variant="cream" className="px-3 py-1.5">
          Last updated: December 2026
        </Badge>
      </div>

      <div className="space-y-9">
        <Section title="What we collect">
          <BulletList>
            <Bullet>
              <strong className="text-neutral-900">Account information:</strong> name, email
              address, and (optionally) phone number and avatar when you create an account.
            </Bullet>
            <Bullet>
              <strong className="text-neutral-900">Order information:</strong> shipping
              addresses, items ordered, and payment proofs you upload (screenshots of your Cash
              App/PayPal payment). We never see or store your bank or card details. Payments
              happen on Cash App&apos;s, PayPal&apos;s, and your bank&apos;s own systems.
            </Bullet>
            <Bullet>
              <strong className="text-neutral-900">Technical information:</strong> basic
              sign-in and security logs (such as IP address and timestamp of security-relevant
              actions) used to protect accounts and prevent abuse.
            </Bullet>
          </BulletList>
        </Section>

        <Section title="How we use it">
          <BulletList>
            <Bullet>To create and secure your account, and to sign you in.</Bullet>
            <Bullet>To process, verify, ship, and support your orders.</Bullet>
            <Bullet>
              To send transactional emails (confirmations, payment and shipping updates,
              security alerts).
            </Bullet>
            <Bullet>To respond to support requests and prevent fraud or abuse.</Bullet>
          </BulletList>
        </Section>

        <Section title="Who we share it with">
          <p>
            We use a small number of service providers strictly to run the store: Supabase
            (auth, database, and file storage), our email delivery provider, and carriers for
            delivery. We do not sell your personal information. Payment proofs are stored
            privately and are only accessible to our team for order verification, served
            through short-lived signed links.
          </p>
        </Section>

        <Section title="Your choices">
          <BulletList>
            <Bullet>
              You can update your profile and addresses from your account page at any time.
            </Bullet>
            <Bullet>
              You can ask us to delete your account and personal data by emailing support, and
              we&apos;ll confirm once it&apos;s done.
            </Bullet>
            <Bullet>Order records may be retained where needed for accounting or legal obligations.</Bullet>
          </BulletList>
        </Section>

        <Section title="Security">
          <p>
            Passwords are hashed by our auth provider and never stored in plain text. Access to
            admin tools is restricted by role, and sensitive actions are recorded in an audit
            log.
          </p>
        </Section>

        <Section title="Changes">
          <p>
            If we materially change this policy, we&apos;ll post the updated version here with a
            new date. Questions? Email support@lilywaistline.com.
          </p>
        </Section>
      </div>
    </div>
  );
}
