import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import TaxonomyPagination, { useTaxonomyPagination } from '../body/TaxonomyPagination';
import { Link, useLocation, useParams } from 'react-router-dom';
import { API_ENDPOINTS } from '../../config';
import ListContentCard from '../body/listcontentcard';
import RequestFeedback from '../body/RequestFeedback';
import { decodeTaxonomyList, rankTaxonomy } from '../form/taxonomy';
import useFeedPageSize from '../hook/useFeedPageSize';
import { useApiResource } from '../hook/useResource';

export default function TaxonomyPage({ kind }: { kind: 'tag' | 'category' }) {
    const { id } = useParams();
    const { key, state } = useLocation();
    const pageSize = useFeedPageSize();
    const searchStorageKey = 'technews.taxonomy.search.' + kind;
    const [search, setSearch] = useState(() => {
        try { return sessionStorage.getItem(searchStorageKey) ?? ''; } catch { return ''; }
    });

    function updateSearch(value: string) {
        setSearch(value);
        pagination.setPage(1);
        try { sessionStorage.setItem(searchStorageKey, value); } catch { /* Search remains available. */ }
    }
    const tags = kind === 'tag';
    const label = tags ? 'Tags' : 'Categories';
    const base = tags ? '/tags' : '/categories';
    const { data, error, retry } = useApiResource(tags ? API_ENDPOINTS.TAGS : API_ENDPOINTS.CATEGORIES, decodeTaxonomyList);
    const item = data?.find(entry => entry._id === id);
    const matches = rankTaxonomy(data ?? [], search);
    const pagination = useTaxonomyPagination(matches);

    return (
        <section className={id ? "mx-auto w-full max-w-7xl" : "mx-auto flex min-h-[calc(100dvh-4rem)] w-full max-w-7xl flex-col px-5 pt-5 sm:px-8"}>
            <header className={id ? "flex items-center gap-3 px-4 pt-3 sm:px-6" : undefined}>
            {id && <Link className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 font-medium shadow-sm hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-800 dark:hover:bg-gray-700" to={state?.taxonomyManagement ? '/admin/manage-categories' : base} state={{ taxonomyManagement: kind }}><FontAwesomeIcon icon={faArrowLeft} /> {state?.taxonomyManagement ? 'Manage taxonomy' : 'All ' + label.toLowerCase()}</Link>}
            <h1 className={id ? "min-w-0 break-words text-lg font-bold sm:text-2xl" : "mb-4 text-3xl font-bold"}>{item ? <><span className='mr-2 text-sm font-medium text-gray-600 dark:text-gray-300'>{tags ? 'Selected tag:' : 'Selected category:'}</span>{tags && '#'}{item.name}</> : id ? 'Browse posts' : label}</h1>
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
                    <label className="sr-only" htmlFor="taxonomy-search">
                        Search {label.toLowerCase()}
                    </label>
                        <input id="taxonomy-search" placeholder={'Search ' + label.toLowerCase()} type="search" value={search} onChange={event => updateSearch(event.target.value)}
                            className="w-full min-w-0 rounded border px-3 py-2 placeholder:text-gray-500 dark:border-gray-600 dark:bg-gray-800 dark:placeholder:text-gray-400" />
                </div>
                {matches.length ? <ul className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {pagination.items.map(entry => <li key={entry._id}>
                        <Link to={base + '/' + entry._id} className="flex items-center justify-between gap-3 rounded-lg border border-gray-300 px-4 py-3 no-underline hover:border-blue-500 hover:bg-blue-50 hover:text-blue-800 dark:border-gray-600 dark:hover:border-blue-500 dark:hover:bg-blue-950 dark:hover:text-blue-100">
                            <span className="min-w-0 truncate" title={entry.name}>{tags && '#'}{entry.name}</span>
                            {entry.publicPostCount !== undefined && <span className="shrink-0 text-sm">{entry.publicPostCount} {entry.publicPostCount === 1 ? 'post' : 'posts'}</span>}
                        </Link>
                    </li>)}
                </ul> : <p role="status">No {label.toLowerCase()} match your search.</p>}
                <TaxonomyPagination {...pagination} />
            </>}
        </section>
    );
}
