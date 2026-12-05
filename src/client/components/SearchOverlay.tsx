import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Clock, Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { apiRequest, formatPrice } from '../lib/api';
import { Product } from '../types';

export function SearchOverlay() {
  const { isSearchOpen, setSearchOpen } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = sessionStorage.getItem('va_recent_searches');
      return saved ? JSON.parse(saved) : ['XPS 14', 'Alienware', 'Latitude'];
    } catch {
      return ['XPS 14', 'Alienware', 'Latitude'];
    }
  });
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isSearchOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSearchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSearchOpen, setSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen) return;
    const trimmed = query.trim();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ limit: '6' });
        if (trimmed) params.set('q', trimmed);
        const data = await apiRequest<{ items: Product[] }>(
          `/api/products?${params.toString()}`
        );
        setResults(data.items);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [query, isSearchOpen]);

  const saveSearchTerm = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recentSearches.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
    setRecentSearches(next);
    try {
      sessionStorage.setItem('va_recent_searches', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = query.trim();
    if (clean) saveSearchTerm(clean);
    setSearchOpen(false);
    navigate(clean ? `/shop?q=${encodeURIComponent(clean)}` : '/shop');
  };

  return (
    <AnimatePresence>
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-16 sm:pt-24">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setSearchOpen(false)}
            className="fixed inset-0 bg-[#111827]/45 backdrop-blur-xs"
          />

          <motion.div
            role="dialog"
            aria-label="Search products"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-[#111827]/10 bg-white shadow-2xl"
          >
            <form
              onSubmit={submitSearch}
              className="flex items-center gap-3 border-b border-[#111827]/8 px-5 py-4"
            >
              <Search className="h-5 w-5 shrink-0 text-[#6B7280]" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search laptops, processors, or categories..."
                className="w-full bg-transparent text-base text-[#111827] placeholder:text-[#6B7280] focus:outline-none"
              />
              <button
                type="button"
                aria-label="Close search"
                onClick={() => setSearchOpen(false)}
                className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
              >
                <X className="h-4 w-4" />
              </button>
            </form>

            <div className="max-h-[65vh] overflow-y-auto p-5">
              {recentSearches.length > 0 && (
                <div className="mb-5">
                  <p className="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
                    <Clock className="h-3.5 w-3.5" />
                    Recent Searches
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="rounded-lg bg-[#F3F4F6] px-3 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:bg-[#E5E7EB]"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-medium text-[#6B7280]">
                    {query.trim() ? 'Matching Products' : 'Suggested Systems'}
                  </p>
                  <button
                    type="button"
                    onClick={submitSearch}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#6366F1] hover:underline"
                  >
                    View all results
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>

                {loading ? (
                  <div className="space-y-2.5">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-16 animate-pulse rounded-xl bg-[#F3F4F6]" />
                    ))}
                  </div>
                ) : results.length === 0 ? (
                  <div className="rounded-xl bg-[#F9FAFB] px-4 py-8 text-center text-sm text-[#6B7280]">
                    No laptops matched “{query}”. Try searching by category like Gaming or Ultrabooks.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#111827]/6">
                    {results.map((product) => (
                      <li key={product.id}>
                        <button
                          type="button"
                          onClick={() => {
                            if (query.trim()) saveSearchTerm(query);
                            setSearchOpen(false);
                            navigate(`/product/${product.id}`);
                          }}
                          className="flex w-full items-center gap-4 rounded-xl px-2 py-3 text-left transition-colors hover:bg-[#F9FAFB]"
                        >
                          <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-[#F3F4F6] p-1.5">
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className="h-full w-full object-contain"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-display text-sm font-semibold text-[#111827]">
                              {product.name}
                            </p>
                            <p className="truncate text-xs text-[#6B7280]">
                              {product.brand} · {product.category} · {product.specs.processor}
                            </p>
                          </div>
                          <span className="font-mono text-sm font-semibold tabular-nums text-[#111827]">
                            {formatPrice(product.price)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
