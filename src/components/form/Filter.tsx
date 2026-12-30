import type { Taxonomy } from '../../domain';
import type { StylesConfig } from 'react-select';
import type { FilterOption, PostFilters } from '../hook/useFetchPosts';
import { decodeTaxonomyList, minimumTagLength, rankTaxonomy, taxonomyKey, taxonomyName } from './taxonomy';
import RequestFeedback from '../body/RequestFeedback';
import { useApiResource } from '../hook/useResource';
import { lazy, Suspense, useState, useEffect, useMemo, useRef } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMagnifyingGlass, faFilter, faChevronDown, faChevronUp, faXmark } from '@fortawesome/free-solid-svg-icons';
import { API_ENDPOINTS } from '../../config';

const Select = lazy(async () => {
  const { default: MultiSelect } = await import('react-select');
  return { default: MultiSelect<FilterOption, true> };
});

function filterLabels(filters: PostFilters) {
  const { searchQuery, selectedTags, selectedCategories, startDate, endDate, sortField, sortType } = filters;
  const dates = startDate && endDate ? `${startDate} – ${endDate}` : startDate ? `From ${startDate}` : endDate ? `Through ${endDate}` : '';
  const sort = sortField === 'views' ? 'Most viewed' : sortType === 'asc' ? 'Oldest first' : '';
  return [
    { label: 'Search', values: searchQuery ? [{ value: 'search', label: searchQuery }] : [] },
    { label: 'Sort', values: sort ? [{ value: 'sort', label: sort }] : [] },
    { label: 'Date', values: dates ? [{ value: 'dates', label: dates }] : [] },
    { label: selectedTags.length === 1 ? 'Tag' : 'Tags', values: selectedTags },
    { label: selectedCategories.length === 1 ? 'Category' : 'Categories', values: selectedCategories },
  ].filter(group => group.values.length);
}

const menuStyles: StylesConfig<FilterOption, true> = {
  menu: base => ({ ...base, position: 'relative', top: 'auto', bottom: 'auto' }),
};

