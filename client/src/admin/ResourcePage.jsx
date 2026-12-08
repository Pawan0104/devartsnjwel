import React, {
  useEffect, useMemo, useState,
} from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  AlertTriangle, Check, Eye, Package, Pencil, Plus, Search, Trash2, Upload, X,
} from 'lucide-react';
import { adminApi } from '../api/endpoints.js';
import { toast } from '../store/uiSlice.js';
import { cx, errorMessage, formatMoney, truncate } from '../utils/format.js';
import {
  Badge, Button, Checkbox, EmptyState, Field, Input, Modal, Pagination,
  Select, Skeleton, Spinner, Textarea,
} from '../components/ui.jsx';
import { SEO } from '../components/SEO.jsx';
import { resourceFields, resourceGroups } from './resourceConfig.js';

const HARD_DELETE_RESOURCES = new Set(['categories', 'banners', 'coupons', 'content']);
const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'];
const JSON_ARRAY_KEYS = new Set([
  'categoryIds', 'collectionIds', 'gemstoneIds', 'metalIds', 'occasion', 'tags',
  'images', 'productIds', 'attributes', 'values', 'permissions', 'blocks', 'appliesToIds',
]);

const allResources = resourceGroups.flatMap((group) => group.items);

const statusTone = (status) => {
  if (['active', 'approved', 'delivered', 'paid', 'captured', 'completed'].includes(status)) return 'green';
  if (['inactive', 'cancelled', 'returned', 'failed', 'refunded', 'rejected'].includes(status)) return 'dark';
  return 'gold';
};

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

function tryParseJson(text) {
  if (text === '' || text === undefined || text === null) return { ok: true, empty: true, value: undefined };
  try { return { ok: true, empty: false, value: JSON.parse(text) }; } catch { return { ok: false, empty: false, value: undefined }; }
}

const jsonDefaultFor = (key) => (JSON_ARRAY_KEYS.has(key) ? [] : {});

function toInputValue(field, value, resource, _editing) {
  if (field.type === 'date') return value ? String(value).slice(0, 10) : '';
  if (field.type === 'json') return value === undefined || value === null ? '' : JSON.stringify(value, null, 2);
  if (resource === 'admins' && field.key === 'permissions') return Array.isArray(value) ? value.join(', ') : (value || '');
  if (field.type === 'boolean') return Boolean(value);
  return value === undefined || value === null ? '' : value;
}

function initialValues(fields, resource, editing, record) {
  const values = {};
  fields.forEach((field) => {
    const raw = record ? record[field.key] : undefined;
    values[field.key] = toInputValue(field, raw, resource, editing);
    if (!record) {
      if (field.type === 'boolean') values[field.key] = field.key === 'isActive';
      if (field.type === 'select' && field.options?.length) values[field.key] = field.options[0];
    }
  });
  return values;
}

function validateForm(fields, values, resource, editing) {
  const errors = {};
  fields.forEach((field) => {
    if (editing && (field.readOnly || field.type === 'password')) return;
    const value = values[field.key];
    if (field.required && (value === '' || value === undefined || value === null)) errors[field.key] = `${field.label} is required.`;
    if (field.type === 'json' && value && !tryParseJson(value).ok) errors[field.key] = 'Enter valid JSON.';
    if (field.type === 'number' && value !== '' && value !== undefined && !Number.isFinite(Number(value))) errors[field.key] = 'Enter a valid number.';
  });
  if (resource === 'users' && !editing && !String(values.password || '').trim()) {
    errors.password = 'Set a temporary password for the new user.';
  }
  return errors;
}

function buildPayload(fields, values, resource, editing) {
  const payload = {};
  fields.forEach((field) => {
    if (editing && (field.readOnly || field.type === 'password')) return;
    let { value } = values;
    if (field.type === 'json') {
      const parsed = tryParseJson(value);
      if (parsed.empty) {
        if (!editing) payload[field.key] = jsonDefaultFor(field.key);
      } else if (parsed.ok) payload[field.key] = parsed.value;
      return;
    }
    if (resource === 'admins' && field.key === 'permissions') {
      payload[field.key] = String(value || '').split(/[,\n]/).map((part) => part.trim()).filter(Boolean);
      return;
    }
    if (field.type === 'date') {
      if (value !== '' && value !== undefined) payload[field.key] = value;
      return;
    }
    if (field.type === 'number') {
      if (value !== '' && value !== undefined && Number.isFinite(Number(value))) payload[field.key] = Number(value);
      return;
    }
    if (field.type === 'boolean') {
      payload[field.key] = Boolean(value);
      return;
    }
    payload[field.key] = typeof value === 'string' ? value.trim() : value;
  });
  return payload;
}

