import { useRef, useState, type FormEvent } from 'react';
import { API_ENDPOINTS } from '../../config';
import type { Taxonomy } from '../../domain';
import { apiFetch } from '../api/client';
import { readMessage } from '../api/response';
import RequestFeedback from '../body/RequestFeedback';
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
            setEditing(false);
            addButton.current?.focus();
        }
    }

    const matches = rankTaxonomy(resource.data ?? [], query);
    return (
        <section className="rounded-lg border p-4 dark:border-gray-600">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl font-semibold">{plural}</h2>
                <button type="button" ref={addButton} aria-expanded={editing} disabled={saving}
                    className="rounded bg-blue-700 px-3 py-2 text-white" onClick={() => {
                        setError('');
                        setEditing(value => !value);
                    }}>Add {kind}</button>
            </div>
            {editing && <form className="my-3 flex flex-wrap items-end gap-2" onSubmit={add}>
                <label className="grid grow gap-1">Name
                    <input required value={name} onChange={event => setName(event.target.value)}
                        className="min-w-0 rounded border p-2 dark:bg-gray-800" />
                </label>
                <label className="grid grow gap-1">Slug
                    <input required value={slug} onChange={event => setSlug(event.target.value)}
                        className="min-w-0 rounded border p-2 dark:bg-gray-800" />
                </label>
                <button type="submit" disabled={saving} className="rounded border px-3 py-2">Save {kind}</button>
            </form>}
            <label className="my-3 grid gap-1">Search {plural.toLowerCase()}
                <input ref={searchInput} type="search" value={query} onChange={event => setQuery(event.target.value)}
                    className="rounded border p-2 dark:bg-gray-800" />
            </label>
            <RequestFeedback error={Boolean(resource.error) && 'Could not load ' + plural.toLowerCase() + '.'}
                onRetry={resource.retry} loading={!resource.data && 'Loading…'}
                empty={resource.data?.length === 0 && 'Nothing here yet.'} />
            {Boolean(resource.data?.length) && !matches.length && <p role="status">No matching {plural.toLowerCase()}.</p>}
            {notice && <p role="status" className="my-2">{notice}</p>}
            <RequestFeedback error={error} />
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
                {matches.map(item => <li key={item._id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div className="min-w-0">
                        <p className="break-words font-medium">{item.name}</p>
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
        </section>
    );
}

export default function ManageCategories() {
    return (
        <div className="mx-auto grid w-full max-w-3xl gap-4 p-4">
            <h1 className="text-3xl font-bold">Manage Categories &amp; Tags</h1>
            <TaxonomyManagement kind="category" url={API_ENDPOINTS.CATEGORIES} />
            <TaxonomyManagement kind="tag" url={API_ENDPOINTS.TAGS} />
        </div>
    );
}
