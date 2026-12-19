'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, ShoppingBag, Star, X } from 'lucide-react';
import { ProductStatusBadge } from '@/components/ui/Badge';
import { LinkButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FilterSelect } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { SearchFilter } from '@/components/ui/SearchFilter';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { useApi } from '@/hooks/useApi';
import { useQueryParams } from '@/hooks/useQueryParams';
import { money, num } from '@/lib/format';
import type { ProductStatus, ProductSummary } from '@/lib/types';
import { listCategories } from '@/services/categoriesService';
import { listProducts, type ProductSort } from '@/services/productsService';

const DEFAULTS = { q: '', status: '', category: '', stock: '', sort: 'newest', page: '1' };

function priceRange(p: ProductSummary) {
  return p.price.min === p.price.max ? money(p.price.min) : `${money(p.price.min)} – ${money(p.price.max)}`;
}

export function ProductsListClient() {
  const router = useRouter();
  const [filters, setFilters] = useQueryParams(DEFAULTS);

  const categories = useApi('categories:flat', () => listCategories());
  const { data, error, isLoading, reload } = useApi(JSON.stringify(filters), () =>
    listProducts({
      q: filters.q || undefined,
      status: (filters.status || undefined) as ProductStatus | undefined,
      category: filters.category || undefined,
      inStock: filters.stock === 'in' ? true : undefined,
      // Search ranks by relevance; otherwise the chosen sort.
      sort: (filters.q && filters.sort === 'newest' ? 'relevance' : filters.sort) as ProductSort,
      page: Number(filters.page) || 1,
      limit: 20,
    }),
  );

  const hasFilters = Boolean(filters.q || filters.status || filters.category || filters.stock);

  return (
    <>
      <PageHeader
        title="Products"
        subtitle="Drafts and archived products are listed here too; customers only ever see active ones."
        actions={
          <LinkButton href="/products/new" icon={<Plus className="w-4 h-4" />}>
            New product
          </LinkButton>
        }
      />

      <Card>
        <div className="flex flex-wrap items-center gap-3 px-5 sm:px-6 py-4 border-b border-line">
          <SearchFilter
            key={filters.q}
            id="products-q"
            label="Search products"
            value={filters.q}
            placeholder="Name, brand or description"
            onSearch={(q) => setFilters({ q })}
          />
          <FilterSelect aria-label="Status" value={filters.status} onChange={(e) => setFilters({ status: e.target.value })}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </FilterSelect>
          <FilterSelect aria-label="Category" value={filters.category} onChange={(e) => setFilters({ category: e.target.value })}>
            <option value="">All categories</option>
            {categories.data?.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.parentId ? '— ' : ''}
                {c.name}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect aria-label="Stock" value={filters.stock} onChange={(e) => setFilters({ stock: e.target.value })}>
            <option value="">Any stock</option>
            <option value="in">In stock only</option>
          </FilterSelect>
          <FilterSelect aria-label="Sort" value={filters.sort} onChange={(e) => setFilters({ sort: e.target.value })}>
            <option value="newest">Newest</option>
            <option value="name_asc">Name A–Z</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="rating">Top rated</option>
          </FilterSelect>
          {hasFilters && (
            <button
              type="button"
              onClick={() => setFilters({ q: '', status: '', category: '', stock: '' })}
              className="h-9 inline-flex items-center gap-1 px-2 text-[13px] text-subtle hover:text-ink cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>

        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !data ? (
          <TableSkeleton cols={6} />
        ) : data.data.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="w-5 h-5" />}
            title={hasFilters ? 'No products match' : 'No products yet'}
            body={hasFilters ? 'Try clearing a filter.' : 'Add the first product to start selling.'}
            action={
              !hasFilters && (
                <LinkButton href="/products/new" icon={<Plus className="w-4 h-4" />}>
                  New product
                </LinkButton>
              )
            }
          />
        ) : (
          <>
            <div className={`overflow-x-auto transition-opacity ${isLoading ? 'opacity-60' : ''}`}>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-medium text-subtle border-b border-line">
                    <th className="px-5 sm:px-6 py-3 font-medium">Product</th>
                    <th className="px-3 py-3 font-medium">Category</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-3 py-3 font-medium text-right">Stock</th>
                    <th className="px-3 py-3 font-medium">Rating</th>
                    <th className="px-5 sm:px-6 py-3 font-medium text-right">Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.data.map((p) => (
                    <tr key={p.id} onClick={() => router.push(`/products/${p.id}`)} className="hover:bg-canvas cursor-pointer transition-colors">
                      <td className="px-5 sm:px-6 py-3">
                        <div className="flex items-center gap-3">
                          {p.thumbnail ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.thumbnail.url} alt="" className="w-11 h-11 rounded-md object-cover border border-line shrink-0 bg-brand-soft" />
                          ) : (
                            <span className="w-11 h-11 rounded-md bg-brand-soft border border-line shrink-0" />
                          )}
                          <div className="min-w-0">
                            <Link
                              href={`/products/${p.id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="font-semibold text-ink hover:text-brand hover:underline line-clamp-1"
                            >
                              {p.name}
                            </Link>
                            <div className="text-xs text-subtle flex items-center gap-1.5">
                              {p.brand ?? 'No brand'} · {p.variantCount} {p.variantCount === 1 ? 'variant' : 'variants'}
                              {p.isFeatured && (
                                <span className="inline-flex items-center gap-0.5 text-accent">
                                  <Star className="w-3 h-3 fill-current" /> Featured
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-muted">{p.category?.name ?? '—'}</td>
                      <td className="px-3 py-3">
                        <ProductStatusBadge status={p.status} />
                      </td>
                      <td className="px-3 py-3 text-right tnum">
                        {p.totalStock === 0 ? (
                          <span className="text-[13px] text-danger">Sold out</span>
                        ) : (
                          <span className={p.totalStock <= 5 ? 'text-accent font-medium' : 'text-ink'}>{num(p.totalStock)}</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-xs text-muted tnum">
                        {p.rating.count ? `★ ${p.rating.average.toFixed(1)} (${p.rating.count})` : '—'}
                      </td>
                      <td className="px-5 sm:px-6 py-3 text-right font-semibold text-brand tnum whitespace-nowrap">{priceRange(p)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={data.meta} onPage={(p) => setFilters({ page: String(p) })} noun="products" />
          </>
        )}
      </Card>
    </>
  );
}
