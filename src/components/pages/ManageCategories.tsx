import { useRef, useState, type FormEvent } from 'react';
import { API_ENDPOINTS } from '../../config';
import type { Taxonomy } from '../../domain';
import { apiFetch } from '../api/client';
import { readMessage } from '../api/response';
import RequestFeedback from '../body/RequestFeedback';
import TaxonomyPagination, { useTaxonomyPagination } from '../body/TaxonomyPagination';
import { decodeTaxonomyList, rankTaxonomy, taxonomyName } from '../form/taxonomy';
import { useApiResource } from '../hook/useResource';

function TaxonomyManagement({ kind, url }: { kind: 'category' | 'tag'; url: string }) {
    const plural = kind === 'tag' ? 'Tags' : 'Categories';
    const resource = useApiResource(url + '/manage', decodeTaxonomyList, true);
    const [editing, setEditing] = useState(false);
    const [name, setName] = useState('');
    const [slug, setSlug] = useState('');
    const [query, setQuery] = useState('');
    const [deleting, setDeleting] = useState<Taxonomy | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const lock = useRef(false);
    const addButton = useRef<HTMLButtonElement>(null);
    const addDialog = useRef<HTMLDialogElement>(null);
    const confirmDelete = useRef<HTMLButtonElement>(null);
    const deleteTrigger = useRef<HTMLButtonElement | null>(null);
    const searchInput = useRef<HTMLInputElement>(null);

    async function mutate(method: 'POST' | 'PUT' | 'DELETE', message: string, body?: object, id?: string) {
        if (lock.current) return false;
        lock.current = true;
        setSaving(true);
        setError('');
        setNotice('');
        try {
            const response = await apiFetch(id ? url + '/' + id : url, {
                method, session: true, headers: body ? { 'Content-Type': 'application/json' } : undefined,
                body: body ? JSON.stringify(body) : undefined,
            });
            const result = await readMessage(response);
            if (!response.ok || !result.success) {
                setError(result.message || 'Could not save the taxonomy change.');
                return false;
            }
            resource.retry();
            setNotice(message);
            return true;
        } catch {
            setError('Could not save the taxonomy change. Try again.');
            return false;
        } finally {
            lock.current = false;
            setSaving(false);
        }
    }

    async function add(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const clean = taxonomyName(name);
        const length = Array.from(clean).length;
        if (kind === 'tag' && (length < 2 || length > 40)) {
            setError('A tag must have 2–40 characters.');
            return;
        }
        if (await mutate('POST', 'Added ' + clean + '.', { name: clean, slug: slug.trim() })) {
            setName('');
            setSlug('');
            addDialog.current?.close();
        }
    }

    const matches = rankTaxonomy(resource.data ?? [], query);
    const pagination = useTaxonomyPagination(matches);
    return (
        <section className="rounded-lg border p-4 dark:border-gray-600">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl font-semibold">{plural}</h2>
                <button type="button" ref={addButton} aria-haspopup="dialog" disabled={saving}
                    className="rounded bg-blue-700 px-3 py-2 text-white" onClick={() => {
                        setError('');
                        setEditing(true);
                        addDialog.current?.showModal();
                    }}>Add {kind}</button>
            </div>
            <dialog ref={addDialog} aria-label={'Add ' + kind}
                className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-gray-300 bg-white p-5 text-gray-900 shadow-xl backdrop:bg-black/60 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                onCancel={event => { if (saving) event.preventDefault(); }}
                onClose={() => { setEditing(false); setError(''); addButton.current?.focus(); }}>
                <form className="grid gap-4" onSubmit={add}>
                    <h3 className="text-xl font-semibold">Add {kind}</h3>
                    <fieldset disabled={saving} className="grid gap-3">
                        <label className="grid gap-1">Name
                            <input required value={name} onChange={event => setName(event.target.value)}
                                className="rounded border p-2 dark:bg-gray-800" />
                        </label>
                        <label className="grid gap-1">Slug
                            <input required value={slug} onChange={event => setSlug(event.target.value)}
                                className="rounded border p-2 dark:bg-gray-800" />
                        </label>
                    </fieldset>
                    {editing && <RequestFeedback error={error} />}
                    <div className="flex flex-wrap justify-end gap-2">
                        <button type="button" disabled={saving} onClick={() => addDialog.current?.close()}
                            className="rounded-lg border px-3 py-2">Cancel</button>
                        <button type="submit" disabled={saving} className="rounded-lg bg-blue-700 px-3 py-2 text-white disabled:opacity-60">
                            {saving ? 'Saving…' : 'Save ' + kind}
                        </button>
                    </div>
                </form>
            </dialog>
            <label className="sr-only" htmlFor={'manage-search-' + kind}>Search {plural.toLowerCase()}</label>
            <input id={'manage-search-' + kind} ref={searchInput} type="search" value={query}
                placeholder={'Search ' + plural.toLowerCase()} onChange={event => {
                    setQuery(event.target.value);
                    pagination.setPage(1);
                    setDeleting(null);
                    setError('');
                }} className="my-3 w-full rounded border px-3 py-2 placeholder:text-gray-500 dark:border-gray-600 dark:bg-gray-800 dark:placeholder:text-gray-400" />
            <RequestFeedback error={Boolean(resource.error) && 'Could not load ' + plural.toLowerCase() + '.'}
                onRetry={resource.retry} loading={!resource.data && 'Loading…'}
                empty={resource.data?.length === 0 && 'Nothing here yet.'} />
            {Boolean(resource.data?.length) && !matches.length && <p role="status">No matching {plural.toLowerCase()}.</p>}
            {notice && <p role="status" className="my-2">{notice}</p>}
            {!editing && <RequestFeedback error={error} />}
            {deleting && <div role="group" aria-label="Confirm deletion" className="my-3 rounded border p-3"
                onKeyDown={event => {
                    if (event.key === 'Escape' && !saving) {
                        setDeleting(null);
                        deleteTrigger.current?.focus();
                    }
                }}>
                <p>Delete {deleting.name}?</p>
                <button type="button" disabled={saving} className="mr-3 underline" onClick={() => {
                    setDeleting(null);
                    setError('');
                    deleteTrigger.current?.focus();
                }}>Cancel</button>
                <button type="button" ref={confirmDelete} disabled={saving} className="rounded bg-red-700 px-3 py-2 text-white" onClick={async () => {
                    if (await mutate('DELETE', 'Deleted ' + deleting.name + '.', undefined, deleting._id)) {
                        setDeleting(null);
                        searchInput.current?.focus();
                    }
                }}>Confirm delete</button>
            </div>}
            <ul className="divide-y dark:divide-gray-600">
                {pagination.items.map(item => <li key={item._id} className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                    <div className="min-w-0">
                        <p className="truncate font-medium" title={item.name}>{item.name}</p>
                        <p className="text-sm">{item.isActive ? 'Active' : 'Disabled'}</p>
                    </div>
                    <div className="flex gap-2">
                        <button type="button" disabled={saving} aria-label={(item.isActive ? 'Disable ' : 'Enable ') + item.name}
                            className="rounded border px-2 py-1" onClick={async () => {
                                const changed = await mutate('PUT', (item.isActive ? 'Disabled ' : 'Enabled ') + item.name + '.',
                                    { isActive: !item.isActive }, item._id);
                                if (changed) searchInput.current?.focus();
                            }}>{item.isActive ? 'Disable' : 'Enable'}</button>
                        <button type="button" disabled={saving} aria-label={'Delete ' + item.name}
                            className="rounded border px-2 py-1 text-red-700 dark:text-red-300" onClick={event => {
                                setError('');
                                deleteTrigger.current = event.currentTarget;
                                setDeleting(item);
                                requestAnimationFrame(() => confirmDelete.current?.focus());
                            }}>Delete</button>
                    </div>
                </li>)}
            </ul>
            <TaxonomyPagination {...pagination} />
        </section>
    );
}

export default function ManageCategories() {
    const [kind, setKind] = useState<'category' | 'tag'>('category');
    const button = (active: boolean) => 'rounded-lg px-4 py-2 font-medium ' + (active
        ? 'bg-blue-700 text-white'
        : 'hover:bg-gray-100 dark:hover:bg-gray-700');

    return (
        <div className="mx-auto grid w-full max-w-7xl gap-4 px-4 py-4 sm:px-6">
            <h1 className="text-3xl font-bold">Manage Categories &amp; Tags</h1>
            <div role="group" aria-label="Taxonomy type" className="flex flex-wrap gap-1">
                <button type="button" aria-pressed={kind === 'category'} className={button(kind === 'category')}
                    onClick={() => setKind('category')}>Categories</button>
                <button type="button" aria-pressed={kind === 'tag'} className={button(kind === 'tag')}
                    onClick={() => setKind('tag')}>Tags</button>
            </div>
            <div hidden={kind !== 'category'}><TaxonomyManagement kind="category" url={API_ENDPOINTS.CATEGORIES} /></div>
            <div hidden={kind !== 'tag'}><TaxonomyManagement kind="tag" url={API_ENDPOINTS.TAGS} /></div>
        </div>
    );
}
