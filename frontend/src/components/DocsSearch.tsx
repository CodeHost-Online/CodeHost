"use client";

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, X } from 'lucide-react';

function filterDocsSections(rawQuery: string): number | null {
  const normalized = rawQuery.trim().toLowerCase();
  const sections = document.querySelectorAll<HTMLElement>('main section[id]');
  let matches = 0;
  sections.forEach((section) => {
    if (!normalized) {
      section.style.display = '';
      matches++;
      return;
    }
    const text = (section.textContent || '').toLowerCase();
    const hit = text.includes(normalized);
    section.style.display = hit ? '' : 'none';
    if (hit) matches++;
  });
  return normalized ? matches : null;
}

export default function DocsSearch() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get('search') || '';
  const [query, setQuery] = useState(urlQuery);
  const [matchCount, setMatchCount] = useState<number | null>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setMatchCount(filterDocsSections(query));
    });
    return () => cancelAnimationFrame(raf);
  }, [query]);

  const updateUrlQuery = (next: string) => {
    setQuery(next);
    setMatchCount(filterDocsSections(next));
    const params = new URLSearchParams(searchParams.toString());
    if (next.trim()) {
      params.set('search', next);
    } else {
      params.delete('search');
    }
    const qs = params.toString();
    router.replace(qs ? `/docs?${qs}` : '/docs', { scroll: false });
  };

  return (
    <div className="mb-10">
      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          role="searchbox"
          value={query}
          onChange={(e) => updateUrlQuery(e.target.value)}
          placeholder="Search docs (MCP, Python, Billing)..."
          aria-label="Search documentation"
          className="w-full pl-10 pr-9 py-2.5 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-900 dark:text-slate-50 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-all"
        />
        {query && (
          <button
            type="button"
            onClick={() => updateUrlQuery('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X size={14} />
          </button>
        )}
      </div>
      {matchCount === 0 && (
        <div className="mt-4 max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-5 py-4 text-sm text-slate-600 dark:text-slate-300 flex items-center justify-between gap-3">
          <span>
            No documentation sections match <strong className="text-slate-900 dark:text-slate-50">&ldquo;{query.trim()}&rdquo;</strong>.
          </span>
          <button
            type="button"
            onClick={() => updateUrlQuery('')}
            className="shrink-0 px-3 py-1.5 rounded-lg bg-white dark:bg-[#11131A] border border-slate-200 dark:border-slate-800 text-xs font-bold text-[#0052FF] dark:text-blue-400 hover:bg-blue-50 cursor-pointer"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}
