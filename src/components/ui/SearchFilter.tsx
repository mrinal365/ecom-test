'use client';

import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { FilterInput } from './Field';

/**
 * Search box for a list's filter row. Applies on Enter or when it loses focus.
 * Render it with `key={value}` so it resets when the URL changes elsewhere
 * (the top bar search, "Clear").
 */
export function SearchFilter({
  id,
  label,
  value,
  placeholder,
  onSearch,
  className = 'flex-1 min-w-[220px]',
}: {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  onSearch: (q: string) => void;
  className?: string;
}) {
  const [text, setText] = useState(value);
  const apply = () => {
    if (text.trim() !== value) onSearch(text.trim());
  };

  return (
    <form
      className={`relative ${className}`}
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
    >
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search className="w-4 h-4 text-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <FilterInput id={id} value={text} onChange={(e) => setText(e.target.value)} onBlur={apply} placeholder={placeholder} className="pl-9" />
    </form>
  );
}
