import { useState } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';

export function ProductGallery({
  images,
  alt,
}: {
  images: string[];
  alt: string;
}) {
  const safeImages = images.length > 0 ? images : ['/images/img/dell/Alienware.png'];
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!zoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setOrigin({ x, y });
  };

  return (
    <div className="space-y-4">
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setZoomed(false)}
        onClick={() => setZoomed((z) => !z)}
        className="group relative flex aspect-[4/3] cursor-zoom-in items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-8"
      >
        <img
          src={safeImages[activeIndex]}
          alt={`${alt} angle ${activeIndex + 1}`}
          style={{
            transformOrigin: `${origin.x}% ${origin.y}%`,
          }}
          className={`max-h-full max-w-full object-contain transition-transform duration-200 ${
            zoomed ? 'scale-175 cursor-zoom-out' : 'scale-100'
          }`}
        />

        <button
          type="button"
          aria-label="Toggle image zoom"
          aria-pressed={zoomed}
          onClick={(e) => {
            e.stopPropagation();
            setZoomed((z) => !z);
          }}
          className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-3 py-1.5 text-xs font-medium text-[var(--text-main)] shadow-xs"
        >
          <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          {zoomed ? 'Reset Zoom' : 'Zoom'}
        </button>

        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((i) => (i - 1 + safeImages.length) % safeImages.length);
              }}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 p-2 text-[var(--text-main)] shadow-xs hover:bg-[var(--bg-surface)]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((i) => (i + 1) % safeImages.length);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 p-2 text-[var(--text-main)] shadow-xs hover:bg-[var(--bg-surface)]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {safeImages.length > 1 && (
        <div className="flex gap-3 overflow-x-auto pb-1">
          {safeImages.map((img, idx) => (
            <button
              key={img + idx}
              type="button"
              aria-label={`View angle ${idx + 1} of ${safeImages.length}`}
              aria-pressed={idx === activeIndex}
              onClick={() => {
                setActiveIndex(idx);
                setZoomed(false);
              }}
              className={`h-16 w-20 shrink-0 overflow-hidden rounded-xl border bg-[var(--bg-subtle)] p-1.5 transition-all ${
                idx === activeIndex
                  ? 'border-[var(--brand-solid)] ring-2 ring-[#4F46E5]/30'
                  : 'border-[var(--border-subtle)] opacity-75 hover:opacity-100'
              }`}
            >
              <img
                src={img}
                alt=""
                className="h-full w-full object-contain"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