function ImagesEditor({ value, onChange, onUpload, uploadKey }) {
  const parsed = tryParseJson(value);
  const images = parsed.ok && Array.isArray(parsed.value) ? parsed.value : [];
  const write = (next) => onChange(JSON.stringify(next, null, 2));

  if (!parsed.ok || (!parsed.empty && !Array.isArray(parsed.value))) {
    return (
      <div>
        <p className="mb-2 text-xs text-red-600">Enter a JSON array of image objects.</p>
        <Textarea rows={8} value={value || ''} onChange={(event) => onChange(event.target.value)} className="font-mono text-xs" spellCheck={false} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {images.map((image, index) => (
        <div key={index} className="border border-line bg-ivory/40 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={`Image ${index + 1} URL`}>
              <Input value={image?.url || ''} onChange={(event) => write(images.map((item, i) => (i === index ? { ...item, url: event.target.value } : item)))} placeholder="https://… or /uploads/…" />
            </Field>
            <Field label="Alt text">
              <Input value={image?.alt || ''} onChange={(event) => write(images.map((item, i) => (i === index ? { ...item, alt: event.target.value } : item)))} placeholder="Describe the piece" />
            </Field>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <Checkbox label="Primary image" checked={Boolean(image?.isPrimary)} onChange={(event) => write(images.map((item, i) => (i === index ? { ...item, isPrimary: event.target.checked } : item)))} />
            <label className="inline-flex cursor-pointer items-center gap-2 border border-line bg-white px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] hover:border-gold">
              {uploadKey === 'images' ? <Spinner small /> : <Upload className="h-3.5 w-3.5" />}
              Upload
              <input type="file" accept="image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) onUpload('images', file, index); event.target.value = ''; }} />
            </label>
            <button type="button" onClick={() => write(images.filter((_, i) => i !== index))} className="text-xs text-red-600 hover:underline">Remove</button>
            {image?.url && <img src={image.url} alt="" className="ml-auto h-14 w-16 border border-line object-cover" />}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => write([...images, { url: '', alt: '', isPrimary: images.length === 0 }])} className="border border-ink px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] hover:bg-ink hover:text-white">Add image</button>
        <details className="text-xs text-muted">
          <summary className="cursor-pointer hover:text-gold-dark">Edit raw JSON</summary>
          <div className="mt-3">
            <Textarea rows={8} value={value || '[]'} onChange={(event) => onChange(event.target.value)} className="font-mono text-xs" spellCheck={false} />
          </div>
        </details>
      </div>
    </div>
  );
}

function ResourceField({
  field, value, onChange, resource, editing, record, users, uploadKey, onUpload, error,
}) {
  const inputId = `admin-field-${field.key}`;

  if (editing && field.readOnly) {
    return (
      <div>
        <span className="label">{field.label}</span>
        <div className="border border-line bg-ivory/60 px-4 py-3 text-sm text-muted">{String(value || '—')} <span className="ml-2 text-[10px] uppercase tracking-[0.14em]">read only</span></div>
      </div>
    );
  }

  if (field.type === 'boolean') {
    return (
      <div className="border border-line bg-ivory/40 px-4 py-3">
        <Checkbox id={inputId} label={field.label} checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)} />
        {field.help && <p className="mt-2 pl-7 text-xs text-muted">{field.help}</p>}
        {error && <p className="mt-2 pl-7 text-xs text-red-600">{error}</p>}
      </div>
    );
  }

  if (field.type === 'select') {
    let options = field.options || [];
    if (resource === 'admins' && field.key === 'userId') {
      options = users.map((user) => ({ value: user._id, label: `${user.name || 'Unnamed'} — ${user.email || ''}` }));
      if (editing && record?.userId && !users.some((user) => user._id === record.userId)) {
        options = [{ value: record.userId, label: String(record.userId) }, ...options];
      }
    }
    return (
      <Field label={field.label} required={field.required} hint={field.help} error={error}>
        <Select id={inputId} value={value ?? ''} onChange={(event) => onChange(event.target.value)}>
          <option value="">Select…</option>
          {options.map((option) => {
            const optionValue = typeof option === 'string' ? option : option.value;
            const optionLabel = typeof option === 'string' ? option.replace(/-/g, ' ') : option.label;
            return <option key={optionValue} value={optionValue}>{optionLabel}</option>;
          })}
        </Select>
      </Field>
    );
  }

  if (field.type === 'textarea') {
    return (
      <Field label={field.label} required={field.required} hint={field.help} error={error}>
        <Textarea id={inputId} rows={4} value={value ?? ''} onChange={(event) => onChange(event.target.value)} />
      </Field>
    );
  }

  if (field.type === 'password') {
    return (
      <Field label={field.label} required={field.required} hint={field.help} error={error}>
        <Input id={inputId} type="password" autoComplete="new-password" value={value ?? ''} onChange={(event) => onChange(event.target.value)} />
      </Field>
    );
  }

  if (field.type === 'number') {
    return (
      <Field label={field.label} required={field.required} hint={field.help} error={error}>
        <Input id={inputId} type="number" step={1} value={value ?? ''} onChange={(event) => onChange(event.target.value)} />
      </Field>
    );
  }

  if (field.type === 'color') {
    const hex = typeof value === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim()) ? value.trim() : '#D8BD8A';
    return (
      <Field label={field.label} required={field.required} hint={field.help} error={error}>
        <div className="flex items-center gap-3">
          <input
            id={inputId}
            type="color"
            value={hex}
            onChange={(event) => onChange(event.target.value)}
            className="h-11 w-14 cursor-pointer border border-line bg-white p-1"
            aria-label={`${field.label} picker`}
          />
          <Input
            value={value ?? ''}
            onChange={(event) => onChange(event.target.value)}
            placeholder="#D8BD8A"
            className="font-mono"
          />
        </div>
      </Field>
    );
  }

  if (field.type === 'date') {
    return (
      <Field label={field.label} required={field.required} hint={field.help} error={error}>
        <Input id={inputId} type="date" value={value ?? ''} onChange={(event) => onChange(event.target.value)} />
      </Field>
    );
  }

  if (field.type === 'image') {
    const folder = resource === 'banners' ? 'banners' : 'products';
    return (
      <Field label={field.label} required={field.required} hint={field.help || `Uploads to the ${folder} folder.`} error={error}>
        <div className="space-y-3">
          <Input id={inputId} value={value ?? ''} onChange={(event) => onChange(event.target.value)} placeholder="Paste an image URL" />
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 border border-line bg-white px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] hover:border-gold">
              {uploadKey === field.key ? <Spinner small /> : <Upload className="h-3.5 w-3.5" />}
              Upload image
              <input type="file" accept="image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) onUpload(field.key, file); event.target.value = ''; }} />
            </label>
            {value && <a href={value} target="_blank" rel="noreferrer" className="text-xs text-gold-dark hover:underline">Open image</a>}
          </div>
          {value && <img src={value} alt="Preview" className="h-28 w-40 border border-line object-cover" />}
        </div>
      </Field>
    );
  }

  if (field.type === 'json') {
    if (field.key === 'images') {
      return (
        <Field label={field.label} required={field.required} hint={field.help} error={error}>
          <ImagesEditor value={value || ''} onChange={onChange} onUpload={onUpload} uploadKey={uploadKey} />
        </Field>
      );
    }
    return (
      <Field label={field.label} required={field.required} hint={field.help} error={error}>
        <Textarea
          id={inputId}
          rows={['values', 'blocks', 'customization', 'rawEvent'].includes(field.key) ? 10 : 5}
          value={value ?? ''}
          onChange={(event) => onChange(event.target.value)}
          className="font-mono text-xs"
          spellCheck={false}
        />
      </Field>
    );
  }

  return (
    <Field label={field.label} required={field.required} hint={field.help} error={error}>
      <Input id={inputId} value={value ?? ''} onChange={(event) => onChange(event.target.value)} />
    </Field>
  );
}

