import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { API_ENDPOINTS } from '../../config';
import ListContentCard from '../body/listcontentcard';
import RequestFeedback from '../body/RequestFeedback';
import { decodeTaxonomyList, rankTaxonomy } from '../form/taxonomy';
import useFeedPageSize from '../hook/useFeedPageSize';
import { useApiResource } from '../hook/useResource';

export default function TaxonomyPage({ kind }: { kind: 'tag' | 'category' }) {
    const { id } = useParams();
    const { key } = useLocation();
    const pageSize = useFeedPageSize();
    const searchStorageKey = 'technews.taxonomy.search.' + kind;
    const [search, setSearch] = useState(() => {
        try { return sessionStorage.getItem(searchStorageKey) ?? ''; } catch { return ''; }
    });

    function updateSearch(value: string) {
        setSearch(value);
        try { sessionStorage.setItem(searchStorageKey, value); } catch { /* Search remains available. */ }
    }
    const tags = kind === 'tag';
    const label = tags ? 'Tags' : 'Categories';
    const base = tags ? '/tags' : '/categories';
    const { data, error, retry } = useApiResource(tags ? API_ENDPOINTS.TAGS : API_ENDPOINTS.CATEGORIES, decodeTaxonomyList);
    const item = data?.find(entry => entry._id === id);
    const matches = rankTaxonomy(data ?? [], search);

    return (
        <section className={id ? "mx-auto w-full max-w-7xl" : "mx-auto w-full max-w-5xl p-4"}>
            <header className={id ? "px-4 pt-4 sm:px-6" : undefined}>
            {id && <Link className="underline" to={base}>All {label.toLowerCase()}</Link>}
            <h1 className="my-4 break-words text-3xl font-bold">{id ? item?.name ?? 'Browse posts' : label}</h1>
            </header>
            <RequestFeedback error={Boolean(error) && 'Could not load ' + label.toLowerCase() + '.'} onRetry={retry}
                loading={!data && 'Loading ' + label.toLowerCase() + '…'}
                empty={Boolean(data) && (id && !item ? 'This ' + kind + ' is unavailable.' : !id && !data?.length && 'No ' + label.toLowerCase() + ' available.')} />
            {id ? item && <ListContentCard key={item._id + ':' + key} feedKey={'taxonomy:' + kind + ':' + item._id + ':' + key} pageSize={pageSize}
                fixedTaxonomy={kind} initialFilters={{
                sortField: 'createdAt', sortType: 'desc', startDate: '', endDate: '', searchQuery: '',
                selectedTags: tags ? [{ value: item._id, label: item.name }] : [],
                selectedCategories: tags ? [] : [{ value: item._id, label: item.name }],
            }} /> : Boolean(data?.length) && <>
                <div className="mb-4 flex flex-wrap items-end gap-2">
                    <label className="grid grow gap-1">
                        Search {label.toLowerCase()}
                        <input type="search" value={search} onChange={event => updateSearch(event.target.value)}
                            className="min-w-0 rounded border p-2 dark:border-gray-600 dark:bg-gray-800" />
                    </label>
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
