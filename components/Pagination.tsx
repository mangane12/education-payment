'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const PAGE_SIZE = 10;

function getPageNumbers(
  currentPage: number,
  totalPages: number
): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }
  if (end < totalPages - 1) pages.push('ellipsis');
  pages.push(totalPages);
  return pages;
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize = PAGE_SIZE,
  onPageChange,
  itemLabel = { singular: 'élément', plural: 'éléments' },
  variant = 'card',
}: {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  itemLabel?: { singular: string; plural: string };
  variant?: 'card' | 'footer';
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);
  const label = totalItems > 1 ? itemLabel.plural : itemLabel.singular;
  const pageNumbers = getPageNumbers(safePage, totalPages);

  const containerClass =
    variant === 'footer'
      ? 'px-gutter-lg py-gutter-md border-t border-light-outline-variant bg-light-surface-container-low/50 flex flex-wrap items-center justify-between gap-gutter-sm'
      : 'px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-between gap-gutter-sm';

  return (
    <nav aria-label="Pagination" className={containerClass}>
      <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
        <span className="font-mono text-mono-sm text-light-on-surface">
          {startIdx}–{endIdx}
        </span>{' '}
        sur{' '}
        <span className="font-mono text-mono-sm text-light-on-surface">
          {totalItems}
        </span>{' '}
        {label}
      </p>

      <div className="flex items-center gap-gutter-xs shrink-0">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="Page précédente"
          className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* Compact mobile indicator */}
        <span className="sm:hidden px-gutter-sm font-mono text-mono-sm text-light-on-surface tabular-nums">
          {safePage} / {totalPages}
        </span>

        {/* Desktop numbered buttons */}
        <div className="hidden sm:flex items-center gap-gutter-xs">
          {pageNumbers.map((item, idx) =>
            item === 'ellipsis' ? (
              <span
                key={`ellipsis-${idx}`}
                aria-hidden="true"
                className="inline-flex items-center justify-center w-8 h-9 font-mono text-mono-sm text-light-on-surface-variant"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                aria-current={item === safePage ? 'page' : undefined}
                aria-label={`Page ${item}`}
                className={`inline-flex items-center justify-center min-w-9 h-9 px-gutter-xs rounded-md font-mono text-mono-sm tabular-nums transition-colors ${
                  item === safePage
                    ? 'bg-light-primary text-light-on-primary border border-light-primary'
                    : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low'
                }`}
              >
                {item}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          aria-label="Page suivante"
          className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