function DetailValue({ field, item, resource, usersById }) {
  let value = item?.[field.key];
  if (resource === 'admins' && field.key === 'userId' && usersById[value]) value = usersById[value];
  if (value === undefined || value === null || value === '') return <span className="text-muted/60">—</span>;
  if (field.type === 'boolean') return <Badge tone={value ? 'green' : 'light'}>{value ? 'Yes' : 'No'}</Badge>;
  if (field.type === 'select' || field.key === 'status') return <Badge tone={statusTone(String(value))}>{String(value).replace(/-/g, ' ')}</Badge>;
  if (field.type === 'date') return formatDate(value);
  if (/Minor$/.test(field.key)) return formatMoney(value, item?.currency);
  if (field.type === 'image') return <a href={value} target="_blank" rel="noreferrer" className="break-all text-xs text-gold-dark underline">{value}</a>;
  if (field.type === 'json') return <pre className="max-h-60 overflow-auto bg-ivory p-3 text-xs leading-6">{JSON.stringify(value, null, 2)}</pre>;
  return <span className="break-words text-sm">{String(value)}</span>;
}

function displayCell(row, field, resource, usersById) {
  let value = row[field.key];
  if (resource === 'admins' && field.key === 'userId' && usersById[value]) value = usersById[value];
  if (value === undefined || value === null || value === '') return <span className="text-muted/60">—</span>;
  if (field.type === 'boolean') return <Badge tone={value ? 'green' : 'light'}>{value ? 'Yes' : 'No'}</Badge>;
  if (field.type === 'select' || field.key === 'status') return <Badge tone={statusTone(String(value))}>{String(value).replace(/-/g, ' ')}</Badge>;
  if (field.type === 'date') return formatDate(value);
  if (/Minor$/.test(field.key)) return formatMoney(value, row.currency);
  if (field.type === 'json') {
    if (Array.isArray(value)) return <span className="text-xs">{value.length} {value.length === 1 ? 'item' : 'items'}</span>;
    return <span className="font-mono text-xs">{truncate(JSON.stringify(value), 60)}</span>;
  }
  return truncate(String(value), 90);
}