const Filter = ({ initialFilters, onApplyFilters, sticky = false, fixedTaxonomy }: { initialFilters: PostFilters; onApplyFilters: (filters: PostFilters) => void; sticky?: boolean; fixedTaxonomy?: 'tag' | 'category' }) => {
  const [optionsRequested, setOptionsRequested] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const tags = useApiResource(API_ENDPOINTS.TAGS, decodeTaxonomyList, false, optionsRequested && fixedTaxonomy !== 'tag');
  const categories = useApiResource(API_ENDPOINTS.CATEGORIES, decodeTaxonomyList, false, optionsRequested && fixedTaxonomy !== 'category');
  const [sortField, setSortField] = useState<'createdAt' | 'views' | 'oldest'>(initialFilters.sortType === 'asc' ? 'oldest' : initialFilters.sortField);
  const fixedTags = fixedTaxonomy === 'tag' ? initialFilters.selectedTags : [];
  const fixedCategories = fixedTaxonomy === 'category' ? initialFilters.selectedCategories : [];
  const activeFilters = filterLabels({ ...initialFilters,
    selectedTags: fixedTaxonomy === 'tag' ? [] : initialFilters.selectedTags,
    selectedCategories: fixedTaxonomy === 'category' ? [] : initialFilters.selectedCategories,
  });
  const [startDate, setStartDate] = useState(initialFilters.startDate);
  const [endDate, setEndDate] = useState(initialFilters.endDate);
  const [selectedTags, setSelectedTags] = useState(initialFilters.selectedTags);
  const [selectedCategories, setSelectedCategories] = useState(initialFilters.selectedCategories);
  const [searchQuery, setSearchQuery] = useState(initialFilters.searchQuery);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const close = () => {
    setIsDropdownOpen(false);
    trigger.current?.focus();
  };
  useEffect(() => {
    if (!isDropdownOpen) return;
    const onOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !trigger.current?.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('pointerdown', onOutside);
    return () => document.removeEventListener('pointerdown', onOutside);
  }, [isDropdownOpen]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const filters: PostFilters = {
      sortField: sortField === 'oldest' ? 'createdAt' : sortField,
      sortType: sortField === 'oldest' ? 'asc' : 'desc',
      startDate,
      endDate,
      selectedTags,
      selectedCategories,
      searchQuery: searchQuery.trim(),
    };
    onApplyFilters(filters);
    if (isDropdownOpen) close();
  };

  const clearFilters = () => {
    setSortField('createdAt');
    setStartDate('');
    setEndDate('');
    setSelectedTags(fixedTags);
    setSelectedCategories(fixedCategories);
    setSearchQuery('');
    setIsDropdownOpen(false);
    onApplyFilters({ sortField: 'createdAt', sortType: 'desc', startDate: '', endDate: '',
      selectedTags: fixedTags, selectedCategories: fixedCategories, searchQuery: '' });
  };

  return (
    <>
      <form role='search' onSubmit={handleSubmit}
        onKeyDown={event => { if (isDropdownOpen && event.key === 'Escape' && !event.nativeEvent.isComposing) close(); }}
        className={sticky ? 'sticky top-[57px] z-40 bg-white py-4 dark:bg-[#0e1217]' : undefined}>
        <div className='relative flex flex-wrap items-stretch gap-2'>
          <label htmlFor='post-search' className='sr-only'>Search posts</label>
          <input id='post-search' type='search' value={searchQuery} onChange={event => setSearchQuery(event.target.value)}
            placeholder='Search posts' className='min-w-0 flex-1 rounded border px-3 py-2 dark:border-gray-600 dark:bg-gray-800' />
          <button type='submit' className='rounded bg-blue-700 px-3 py-2 font-medium text-white'><FontAwesomeIcon icon={faMagnifyingGlass} className="mr-2" />Search</button>
          <button
            type="button"
            ref={trigger}
            aria-expanded={isDropdownOpen}
            aria-controls={isDropdownOpen ? 'post-filters' : undefined}
            onClick={() => {
              setOptionsRequested(true);
              setIsDropdownOpen(!isDropdownOpen);
            }}
            className='bg-blue-700 text-white px-4 py-2 rounded flex items-center'
          >
            <FontAwesomeIcon icon={faFilter} className='mr-2' />
            Filter
            <FontAwesomeIcon icon={isDropdownOpen ? faChevronUp : faChevronDown} className='ml-2' />
          </button>
          {isDropdownOpen && (
            <div id='post-filters' ref={panel} className='post-filter absolute right-0 top-full z-50 mt-2 max-h-[65dvh] w-full max-w-sm overflow-y-auto rounded-lg border border-gray-200 bg-white p-4 shadow-lg dark:border-gray-600 dark:bg-gray-800 dark:text-white'>
              <div className='flex flex-col gap-4'>
                <div className='flex flex-col gap-[10px]'>
                  <label htmlFor="post-sort" className="text-sm font-medium">Sort by</label>
                  <select id="post-sort" onChange={event => {
                    const value = event.currentTarget.value;
                    if (value === 'createdAt' || value === 'views' || value === 'oldest') setSortField(value);
                  }} value={sortField} className='p-2 border rounded dark:bg-gray-700 dark:border-gray-600'>
                    <option value="createdAt">Most Recent</option>
                    <option value="views">Most Viewed</option>
                    <option value="oldest">Oldest First</option>
                  </select>
                  <fieldset>
                    <legend className='mb-2 text-sm font-medium'>Date range</legend>
                    <div className='grid grid-cols-2 gap-2'>
                      <label className='grid min-w-0 gap-1 text-sm text-gray-700 dark:text-gray-300'>
                        Start date
                        <input type='date' onChange={event => setStartDate(event.target.value)} value={startDate}
                          max={endDate || undefined} className='w-full min-w-0 rounded border p-2 dark:border-gray-600 dark:bg-gray-700' />
                      </label>
                      <label className='grid min-w-0 gap-1 text-sm text-gray-700 dark:text-gray-300'>
                        End date
                        <input type='date' onChange={event => setEndDate(event.target.value)} value={endDate}
                          min={startDate || undefined} className='w-full min-w-0 rounded border p-2 dark:border-gray-600 dark:bg-gray-700' />
                      </label>
                    </div>
                  </fieldset>
                  <Suspense fallback={<p role="status">Loading tag and category filters…</p>}>
                    {fixedTaxonomy !== 'tag' && <TaxonomyFilter label="Tags" resource={tags}
                      selected={selectedTags} onChange={setSelectedTags} />}
                    {fixedTaxonomy !== 'category' && <TaxonomyFilter label="Categories" resource={categories}
                      selected={selectedCategories} onChange={setSelectedCategories} />}
                  </Suspense>
                </div>
                <button type="submit" onMouseDown={event => event.preventDefault()} className='w-full rounded bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'>
                  Apply Filters
                </button>
              </div>
            </div>
          )}
        </div>
      </form>
      {activeFilters.length > 0 && (
        <div className='-mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700'>
          <div className='flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2'>
            <span className='font-medium text-gray-700 dark:text-gray-300'>Applied filters:</span>
            <ul aria-label='Applied filters' className='flex min-w-0 flex-1 flex-wrap gap-x-4 gap-y-2'>
              {activeFilters.map(({ label, values }) => (
                <li key={label} className='flex min-w-0 flex-wrap items-center gap-1.5'>
                  <span className='font-medium text-gray-600 dark:text-gray-300'>{label}:</span>
                  {values.map(item => <span key={item.value}
                    className='max-w-full break-words rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-blue-900 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-100'>
                    {item.label}
                  </span>)}
                </li>
              ))}
            </ul>
          </div>
          <div className='flex w-full justify-end border-t border-gray-200 pt-2 dark:border-gray-700 sm:w-auto sm:self-stretch sm:items-center sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0'>
            <button type='button' className='ml-auto flex shrink-0 items-center gap-1.5 rounded px-2 py-1 font-medium text-gray-700 hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 dark:text-gray-200 dark:hover:bg-gray-800' onClick={clearFilters}>
              <FontAwesomeIcon icon={faXmark} aria-hidden='true' /> Clear filters
            </button>
          </div>
        </div>
      )}
    </>
  );
};

