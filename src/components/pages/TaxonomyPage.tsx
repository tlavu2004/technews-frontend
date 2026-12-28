import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { API_ENDPOINTS } from '../../config';
import ListContentCard from '../body/listcontentcard';
import RequestFeedback from '../body/RequestFeedback';
import { decodeTaxonomyList, rankTaxonomy } from '../form/taxonomy';
import { useApiResource } from '../hook/useResource';

export default function TaxonomyPage({ kind }: { kind: 'tag' | 'category' }) {
    const { id } = useParams();
    const [search, setSearch] = useState('');
    const tags = kind === 'tag';
    const label = tags ? 'Tags' : 'Categories';
    const base = tags ? '/tags' : '/categories';
    const { data, error, retry } = useApiResource(tags ? API_ENDPOINTS.TAGS : API_ENDPOINTS.CATEGORIES, decodeTaxonomyList);
    const item = data?.find(entry => entry._id === id);
    const matches = rankTaxonomy(data ?? [], search);

    return (
        <section className="mx-auto w-full max-w-5xl p-4">
            {id && <Link className="underline" to={base}>All {label.toLowerCase()}</Link>}
            <h1 className="my-4 break-words text-3xl font-bold">{id ? item?.name ?? 'Browse posts' : label}</h1>
            <RequestFeedback error={Boolean(error) && 'Could not load ' + label.toLowerCase() + '.'} onRetry={retry}
                loading={!data && 'Loading ' + label.toLowerCase() + '…'}
                empty={Boolean(data) && (id && !item ? 'This ' + kind + ' is unavailable.' : !id && !data?.length && 'No ' + label.toLowerCase() + ' available.')} />
            {id ? item && <ListContentCard key={item._id} fixedTaxonomy={kind} initialFilters={{
                sortField: 'createdAt', sortType: 'desc', startDate: '', endDate: '', searchQuery: '',
                selectedTags: tags ? [{ value: item._id, label: item.name }] : [],
                selectedCategories: tags ? [] : [{ value: item._id, label: item.name }],
            }} /> : Boolean(data?.length) && <>
                <div className="mb-4 flex flex-wrap items-end gap-2">
                    <label className="grid grow gap-1">
                        Search {label.toLowerCase()}
                        <input type="search" value={search} onChange={event => setSearch(event.target.value)}
                            className="min-w-0 rounded border p-2 dark:border-gray-600 dark:bg-gray-800" />
                    </label>
                    {search && <button type="button" className="rounded border px-3 py-2" onClick={() => setSearch('')}>Clear search</button>}
                </div>
                {matches.length ? <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {matches.map(entry => <li key={entry._id}>
                        <Link to={base + '/' + entry._id} className="flex items-center justify-between gap-2 rounded border p-3 hover:underline">
                            <span className="min-w-0 break-words">{tags && '#'}{entry.name}</span>
                            {entry.publicPostCount !== undefined && <span className="shrink-0 text-sm">{entry.publicPostCount} {entry.publicPostCount === 1 ? 'post' : 'posts'}</span>}
                        </Link>
                    </li>)}
                </ul> : <p role="status">No {label.toLowerCase()} match your search.</p>}
            </>}
        </section>
    );
}
