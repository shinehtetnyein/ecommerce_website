import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export function HeroBanner() {
  return (
    <section className="relative overflow-hidden bg-[#F9FAFB]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col justify-center lg:col-span-6"
        >
          <p className="text-xs font-semibold tracking-widest text-[#6366F1] uppercase">
            Precision Computing Series
          </p>
          <h1 className="mt-3 max-w-xl font-display text-4xl font-bold tracking-tight text-[#111827] text-balance sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
            Engineered for deep work, design, and play.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-[#6B7280]">
            Explore CNC-machined XPS OLED ultrabooks, Alienware Cryo-tech gaming systems, and Latitude vPro fleet laptops—configured and delivered direct.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-lg bg-[#111827] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1F2937]"
            >
              Shop Now
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/shop?collection=new"
              className="inline-flex items-center rounded-lg border border-[#111827]/15 bg-white px-6 py-3 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F3F4F6]"
            >
              Explore Collection
            </Link>
          </div>

          <div className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-[#111827]/8 pt-6">
            <div>
              <p className="font-mono text-lg font-semibold tabular-nums text-[#111827]">
                $1,000+
              </p>
              <p className="text-xs text-[#6B7280]">Complimentary shipping</p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold tabular-nums text-[#111827]">
                24–48h
              </p>
              <p className="text-xs text-[#6B7280]">Express dispatch</p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold tabular-nums text-[#111827]">
                STUDIO10
              </p>
              <p className="text-xs text-[#6B7280]">10% off studio builds</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="relative flex items-center justify-center rounded-3xl bg-white p-8 shadow-[0_24px_60px_rgba(17,24,39,0.06)] lg:col-span-6"
        >
          <img
            src="/images/img/dell/xps14/notebook-xps14_1.png"
            alt="XPS 14 OLED Flagship Laptop"
            className="max-h-[400px] w-full object-contain"
          />
          <div className="absolute bottom-5 left-6 right-6 flex items-center justify-between border-t border-[#111827]/8 pt-3 text-xs text-[#6B7280]">
            <span>XPS 14 OLED · Core Ultra 7</span>
            <Link
              to="/product/2"
              className="font-semibold text-[#111827] hover:text-[#6366F1]"
            >
              From $1,599 →
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
