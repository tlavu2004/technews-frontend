import { useRef, useState, type FormEvent } from 'react';
import { API_ENDPOINTS } from '../../config';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faTrash, faToggleOn, faToggleOff } from '@fortawesome/free-solid-svg-icons';
import { decodeTaxonomy } from '../../domain';
import { Link, useLocation } from 'react-router-dom';
import { confirmItemDeletion, showDeniedAlert, showSuccessAlert } from '../../utils/alert';
import { apiFetch } from '../api/client';
import { dataPayload, readApi } from '../api/response';
import RequestFeedback from '../body/RequestFeedback';
import TaxonomyPagination, { useTaxonomyPagination } from '../body/TaxonomyPagination';
import { decodeTaxonomyList, rankTaxonomy, taxonomyName, taxonomySearchKey } from '../form/taxonomy';
import { useApiResource } from '../hook/useResource';

function TaxonomyManagement({ kind, url }: { kind: 'category' | 'tag'; url: string }) {
    const plural = kind === 'tag' ? 'Tags' : 'Categories';
    const resource = useApiResource(url + '/manage', decodeTaxonomyList, true);
    const [editing, setEditing] = useState(false);
    const [name, setName] = useState('');
    const [slug, setSlug] = useState('');
    const [query, setQuery] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const lock = useRef(false);
    const addButton = useRef<HTMLButtonElement>(null);
    const addDialog = useRef<HTMLDialogElement>(null);

    async function mutate(method: 'POST' | 'PUT' | 'DELETE', message: string, body?: object, id?: string) {
        if (lock.current) return false;
        lock.current = true;
        setSaving(true);
        setError('');
        try {
            const response = await apiFetch(id ? url + '/' + id : url, {
                method, session: true, headers: body ? { 'Content-Type': 'application/json' } : undefined,
                body: body ? JSON.stringify(body) : undefined,
            });
            const result = await readApi(response, dataPayload(value => method === 'DELETE' ? null : decodeTaxonomy(value)));
            if (!response.ok || !result.success) {
                const failure = result.message || 'Could not save the taxonomy change.';
                if (method === 'DELETE') showDeniedAlert('Could not delete', failure);
                else setError(failure);
                return false;
            }
            const item = result.data;
            resource.setData(previous => {
                const records = previous ?? [];
                if (method === 'DELETE') return records.filter(record => record._id !== id);
                if (!item) return previous;
                return method === 'POST' ? [...records, item] : records.map(record => record._id === id ? item : record);
            });
            if (method === 'DELETE') void showSuccessAlert('Deleted', message);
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
        const cleanSlug = slug.trim();
        if (resource.data?.some(item => item.slug?.toLowerCase() === cleanSlug.toLowerCase())) {
            setError('This slug is already in use. Change the slug and try again.');
            return;
        }
        if (await mutate('POST', 'Added ' + clean + '.', { name: clean, slug: cleanSlug })) {
            setName('');
            setSlug('');
            addDialog.current?.close();
            void showSuccessAlert('Added', clean);
        }
    }

    const matches = rankTaxonomy(resource.data ?? [], query);
    const pagination = useTaxonomyPagination(matches, 10);
    return (
        <section className="flex min-h-[calc(100dvh-9rem)] flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl font-semibold">{plural}</h2>
                <button type="button" ref={addButton} aria-haspopup="dialog" disabled={saving}
                    className="rounded bg-blue-700 px-3 py-2 text-white" onClick={() => {
                        setError('');
                        setEditing(true);
                        addDialog.current?.showModal();
                    }}><FontAwesomeIcon icon={faPlus} className="mr-2" />Add {kind}</button>
            </div>
            <dialog ref={addDialog} aria-label={'Add ' + kind}
                className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-gray-300 bg-white p-5 text-gray-900 shadow-xl backdrop:bg-black/60 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                onCancel={event => { if (saving) event.preventDefault(); }}
                onClose={() => { setEditing(false); setError(''); addButton.current?.focus(); }}>
                <form className="grid gap-4" onSubmit={add}>
                    <div className="flex items-center justify-between gap-3"><h3 className="text-xl font-semibold">Add {kind}</h3><button type="button" aria-label="Close" disabled={saving} onClick={() => addDialog.current?.close()} className="grid size-9 place-items-center rounded-lg text-xl hover:bg-gray-100 dark:hover:bg-gray-800">×</button></div>
                    <fieldset disabled={saving} className="grid gap-3">
                        <label className="grid gap-1">Name
                            <input required value={name} onChange={event => {
                                const next = event.target.value;
                                const makeSlug = (value: string) => taxonomySearchKey(value).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
                                if (!slug || slug === makeSlug(name)) setSlug(makeSlug(next));
                                setName(next);
                            }}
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
            <input id={'manage-search-' + kind} type="search" value={query}
                placeholder={'Search ' + plural.toLowerCase()} onChange={event => {
                    setQuery(event.target.value);
                    pagination.setPage(1);
                    setError('');
                }} className="my-3 w-full rounded border px-3 py-2 placeholder:text-gray-500 dark:border-gray-600 dark:bg-gray-800 dark:placeholder:text-gray-400" />
            <RequestFeedback error={Boolean(resource.error) && 'Could not load ' + plural.toLowerCase() + '.'}
                onRetry={resource.retry} loading={!resource.data && 'Loading…'}
                empty={resource.data?.length === 0 && 'Nothing here yet.'} />
            {Boolean(resource.data?.length) && !matches.length && <p role="status">No matching {plural.toLowerCase()}.</p>}
            {!editing && <RequestFeedback error={error} />}
            <ul className="mb-3 divide-y dark:divide-gray-700">
                {pagination.items.map(item => <li key={item._id} className="grid gap-2 px-1 py-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                    <div className="flex min-w-0 items-center gap-2">
                        <Link to={(kind === 'tag' ? '/tags/' : '/categories/') + item._id} state={{ taxonomyManagement: kind }} className="block w-fit max-w-full truncate rounded px-2 py-1 font-medium no-underline hover:text-blue-700 focus-visible:outline focus-visible:outline-2 dark:hover:text-blue-300" title={item.name}>{item.name}</Link>
                        <p className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs dark:bg-gray-800">{item.isActive ? 'Active' : 'Disabled'}</p>
                    </div>
                    <div className="flex gap-2">
                        <button type="button" disabled={saving} aria-label={(item.isActive ? 'Disable ' : 'Enable ') + item.name}
                            className={'rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-50 ' + (item.isActive
                                ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100'
                                : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100')}
                            onClick={() => void mutate('PUT', item.name, { isActive: !item.isActive }, item._id)}>
                            <FontAwesomeIcon icon={item.isActive ? faToggleOff : faToggleOn} className='mr-1.5' />{item.isActive ? 'Disable' : 'Enable'}
                        </button>
                        <button type="button" disabled={saving} aria-label={'Delete ' + item.name}
                            className="rounded-lg bg-red-100 px-3 py-2 text-sm font-medium text-red-900 hover:bg-red-200 disabled:opacity-50 dark:bg-red-950 dark:text-red-100"
                            onClick={async () => {
                                if ((await confirmItemDeletion(item.name)).isConfirmed) {
                                    await mutate('DELETE', item.name, undefined, item._id);
                                }
                            }}><FontAwesomeIcon icon={faTrash} className="mr-1.5" />Delete</button>
                    </div>
                </li>)}
            </ul>
            <TaxonomyPagination {...pagination} pageSizes={[10, 20, 50]} />
        </section>
    );
}

export default function ManageCategories() {
    const { state } = useLocation();
    const [kind, setKind] = useState<'category' | 'tag'>(state?.taxonomyManagement === 'tag' ? 'tag' : 'category');
    const button = (active: boolean) => 'rounded-lg px-4 py-2 font-medium ' + (active
        ? 'bg-blue-700 text-white'
        : 'hover:bg-gray-100 dark:hover:bg-gray-700');

    return (
        <div className="mx-auto grid w-full gap-4 px-4 py-4 sm:px-6">
            <header className='flex flex-wrap items-center justify-between gap-3'>
            <h1 className='text-2xl font-bold'>Manage Taxonomy</h1>
            <div role="group" aria-label="Taxonomy type" className="flex flex-wrap gap-1">
                <button type="button" aria-pressed={kind === 'category'} className={button(kind === 'category')}
                    onClick={() => setKind('category')}>Categories</button>
                <button type="button" aria-pressed={kind === 'tag'} className={button(kind === 'tag')}
                    onClick={() => setKind('tag')}>Tags</button>
            </div>
            </header>
            <div hidden={kind !== 'category'}><TaxonomyManagement kind="category" url={API_ENDPOINTS.CATEGORIES} /></div>
            <div hidden={kind !== 'tag'}><TaxonomyManagement kind="tag" url={API_ENDPOINTS.TAGS} /></div>
        </div>
    );
}
