import type { Taxonomy } from '../../domain';
import type { StylesConfig } from 'react-select';
import type { FilterOption, PostFilters } from '../hook/useFetchPosts';
import { decodeTaxonomyList, rankTaxonomy } from './taxonomy';
import RequestFeedback from '../body/RequestFeedback';
import { useApiResource } from '../hook/useResource';
import { lazy, Suspense, useState, useEffect, useRef } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFilter, faChevronDown, faChevronUp } from '@fortawesome/free-solid-svg-icons';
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
    { key: 'search', label: 'Search', value: searchQuery },
    { key: 'sort', label: 'Sort', value: sort },
    { key: 'dates', label: 'Date', value: dates },
    ...selectedTags.map(tag => ({ key: `tag-${tag.value}`, label: 'Tag', value: tag.label })),
    ...selectedCategories.map(category => ({ key: `category-${category.value}`, label: 'Category', value: category.label })),
  ].filter(filter => filter.value);
}

const customStyles: StylesConfig<FilterOption, true> = {
    control: (provided, state) => ({
      ...provided,
      backgroundColor: 'var(--filter-surface)',
      borderColor: state.isFocused ? '#3b82f6' : 'var(--filter-border)',
      color: 'var(--filter-text)',
      '&:hover': {
        borderColor: '#3b82f6',
      },
    }),
    menu: (provided) => ({
      ...provided,
      position: 'relative',
      top: 'auto',
      bottom: 'auto',
      backgroundColor: 'var(--filter-surface)',
      color: 'var(--filter-text)',
    }),
    multiValue: (provided) => ({
      ...provided,
      backgroundColor: 'var(--filter-selection)',
      color: 'var(--filter-text)',
    }),
    multiValueLabel: (provided) => ({
      ...provided,
      color: 'var(--filter-text)',
    }),
    multiValueRemove: (provided) => ({
      ...provided,
      color: 'var(--filter-text)',
      ':hover': {
        backgroundColor: '#3b82f6',
        color: 'var(--filter-text)',
      },
    }),
    placeholder: (provided) => ({
      ...provided,
      color: 'var(--filter-placeholder)',
    }),
    input: (provided) => ({
      ...provided,
      color: 'var(--filter-text)',
    }),
    singleValue: (provided) => ({
      ...provided,
      color: 'var(--filter-text)',
    }),
    option: (provided, state) => ({
      ...provided,
      backgroundColor: state.isFocused ? '#3b82f6' : 'var(--filter-surface)',
      color: state.isFocused ? '#fff' : 'var(--filter-text)',
      '&:hover': {
        backgroundColor: '#3b82f6',
        color: 'var(--filter-text)',
      },
    }),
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
          <button type='submit' className='rounded bg-blue-700 px-3 py-2 font-medium text-white'>Search</button>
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
        <div className='-mt-2 flex flex-wrap items-center gap-2 text-sm'>
          <ul aria-label='Applied filters' className='flex min-w-0 flex-wrap gap-2'>
            {activeFilters.map(({ key, label, value }) => (
              <li key={key} className='max-w-full break-words rounded-md bg-gray-100 px-2.5 py-1 text-gray-800 dark:bg-gray-800 dark:text-gray-100'>
                <span className='font-medium text-gray-600 dark:text-gray-300'>{label}: </span>{value}
              </li>
            ))}
          </ul>
          <button type='button' className='rounded px-2 py-1 underline underline-offset-2 hover:bg-gray-100 dark:hover:bg-gray-800' onClick={clearFilters}>
            Clear filters
          </button>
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
  const [menuOpen, setMenuOpen] = useState(false);
  const id = 'post-' + label.toLowerCase();
  const options = rankTaxonomy(resource.data ?? [], query).map(item => ({ value: item._id, label: item.name }));
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <Select isMulti inputId={id} options={options} value={selected} onChange={onChange}
        onInputChange={setQuery} onMenuOpen={() => setMenuOpen(true)} onMenuClose={() => setMenuOpen(false)}
        onKeyDown={event => { if (event.key === 'Escape' && menuOpen) event.stopPropagation(); }} filterOption={null} styles={customStyles}
        placeholder={'Select ' + label.toLowerCase()} tabSelectsValue={false} maxMenuHeight={160}
        hideSelectedOptions={false} isLoading={!resource.data && !resource.error}
        noOptionsMessage={() => resource.error ? 'Options could not be loaded.' :
          resource.data?.length ? 'No matching ' + label.toLowerCase() + '.' : 'No ' + label.toLowerCase() + ' available.'}
        formatOptionLabel={(option, meta) => meta.context === 'value' ? option.label : (
          <span className="flex items-center gap-2">
            <span aria-hidden="true" className="inline-grid size-4 place-items-center rounded border">
              {selected.some(item => item.value === option.value) ? '✓' : ''}
            </span>
            {option.label}
          </span>
        )} />
      <RequestFeedback error={Boolean(resource.error) && 'Could not load ' + label.toLowerCase() + '.'} onRetry={resource.retry} />
    </div>
  );
}

export default Filter;
