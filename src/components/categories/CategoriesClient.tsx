'use client';

import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { FolderTree, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SelectField, TextAreaField, TextField, Toggle } from '@/components/ui/Field';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { categoryOptions } from '@/components/products/ProductDetailsFields';
import { useApi } from '@/hooks/useApi';
import { num } from '@/lib/format';
import type { Category } from '@/lib/types';
import { DomainError, errorMessage } from '@/lib/errors';
import { createCategory, deleteCategory, listCategories, updateCategory } from '@/services/categoriesService';

/** All ids under a category, so it cannot be moved inside its own subtree. */
function descendants(all: Category[], id: string): Set<string> {
  const out = new Set<string>([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const c of all) {
      if (c.parentId && out.has(c.parentId) && !out.has(c.id)) {
        out.add(c.id);
        grew = true;
      }
    }
  }
  return out;
}

function CategoryDialog({
  category,
  all,
  defaultParent,
  onClose,
  onSaved,
}: {
  category: Category | null;
  all: Category[];
  defaultParent: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(category?.name ?? '');
  const [slug, setSlug] = useState(category?.slug ?? '');
  const [description, setDescription] = useState(category?.description ?? '');
  const [imageUrl, setImageUrl] = useState(category?.imageUrl ?? '');
  const [parentId, setParentId] = useState(category?.parentId ?? defaultParent);
  const [sortOrder, setSortOrder] = useState(String(category?.sortOrder ?? 0));
  const [isActive, setActive] = useState(category?.isActive ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const blocked = category ? descendants(all, category.id) : new Set<string>();
  const parents = categoryOptions(all).filter((c) => !blocked.has(c.id));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    const body = {
      name: name.trim(),
      slug: slug.trim() || undefined,
      description: description.trim() || null,
      imageUrl: imageUrl.trim() || null,
      parentId: parentId || null,
      sortOrder: Number.parseInt(sortOrder, 10) || 0,
      isActive,
    };
    try {
      if (category) await updateCategory(category.id, body);
      else await createCategory(body);
      toast.success(category ? 'Category saved' : `${body.name} created`);
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof DomainError && err.code === 'VALIDATION_ERROR') setErrors(err.fieldErrors);
      else if (err instanceof DomainError && err.status === 409) setErrors({ slug: err.message });
      else toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={category ? `Edit ${category.name}` : 'New category'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="category-form" isLoading={saving} disabled={name.trim().length < 2}>
            {category ? 'Save category' : 'Create category'}
          </Button>
        </>
      }
    >
      <form id="category-form" onSubmit={submit} noValidate className="grid sm:grid-cols-2 gap-4">
        <TextField label="Name" required value={name} maxLength={100} onChange={(e) => setName(e.target.value)} error={errors.name} placeholder="e.g. Crochet Bouquets" />
        <TextField
          label="URL slug"
          value={slug}
          onChange={(e) => setSlug(e.target.value.toLowerCase())}
          error={errors.slug}
          placeholder="made from the name if empty"
        />
        <SelectField label="Parent" value={parentId} onChange={(e) => setParentId(e.target.value)} error={errors.parentId}>
          <option value="">None (top level)</option>
          {parents.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Sort order"
          type="number"
          min={0}
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          error={errors.sortOrder}
          hint="Lower numbers come first."
        />
        <TextField
          label="Image URL"
          type="url"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          error={errors.imageUrl}
          placeholder="https://…"
          className="sm:col-span-2"
        />
        <TextAreaField
          label="Description"
          value={description}
          maxLength={1000}
          onChange={(e) => setDescription(e.target.value)}
          error={errors.description}
          className="sm:col-span-2"
          rows={3}
        />
        <div className="sm:col-span-2">
          <Toggle checked={isActive} onChange={setActive} label="Visible on the storefront" description="Hidden categories keep their products but drop out of menus." />
        </div>
      </form>
    </Modal>
  );
}

function Row({
  category,
  depth,
  onEdit,
  onAddChild,
  onDelete,
}: {
  category: Category;
  depth: number;
  onEdit: (c: Category) => void;
  onAddChild: (c: Category) => void;
  onDelete: (c: Category) => void;
}) {
  return (
    <>
      <li className="flex items-center gap-3 px-5 sm:px-6 py-3 hover:bg-canvas">
        <div className="flex-1 min-w-0 flex items-center gap-3" style={{ paddingLeft: depth * 24 }}>
          {depth > 0 && <span className="w-3 h-3 border-l-2 border-b-2 border-line-strong rounded-bl -mt-2 shrink-0" aria-hidden />}
          {category.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={category.imageUrl} alt="" className="w-9 h-9 rounded-lg object-cover border border-line shrink-0" />
          ) : (
            <span className="w-9 h-9 rounded-md bg-line-soft text-subtle flex items-center justify-center shrink-0">
              <FolderTree className="w-4 h-4" />
            </span>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-ink truncate">{category.name}</span>
              {!category.isActive && <Badge tone={'neutral'}>Hidden</Badge>}
            </div>
            <div className="text-xs text-subtle font-mono truncate">/{category.slug}</div>
          </div>
        </div>
        <span className="text-xs text-muted tnum whitespace-nowrap w-24 text-right">
          {num(category.productCount)} {category.productCount === 1 ? 'product' : 'products'}
        </span>
        <div className="flex gap-1">
          <button type="button" onClick={() => onAddChild(category)} title="Add sub-category" aria-label={`Add sub-category to ${category.name}`} className="p-2 rounded-lg text-brand hover:bg-brand-soft cursor-pointer">
            <Plus className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => onEdit(category)} title="Edit" aria-label={`Edit ${category.name}`} className="p-2 rounded-lg text-brand hover:bg-brand-soft cursor-pointer">
            <Pencil className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => onDelete(category)} title="Delete" aria-label={`Delete ${category.name}`} className="p-2 rounded-lg text-danger hover:bg-danger-soft cursor-pointer">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </li>
      {category.children?.map((child) => (
        <Row key={child.id} category={child} depth={depth + 1} onEdit={onEdit} onAddChild={onAddChild} onDelete={onDelete} />
      ))}
    </>
  );
}

export function CategoriesClient() {
  const tree = useApi('categories:tree', () => listCategories({ tree: true }));
  const flat = useApi('categories:flat', () => listCategories());
  const [dialog, setDialog] = useState<{ category: Category | null; parent: string } | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);

  const reloadAll = () => {
    tree.reload();
    flat.reload();
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteCategory(deleting.id);
      toast.success(`${deleting.name} deleted`);
      setDeleting(null);
      reloadAll();
    } catch (err) {
      toast.error(err instanceof DomainError && err.code === 'CATEGORY_IN_USE' ? 'Move or remove its sub-categories and products first.' : errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Categories"
        subtitle="How the storefront groups products. Sub-categories nest under a parent."
        actions={
          <Button icon={<Plus className="w-4 h-4" />} onClick={() => setDialog({ category: null, parent: '' })}>
            New category
          </Button>
        }
      />

      <Card>
        {tree.error ? (
          <ErrorState error={tree.error} onRetry={tree.reload} />
        ) : !tree.data ? (
          <TableSkeleton cols={3} />
        ) : tree.data.length === 0 ? (
          <EmptyState icon={<FolderTree className="w-5 h-5" />} title="No categories yet" body="Create one to start organising products." />
        ) : (
          <ul className="divide-y divide-line">
            {tree.data.map((c) => (
              <Row
                key={c.id}
                category={c}
                depth={0}
                onEdit={(cat) => setDialog({ category: cat, parent: cat.parentId ?? '' })}
                onAddChild={(cat) => setDialog({ category: null, parent: cat.id })}
                onDelete={(cat) => {
                  const children = cat.children?.length ?? 0;
                  if (cat.productCount > 0 || children > 0) {
                    toast.info(
                      `${cat.name} still has ${[
                        cat.productCount && `${cat.productCount} products`,
                        children && `${children} sub-categories`,
                      ]
                        .filter(Boolean)
                        .join(' and ')}. Move them first, or hide the category instead.`,
                    );
                  } else {
                    setDeleting(cat);
                  }
                }}
              />
            ))}
          </ul>
        )}
      </Card>

      {dialog && flat.data && (
        <CategoryDialog
          key={dialog.category?.id ?? `new-${dialog.parent}`}
          category={dialog.category}
          all={flat.data}
          defaultParent={dialog.parent}
          onClose={() => setDialog(null)}
          onSaved={reloadAll}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        isLoading={busy}
        title={`Delete ${deleting?.name ?? 'category'}?`}
        confirmLabel="Delete category"
        body="This removes the empty category for good."
      />
    </>
  );
}
