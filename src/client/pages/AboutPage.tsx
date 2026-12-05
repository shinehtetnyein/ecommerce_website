import { ArrowRight, Cpu, ShieldCheck, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#6366F1]">
            About Vanguard Atelier
          </p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-[#111827] text-balance">
            Curated precision computing for studios, engineers, and players.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-[#6B7280]">
            Vanguard Atelier specializes in authentic Dell flagship hardware—combining minimalist XPS OLED ultrabooks, battle-tested Latitude business fleets, Inspiron creator notebooks, and Alienware performance rigs under one transparent storefront.
          </p>
          <div className="mt-8 flex gap-4">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1F2937]"
            >
              Browse Catalog
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center rounded-lg border border-[#111827]/15 px-5 py-2.5 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
            >
              Contact Specialists
            </Link>
          </div>
        </div>

        <div className="rounded-3xl bg-[#F9FAFB] p-8 lg:col-span-6">
          <img
            src="/images/img/dell/xps/notebook-xps2.png"
            alt="XPS Aluminum Chassis"
            className="mx-auto max-h-80 object-contain"
          />
        </div>
      </div>

      <div className="mt-16 grid grid-cols-1 gap-6 border-t border-[#111827]/8 pt-12 md:grid-cols-3">
        {[
          {
            icon: <Cpu className="h-5 w-5" />,
            title: 'Verified Configurations',
            desc: 'Every processor, memory kit, and display panel is accurately documented with live stock by finish.',
          },
          {
            icon: <Truck className="h-5 w-5" />,
            title: 'Insured Direct Dispatch',
            desc: 'Complimentary standard shipping on orders over $1,000 and priority air dispatch options.',
          },
          {
            icon: <ShieldCheck className="h-5 w-5" />,
            title: 'Transparent Fulfillment',
            desc: 'Real-time order tracking from initial confirmation through dispatch and signature delivery.',
          },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-[#111827]/8 bg-white p-6"
          >
            <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3F4F6] text-[#111827]">
              {item.icon}
            </div>
            <h2 className="font-display text-base font-semibold text-[#111827]">
              {item.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