export default function ResourcePage() {
  const { resource } = useParams();
  const dispatch = useDispatch();
  const fields = resourceFields[resource] || [];
  const resourceMeta = allResources.find((item) => item.key === resource);
  const isReadOnly = fields.length > 0 && fields.every((field) => field.readOnly);
  const canEdit = !isReadOnly;
  const canHardDelete = HARD_DELETE_RESOURCES.has(resource);
  const hasActiveField = fields.some((field) => field.key === 'isActive');
  const statusField = fields.find((field) => field.key === 'status' && field.options?.length);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [users, setUsers] = useState([]);

  const [editor, setEditor] = useState(null);
  const [form, setForm] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploadKey, setUploadKey] = useState(null);
  const [busyRow, setBusyRow] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [hardDelete, setHardDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [detail, setDetail] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [orderForm, setOrderForm] = useState({ status: '', provider: '', awb: '', url: '', note: '' });
  const [orderSaving, setOrderSaving] = useState(false);
  const [returnNotes, setReturnNotes] = useState('');
  const [returnBusy, setReturnBusy] = useState(false);

  const refetch = () => setReloadKey((key) => key + 1);
  const usersById = useMemo(() => Object.fromEntries(users.map((user) => [user._id, `${user.name || 'Unnamed'} (${user.email || 'no email'})`])), [users]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!fields.length) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    const params = { page, limit: 20, sort, order };
    if (search) params.q = search;
    if (activeFilter) params.isActive = activeFilter;
    if (statusFilter) params.status = statusFilter;
    adminApi.list(resource, params).then((result) => {
      if (!active) return;
      setItems(Array.isArray(result) ? result : []);
      setLoading(false);
    }).catch((err) => {
      if (!active) return;
      setItems([]);
      setError(errorMessage(err));
      setLoading(false);
    });
    return () => { active = false; };
  }, [resource, fields.length, page, search, activeFilter, statusFilter, sort, order, reloadKey]);

  useEffect(() => {
    if (resource !== 'admins') return undefined;
    let active = true;
    adminApi.list('users', { limit: 100, sort: 'name', order: 'asc' }).then((result) => {
      if (active) setUsers(Array.isArray(result) ? result : []);
    }).catch(() => { if (active) setUsers([]); });
    return () => { active = false; };
  }, [resource, reloadKey]);

  useEffect(() => {
    if (!detail || !['orders', 'returns'].includes(detail.resource) || !detail.id) return undefined;
    let active = true;
    setDetailLoading(true);
    adminApi.get(detail.resource, detail.id).then((result) => {
      if (!active) return;
      setDetailData(result || detail.record);
      setDetailLoading(false);
    }).catch((err) => {
      if (!active) return;
      dispatch(toast({ type: 'error', message: errorMessage(err) }));
      setDetailLoading(false);
    });
    return () => { active = false; };
  }, [detail?.resource, detail?.id]);

  useEffect(() => {
    if (detail?.resource !== 'orders' || !detailData) return;
    setOrderForm({
      status: detailData.status || '',
      provider: detailData.tracking?.provider || '',
      awb: detailData.tracking?.awb || '',
      url: detailData.tracking?.url || '',
      note: '',
    });
  }, [detail?.resource, detailData]);

  const columns = useMemo(() => {
    const preferred = fields
      .filter((field) => ['text', 'number', 'select', 'date', 'boolean'].includes(field.type)
        && !['description', 'story', 'body', 'details', 'notes', 'subtitle', 'userAgent'].includes(field.key))
      .slice(0, 5);
    if (statusField && !preferred.some((field) => field.key === 'status')) preferred.push(statusField);
    return preferred.length ? preferred : fields.slice(0, 1);
  }, [fields, statusField]);

  const sortableFields = useMemo(() => [
    { value: 'createdAt', label: 'Created at' },
    { value: 'updatedAt', label: 'Updated at' },
    ...fields.filter((field) => ['text', 'number', 'date', 'select'].includes(field.type)).map((field) => ({ value: field.key, label: field.label })),
  ], [fields]);

  const meta = items.meta || {};
  const totalPages = Math.max(1, Number(meta.totalPages) || 1);

  if (!fields.length) {
    return (
      <div>
        <SEO title="Unknown resource" path={`/admin/${resource}`} noindex />
        <div className="surface">
          <EmptyState
            icon={AlertTriangle}
            title="Unknown admin resource"
            description={`There is no resource called “${resource}” in this studio.`}
            action={<Link to="/admin" className="btn-primary">Back to dashboard</Link>}
          />
        </div>
      </div>
    );
  }

  const openEditor = (record = null) => {
    setEditor({ record });
    setForm(initialValues(fields, resource, Boolean(record), record));
    setFormErrors({});
    setUploadKey(null);
  };

  const closeEditor = () => { setEditor(null); setForm({}); setFormErrors({}); setUploadKey(null); };

  const uploadImage = async (fieldKey, file, index) => {
    setUploadKey(fieldKey);
    try {
      const result = await adminApi.upload(file, resource === 'banners' ? 'banners' : 'products');
      const url = result?.url;
      if (!url) throw new Error('Upload did not return an image URL.');
      if (fieldKey === 'images' && index !== undefined) {
        const parsed = tryParseJson(form.images || '[]');
        const current = parsed.ok && Array.isArray(parsed.value) ? parsed.value : [];
        const next = [...current];
        next[index] = { ...(next[index] || {}), url, ...(result.publicId ? { publicId: result.publicId } : {}) };
        setForm((values) => ({ ...values, images: JSON.stringify(next, null, 2) }));
      } else {
        setForm((values) => ({ ...values, [fieldKey]: url }));
      }
      dispatch(toast({ message: 'Image uploaded.' }));
    } catch (err) {
      dispatch(toast({ type: 'error', message: errorMessage(err) }));
    } finally {
      setUploadKey(null);
    }
  };

  const saveEditor = async (event) => {
    event.preventDefault();
    const editing = Boolean(editor.record);
    const found = validateForm(fields, form, resource, editing);
    if (Object.keys(found).length) {
      setFormErrors(found);
      dispatch(toast({ type: 'error', message: 'Please correct the highlighted fields.' }));
      return;
    }
    const payload = buildPayload(fields, form, resource, editing);
    setSaving(true);
    try {
      if (editing) await adminApi.update(resource, editor.record._id, payload);
      else await adminApi.create(resource, payload);
      dispatch(toast({ message: editing ? `${resourceMeta?.name || 'Record'} updated.` : `${resourceMeta?.name || 'Record'} created.` }));
      closeEditor();
      refetch();
    } catch (err) {
      dispatch(toast({ type: 'error', message: errorMessage(err) }));
    } finally {
      setSaving(false);
    }
  };

  const openDetail = (record) => {
    setDetail({ resource, id: record._id, record });
    setDetailData(record);
    setDetailLoading(false);
    setReturnNotes('');
  };

  const closeDetail = () => { setDetail(null); setDetailData(null); setDetailLoading(false); };

  const quickReviewStatus = async (record, status) => {
    setBusyRow(record._id);
    try {
      await adminApi.update('reviews', record._id, { status });
      dispatch(toast({ message: `Review ${status}.` }));
      refetch();
    } catch (err) {
      dispatch(toast({ type: 'error', message: errorMessage(err) }));
    } finally {
      setBusyRow(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.remove(resource, deleteTarget._id, canHardDelete && hardDelete);
      dispatch(toast({ message: canHardDelete && hardDelete ? 'Record deleted permanently.' : 'Record removed.' }));
      setDeleteTarget(null);
      setHardDelete(false);
      refetch();
    } catch (err) {
      dispatch(toast({ type: 'error', message: errorMessage(err) }));
    } finally {
      setDeleting(false);
    }
  };

  const saveOrder = async (event) => {
    event.preventDefault();
    if (!detail) return;
    const original = detailData || detail.record || {};
    const patch = {};
    if (orderForm.status && orderForm.status !== original.status) {
      patch.status = orderForm.status;
      if (orderForm.note.trim()) patch.note = orderForm.note.trim();
    }
    const tracking = {};
    if (orderForm.provider !== (original.tracking?.provider || '')) tracking.provider = orderForm.provider;
    if (orderForm.awb !== (original.tracking?.awb || '')) tracking.awb = orderForm.awb;
    if (orderForm.url !== (original.tracking?.url || '')) tracking.url = orderForm.url;
    if (Object.keys(tracking).length) patch.tracking = tracking;
    if (!Object.keys(patch).length) {
      dispatch(toast({ type: 'info', message: 'No order changes to save.' }));
      return;
    }
    setOrderSaving(true);
    try {
      const updated = await adminApi.updateOrder(detail.id, patch);
      setDetailData(updated || original);
      dispatch(toast({ message: 'Order updated.' }));
      refetch();
    } catch (err) {
      dispatch(toast({ type: 'error', message: errorMessage(err) }));
    } finally {
      setOrderSaving(false);
    }
  };

  const decideReturn = async (status) => {
    if (!detail) return;
    setReturnBusy(true);
    try {
      const updated = await adminApi.decideReturn(detail.id, { status, notes: returnNotes.trim() });
      setDetailData(updated || detail.record);
      dispatch(toast({ message: `Return ${status}.` }));
      refetch();
    } catch (err) {
      dispatch(toast({ type: 'error', message: errorMessage(err) }));
    } finally {
      setReturnBusy(false);
    }
  };

  const title = resourceMeta?.name || resource;
  const detailRecord = detailData || detail?.record;
  const detailTitle = detail?.resource === 'orders'
    ? `Order ${detailRecord?.orderNumber || ''}`.trim()
    : detail?.resource === 'returns'
      ? `Return ${String(detailRecord?._id || '').slice(-8)}`
      : `${title} details`;

  return (
    <div>
      <SEO title={title} path={`/admin/${resource}`} noindex />
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-7">
        <div>
          <p className="eyebrow mb-2">Manage</p>
          <h1 className="text-3xl sm:text-4xl">{title}</h1>
          <p className="mt-2 text-sm text-muted">
            {isReadOnly ? 'System records are read-only; use the detail view for supported actions.' : `Create, edit and organise ${title.toLowerCase()} in one place.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={refetch}>Refresh</Button>
          {canEdit && <Button onClick={() => openEditor()}><Plus className="h-4 w-4" /> New {title.replace(/s$/, '')}</Button>}
        </div>
      </div>

      <section className="surface mt-8 overflow-hidden" aria-label={`${title} list`}>
        <div className="grid gap-4 border-b border-line p-5 sm:grid-cols-2 lg:grid-cols-[minmax(200px,1fr)_auto_auto_auto_auto]">
          <div className="relative">
            <label className="sr-only" htmlFor="resource-search">Search {title}</label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input id="resource-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${title.toLowerCase()}…`} className="pl-10" />
          </div>
          {hasActiveField && (
            <Select aria-label="Filter by availability" value={activeFilter} onChange={(event) => { setActiveFilter(event.target.value); setPage(1); }}>
              <option value="">All availability</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </Select>
          )}
          {statusField && (
            <Select aria-label="Filter by status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              {statusField.options.map((option) => <option key={option} value={option}>{option.replace(/-/g, ' ')}</option>)}
            </Select>
          )}
          <Select aria-label="Sort field" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>
            {sortableFields.map((option) => <option key={option.value} value={option.value}>Sort: {option.label}</option>)}
          </Select>
          <Select aria-label="Sort direction" value={order} onChange={(event) => { setOrder(event.target.value); setPage(1); }}>
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </Select>
        </div>

        {loading ? (
          <div className="space-y-3 p-6">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
        ) : error ? (
          <EmptyState icon={AlertTriangle} title={`${title} unavailable`} description={error} action={<Button variant="outline" onClick={refetch}>Try again</Button>} />
        ) : !items.length ? (
          <EmptyState
            icon={Package}
            title={`No ${title.toLowerCase()} found`}
            description={search || activeFilter || statusFilter ? 'Try changing your filters or search term.' : 'Add the first record to get started.'}
            action={canEdit && !search && !activeFilter && !statusFilter ? <Button onClick={() => openEditor()}>Create one</Button> : undefined}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-ivory/60 text-[10px] uppercase tracking-[0.16em] text-muted">
                    {columns.map((field) => <th key={field.key} className="px-5 py-3 font-semibold">{field.label}</th>)}
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {items.map((row) => (
                    <tr key={row._id} onClick={() => openDetail(row)} className="cursor-pointer transition hover:bg-ivory/70">
                      {columns.map((field) => (
                        <td key={field.key} className="max-w-[240px] px-5 py-4 align-middle">{displayCell(row, field, resource, usersById)}</td>
                      ))}
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1">
                          <button type="button" aria-label="View details" title="View details" onClick={(event) => { event.stopPropagation(); openDetail(row); }} className="grid h-8 w-8 place-items-center text-muted hover:bg-ivory hover:text-gold-dark"><Eye className="h-4 w-4" /></button>
                          {canEdit && (
                            <button type="button" aria-label="Edit record" title="Edit" onClick={(event) => { event.stopPropagation(); openEditor(row); }} className="grid h-8 w-8 place-items-center text-muted hover:bg-ivory hover:text-gold-dark"><Pencil className="h-4 w-4" /></button>
                          )}
                          {resource === 'reviews' && (
                            <>
                              <button type="button" aria-label="Approve review" title="Approve" disabled={busyRow === row._id || row.status === 'approved'} onClick={(event) => { event.stopPropagation(); quickReviewStatus(row, 'approved'); }} className="grid h-8 w-8 place-items-center text-muted hover:bg-ivory hover:text-forest disabled:opacity-30"><Check className="h-4 w-4" /></button>
                              <button type="button" aria-label="Reject review" title="Reject" disabled={busyRow === row._id || row.status === 'rejected'} onClick={(event) => { event.stopPropagation(); quickReviewStatus(row, 'rejected'); }} className="grid h-8 w-8 place-items-center text-muted hover:bg-ivory hover:text-red-600 disabled:opacity-30"><X className="h-4 w-4" /></button>
                            </>
                          )}
                          {canEdit && (
                            <button type="button" aria-label="Remove record" title="Remove" onClick={(event) => { event.stopPropagation(); setDeleteTarget(row); setHardDelete(false); }} className="grid h-8 w-8 place-items-center text-muted hover:bg-ivory hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-line px-6 py-4 text-xs text-muted">
              {meta.total !== undefined ? `${meta.total} record${meta.total === 1 ? '' : 's'}` : `${items.length} records`}
              {meta.page ? ` · page ${meta.page} of ${totalPages}` : ''}
            </div>
          </>
        )}
      </section>
      {!loading && !error && items.length > 0 && <Pagination page={Number(meta.page) || page} totalPages={totalPages} onChange={setPage} />}

      {/* Create / edit */}
      <Modal open={Boolean(editor)} onClose={closeEditor} title={editor?.record ? `Edit ${title.replace(/s$/, '')}` : `New ${title.replace(/s$/, '')}`} size="lg">
        {editor && (
          <form onSubmit={saveEditor} noValidate className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
              {fields.filter((field) => !(field.type === 'password' && editor.record)).map((field) => (
                <div key={field.key} className={cx(field.width === 'full' && 'sm:col-span-2')}>
                  <ResourceField
                    field={field}
                    value={form[field.key]}
                    onChange={(value) => { setForm((current) => ({ ...current, [field.key]: value })); setFormErrors((current) => (current[field.key] ? { ...current, [field.key]: undefined } : current)); }}
                    resource={resource}
                    editing={Boolean(editor.record)}
                    record={editor.record}
                    users={users}
                    uploadKey={uploadKey}
                    onUpload={uploadImage}
                    error={formErrors[field.key]}
                  />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-5">
              <Button type="button" variant="outline" onClick={closeEditor}>Cancel</Button>
              <Button type="submit" loading={saving}>{editor.record ? 'Save changes' : 'Create record'}</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete confirmation */}
      <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title={`Remove ${title.replace(/s$/, '')}`} size="sm">
        {deleteTarget && (
          <div className="space-y-5">
            <p className="text-sm leading-7 text-muted">
              Remove <span className="font-medium text-ink">{deleteTarget.title || deleteTarget.name || deleteTarget.code || deleteTarget.orderNumber || deleteTarget.key || deleteTarget._id}</span>? This action cannot be undone from the browser.
            </p>
            {canHardDelete ? (
              <div className="space-y-3 border border-line bg-ivory/50 p-4 text-sm">
                <label className="flex items-start gap-3">
                  <input type="radio" name="delete-mode" className="mt-1 accent-gold" checked={!hardDelete} onChange={() => setHardDelete(false)} />
                  <span><span className="block font-medium">Deactivate</span><span className="block text-xs text-muted">Hide the record but keep its history.</span></span>
                </label>
                <label className="flex items-start gap-3">
                  <input type="radio" name="delete-mode" className="mt-1 accent-gold" checked={hardDelete} onChange={() => setHardDelete(true)} />
                  <span><span className="block font-medium">Delete permanently</span><span className="block text-xs text-muted">Remove the document from the database.</span></span>
                </label>
              </div>
            ) : (
              <p className="border border-line bg-ivory/50 p-4 text-xs leading-6 text-muted">
                {hasActiveField ? 'This record will be deactivated rather than erased.' : 'This resource has no active flag, so the server will remove the document permanently.'}
              </p>
            )}
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button type="button" loading={deleting} onClick={confirmDelete}>{canHardDelete && hardDelete ? 'Delete permanently' : 'Remove record'}</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Detail view */}
      <Modal open={Boolean(detail)} onClose={closeDetail} title={detailTitle} size="lg">
        {detail && (
          <div className="space-y-6">
            {detailLoading && <div className="flex items-center gap-2 text-sm text-muted"><Spinner small /> Loading the latest record…</div>}

            {detail.resource === 'orders' && detailRecord && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={statusTone(detailRecord.status)}>{String(detailRecord.status || 'pending').replace(/-/g, ' ')}</Badge>
                  <Badge tone={detailRecord.paymentStatus === 'paid' ? 'green' : 'light'}>Payment {detailRecord.paymentStatus || 'pending'}</Badge>
                  <span className="text-xs text-muted">Placed {formatDate(detailRecord.createdAt)}</span>
                </div>

                <section className="border border-line">
                  <p className="border-b border-line bg-ivory/60 px-4 py-3 text-[10px] uppercase tracking-[0.18em] text-muted">Items snapshot</p>
                  <div className="divide-y divide-line">
                    {(detailRecord.items || []).map((item, index) => (
                      <div key={item._id || index} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                        <span className="min-w-0 flex-1">{item.title || 'Item'}<span className="ml-2 text-xs text-muted">SKU {item.sku || '—'} · Qty {item.quantity ?? 0}</span></span>
                        <span className="font-medium">{formatMoney(item.lineTotalMinor, detailRecord.currency)}</span>
                      </div>
                    ))}
                    {!detailRecord.items?.length && <p className="px-4 py-4 text-sm text-muted">No items were stored on this order.</p>}
                  </div>
                </section>

                <section className="grid gap-4 sm:grid-cols-2">
                  <div className="border border-line p-4">
                    <p className="eyebrow mb-3">Totals</p>
                    {[
                      ['Subtotal', detailRecord.pricing?.subtotalMinor],
                      ['Discount', detailRecord.pricing?.discountMinor],
                      ['Shipping', detailRecord.pricing?.shippingMinor],
                      ['Tax', detailRecord.pricing?.taxMinor],
                      ['Total', detailRecord.pricing?.totalMinor],
                    ].map(([label, amount]) => (
                      <div key={label} className="flex justify-between gap-4 py-1 text-sm">
                        <span className="text-muted">{label}</span>
                        <span className={label === 'Total' ? 'font-medium' : ''}>{formatMoney(amount, detailRecord.currency)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="border border-line p-4">
                    <p className="eyebrow mb-3">Customer & delivery</p>
                    <p className="text-sm">{detailRecord.userId?.name || detailRecord.guestEmail || detailRecord.userId || 'Guest'}</p>
                    <p className="mt-2 text-xs leading-6 text-muted">
                      {detailRecord.shippingAddress?.line1}<br />
                      {detailRecord.shippingAddress?.city}, {detailRecord.shippingAddress?.state} {detailRecord.shippingAddress?.postalCode}<br />
                      {detailRecord.shippingAddress?.phone}
                    </p>
                    <p className="mt-3 text-xs text-muted">Method: {detailRecord.paymentMethod || '—'}</p>
                  </div>
                </section>

                <section className="border border-line p-4">
                  <p className="eyebrow mb-3">Timeline</p>
                  <ul className="space-y-2 text-sm">
                    {(detailRecord.timeline || []).map((entry, index) => (
                      <li key={`${entry.status}-${index}`} className="flex flex-wrap gap-x-3 text-xs">
                        <span className="capitalize">{String(entry.status || '').replace(/-/g, ' ')}</span>
                        {entry.note && <span className="text-muted">— {entry.note}</span>}
                        <span className="ml-auto text-muted">{formatDate(entry.at)}</span>
                      </li>
                    ))}
                    {!detailRecord.timeline?.length && <li className="text-xs text-muted">No timeline entries.</li>}
                  </ul>
                </section>

                <form onSubmit={saveOrder} className="space-y-5 border-t border-line pt-5">
                  <p className="eyebrow">Update fulfilment</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Status">
                      <Select value={orderForm.status} onChange={(event) => setOrderForm((current) => ({ ...current, status: event.target.value }))}>
                        {ORDER_STATUSES.map((status) => <option key={status} value={status}>{status.replace(/-/g, ' ')}</option>)}
                      </Select>
                    </Field>
                    <Field label="Carrier">
                      <Input value={orderForm.provider} onChange={(event) => setOrderForm((current) => ({ ...current, provider: event.target.value }))} placeholder="Carrier name" />
                    </Field>
                    <Field label="Tracking number">
                      <Input value={orderForm.awb} onChange={(event) => setOrderForm((current) => ({ ...current, awb: event.target.value }))} placeholder="AWB / tracking ID" />
                    </Field>
                    <Field label="Tracking URL">
                      <Input value={orderForm.url} onChange={(event) => setOrderForm((current) => ({ ...current, url: event.target.value }))} placeholder="https://…" />
                    </Field>
                    <div className="sm:col-span-2">
                      <Field label="Timeline note" hint="Recorded when the status changes.">
                        <Textarea rows={3} value={orderForm.note} onChange={(event) => setOrderForm((current) => ({ ...current, note: event.target.value }))} placeholder="Optional note for the customer history" />
                      </Field>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit" loading={orderSaving}>Save order changes</Button>
                  </div>
                </form>
              </>
            )}

            {detail.resource === 'returns' && detailRecord && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={statusTone(detailRecord.status)}>{String(detailRecord.status || 'requested').replace(/-/g, ' ')}</Badge>
                  <span className="text-xs text-muted">Requested {formatDate(detailRecord.createdAt)}</span>
                </div>
                <section className="grid gap-4 sm:grid-cols-2">
                  <div className="border border-line p-4">
                    <p className="eyebrow mb-3">Request</p>
                    <p className="text-sm">Order: {detailRecord.orderId?.orderNumber || detailRecord.orderId || '—'}</p>
                    <p className="mt-2 text-sm">Reason: {String(detailRecord.reason || '—').replace(/-/g, ' ')}</p>
                    <p className="mt-2 text-xs leading-6 text-muted">{detailRecord.details || 'No additional details provided.'}</p>
                  </div>
                  <div className="border border-line p-4">
                    <p className="eyebrow mb-3">Decision</p>
                    <p className="text-sm">Status: {detailRecord.status || 'requested'}</p>
                    <p className="mt-2 text-xs text-muted">Decided {formatDate(detailRecord.decidedAt)}</p>
                    <p className="mt-2 text-xs text-muted">Refund: {detailRecord.refundId || '—'}</p>
                  </div>
                </section>
                {detailRecord.images?.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {detailRecord.images.map((url, index) => <img key={index} src={url} alt={`Return evidence ${index + 1}`} className="h-24 w-24 border border-line object-cover" />)}
                  </div>
                )}
                {detailRecord.status === 'requested' ? (
                  <div className="space-y-4 border-t border-line pt-5">
                    <Field label="Decision notes" hint="Stored with the return decision and passed to the refund.">
                      <Textarea rows={3} value={returnNotes} onChange={(event) => setReturnNotes(event.target.value)} placeholder="Explain the decision" />
                    </Field>
                    <div className="flex flex-wrap justify-end gap-3">
                      <Button type="button" variant="outline" loading={returnBusy} onClick={() => decideReturn('rejected')}>Reject request</Button>
                      <Button type="button" loading={returnBusy} onClick={() => decideReturn('approved')}>Approve & refund</Button>
                    </div>
                  </div>
                ) : (
                  <p className="border-t border-line pt-5 text-sm text-muted">This return has already been decided. No further action is available.</p>
                )}
              </>
            )}

            {detail.resource !== 'orders' && detail.resource !== 'returns' && (
              <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                {fields.map((field) => (
                  <div key={field.key} className={cx('min-w-0', ['json', 'textarea', 'image'].includes(field.type) && 'sm:col-span-2')}>
                    <p className="label">{field.label}</p>
                    <DetailValue field={field} item={detailRecord} resource={resource} usersById={usersById} />
                  </div>
                ))}
                <div className="sm:col-span-2 border-t border-line pt-4 text-xs text-muted">Created {formatDate(detailRecord?.createdAt)} · Updated {formatDate(detailRecord?.updatedAt)}</div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
