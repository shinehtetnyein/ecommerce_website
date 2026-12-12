import { ArrowRight, Cpu, ShieldCheck, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';

export function AboutPage() {
  useDocumentTitle('About Vanguard Atelier');

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-text)]">
            About Vanguard Atelier
          </p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-[var(--text-main)] text-balance">
            Curated precision computing for studios, engineers, and players.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-[var(--text-muted)]">
            Vanguard Atelier specializes in authentic Dell flagship hardware—combining minimalist XPS OLED ultrabooks, battle-tested Latitude business fleets, Inspiron creator notebooks, and Alienware performance rigs under one transparent storefront.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-solid)] px-5 py-2.5 text-sm font-medium text-[var(--brand-solid-text)] hover:bg-[var(--brand-solid-hover)]"
            >
              Browse Catalog
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center rounded-xl border border-[var(--border-strong)] px-5 py-2.5 text-sm font-medium text-[var(--text-main)] hover:bg-[var(--bg-subtle)]"
            >
              Contact Specialists
            </Link>
          </div>
        </div>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-8 lg:col-span-6">
          <img
            src="/images/img/dell/xps/notebook-xps2.png"
            alt="XPS Aluminum Chassis"
            className="mx-auto max-h-80 object-contain"
          />
        </div>
      </div>

      <div className="mt-16 grid grid-cols-1 gap-6 border-t border-[var(--border-subtle)] pt-12 md:grid-cols-3">
        {[
          {
            icon: <Cpu className="h-5 w-5" aria-hidden="true" />,
            title: 'Verified Configurations',
            desc: 'Every processor, memory kit, and display panel is accurately documented with live stock by finish.',
          },
          {
            icon: <Truck className="h-5 w-5" aria-hidden="true" />,
            title: 'Insured Direct Dispatch',
            desc: 'Complimentary standard shipping on orders over $1,000 and priority air dispatch options.',
          },
          {
            icon: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
            title: 'Transparent Fulfillment',
            desc: 'Real-time order tracking from initial confirmation through dispatch and signature delivery.',
          },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
          >
            <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-muted)] text-[var(--text-main)]">
              {item.icon}
            </div>
            <h2 className="font-display text-base font-semibold text-[var(--text-main)]">
              {item.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