function TaxonomyFilter({ label, resource, selected, onChange }: {
  label: string; resource: ReturnType<typeof useApiResource<Taxonomy[]>>; selected: readonly FilterOption[];
  onChange: (options: readonly FilterOption[]) => void;
}) {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [navigated, setNavigated] = useState(false);
  const id = 'post-' + label.toLowerCase();
  const key = taxonomyKey(query);
  const searchKey = taxonomyKey(search);
  const tags = label === 'Tags';
  const minimumSearchLength = tags ? minimumTagLength : 3;
  const shortQuery = searchKey && Array.from(searchKey).length < minimumSearchLength;
  const options = useMemo(() => {
    const candidates = resource.data ?? [];
    return rankTaxonomy(shortQuery ? candidates.filter(item => taxonomyKey(item.name) === searchKey) : candidates, search)
      .map(item => ({ value: item._id, label: item.name }));
  }, [resource.data, search, searchKey, shortQuery]);
  const selectedIds = new Set(selected.map(item => item.value));
  const topMatch = options[0];
  const prefix = topMatch?.label.slice(0, query.length) ?? '';
  const suffix = menuOpen && !navigated && key && query === taxonomyName(query) && taxonomyKey(prefix) === key
    ? topMatch?.label.slice(query.length) ?? '' : '';
  return (
    <div className='grid min-w-0 gap-1'>
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <Select isMulti unstyled inputId={id} classNamePrefix="feed-taxonomy" options={options} value={selected} onChange={(items, { action }) => {
          onChange(items);
          if (action === 'select-option' || action === 'deselect-option') {
            setQuery('');
            setNavigated(true);
          }
        }}
        inputValue={query} onInputChange={(value, { action }) => {
          if (action !== 'input-change') return;
          setQuery(value);
          setSearch(value);
          setNavigated(false);
        }}
        onMenuOpen={() => setMenuOpen(true)} onMenuClose={() => {
          setMenuOpen(false);
          setNavigated(false);
          setQuery('');
          setSearch('');
        }}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Escape' && menuOpen) event.stopPropagation();
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') setNavigated(true);
          if (event.key === 'Enter' && menuOpen && !options.length) event.preventDefault();
          if (event.key === 'Enter' && suffix && topMatch) {
            event.preventDefault();
            onChange(selectedIds.has(topMatch.value) ? selected.filter(item => item.value !== topMatch.value) : [...selected, topMatch]);
            setQuery('');
            setNavigated(true);
          }
        }} filterOption={null} styles={{
          ...menuStyles,
          input: base => !suffix ? base : {
            ...base,
            '&::after': { content: 'attr(data-value)' },
            '&::before': {
              content: JSON.stringify(suffix), gridArea: '1 / 3', alignSelf: 'center',
              justifySelf: 'start', whiteSpace: 'pre', backgroundColor: '#1d4ed8', color: '#fff',
              pointerEvents: 'none',
            },
          },
        }}
        placeholder={'Find ' + label.toLowerCase()} tabSelectsValue={false} closeMenuOnSelect={false}
        blurInputOnSelect={false} maxMenuHeight={160}
        hideSelectedOptions={false} isLoading={!resource.data && !resource.error}
        noOptionsMessage={() => resource.error ? 'Options could not be loaded.' : !resource.data?.length
          ? 'No ' + label.toLowerCase() + ' available.' : shortQuery
          ? 'Type ' + minimumSearchLength + ' characters to see partial matches.' : 'No matching ' + label.toLowerCase() + '.'}
        classNames={{
          control: state => 'min-h-11 rounded-lg border bg-white p-1.5 dark:bg-gray-800 ' +
            (state.isFocused ? 'border-blue-500 ring-1 ring-blue-500' : 'border-gray-300 dark:border-gray-600'),
          valueContainer: () => 'min-w-0 gap-1.5',
          input: () => 'min-w-0 max-w-full px-1',
          placeholder: () => 'px-1 text-gray-500 dark:text-gray-400',
          multiValue: () => 'max-w-full items-center rounded-full border border-blue-200 bg-blue-50 pl-2 pr-1 text-sm text-blue-900 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-100',
          multiValueRemove: () => 'ml-1 rounded-full p-1 hover:bg-red-100 hover:text-red-800 dark:hover:bg-red-950 dark:hover:text-red-200',
          dropdownIndicator: () => 'px-1.5 text-gray-500 dark:text-gray-400',
          menu: () => 'm-0 overflow-hidden rounded-lg border border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-800',
          option: state => 'break-words px-3 py-2 ' + (state.isFocused ? 'bg-blue-100 dark:bg-gray-700' : ''),
          noOptionsMessage: () => 'p-2 text-sm',
          loadingMessage: () => 'p-2 text-sm',
        }}
        formatOptionLabel={(option, meta) => meta.context === 'value' ? (tags ? '#' : '') + option.label : (
          <span className='flex items-center gap-2'>
            <span aria-hidden='true' className={'grid size-4 shrink-0 place-items-center rounded border text-xs ' +
              (selectedIds.has(option.value) ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-400')}>
              {selectedIds.has(option.value) && '✓'}
            </span>
            {option.label}
          </span>
        )} />
      <RequestFeedback error={Boolean(resource.error) && 'Could not load ' + label.toLowerCase() + '.'} onRetry={resource.retry} />
    </div>
  );
}

export default Filter;
