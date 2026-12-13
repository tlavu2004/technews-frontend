import type { StylesConfig } from 'react-select';
import type { FilterOption, PostFilters } from '../hook/useFetchPosts';
import { arrayOf, decodeTaxonomy } from '../../domain';
import { dataPayload, readApi } from '../api/response';
import { apiFetch } from '../api/client';
import { lazy, Suspense, useState, useEffect } from 'react';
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

const Filter = ({ initialFilters, onApplyFilters, sticky = false }: { initialFilters: PostFilters; onApplyFilters: (filters: PostFilters) => void; sticky?: boolean }) => {
  const [optionsRequested, setOptionsRequested] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [sortField, setSortField] = useState<'createdAt' | 'views' | 'oldest'>(initialFilters.sortType === 'asc' ? 'oldest' : initialFilters.sortField);
  const activeFilters = filterLabels(initialFilters);
  const [startDate, setStartDate] = useState(initialFilters.startDate);
  const [endDate, setEndDate] = useState(initialFilters.endDate);
  const [selectedTags, setSelectedTags] = useState(initialFilters.selectedTags);
  const [selectedCategories, setSelectedCategories] = useState(initialFilters.selectedCategories);
  const [searchQuery, setSearchQuery] = useState(initialFilters.searchQuery);
  const [optionRevision, setOptionRevision] = useState(0);
  const [optionError, setOptionError] = useState(false);
  const [optionLoading, setOptionLoading] = useState(true);
  const [tagOptions, setTagOptions] = useState<readonly FilterOption[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<readonly FilterOption[]>([]);

  useEffect(() => {
    if (!optionsRequested) return;
    const controller = new AbortController();
    setOptionLoading(true);
    setOptionError(false);
    Promise.all([API_ENDPOINTS.TAGS, API_ENDPOINTS.CATEGORIES].map(async url => {
      const response = await apiFetch(url, { signal: controller.signal });
      const result = await readApi(response, dataPayload(arrayOf(decodeTaxonomy)));
      if (!response.ok || !result.success) throw new Error('Could not load filter options.');
      return result.data.map(item => ({ value: item._id, label: item.name }));
    })).then(([tags, categories]) => {
      if (controller.signal.aborted) return;
      setTagOptions(tags);
      setCategoryOptions(categories);
    }).catch(() => {
      if (!controller.signal.aborted) setOptionError(true);
    }).finally(() => {
      if (!controller.signal.aborted) setOptionLoading(false);
    });
    return () => controller.abort();
  }, [optionRevision, optionsRequested]);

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
    setIsDropdownOpen(false);
  };

  const clearFilters = () => {
    setSortField('createdAt');
    setStartDate('');
    setEndDate('');
    setSelectedTags([]);
    setSelectedCategories([]);
    setSearchQuery('');
    setIsDropdownOpen(false);
    onApplyFilters({ sortField: 'createdAt', sortType: 'desc', startDate: '', endDate: '',
      selectedTags: [], selectedCategories: [], searchQuery: '' });
  };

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

  return (
    <>
      <form role='search' onSubmit={handleSubmit}
        className={sticky ? 'md:sticky md:top-[57px] md:z-40 md:bg-white md:py-2 dark:md:bg-[#0e1217]' : undefined}>
        <div className='relative flex flex-wrap items-stretch gap-2'>
          <label htmlFor='post-search' className='sr-only'>Search posts</label>
          <input id='post-search' type='search' value={searchQuery} onChange={event => setSearchQuery(event.target.value)}
            placeholder='Search posts' className='min-w-0 flex-1 rounded border px-3 py-2 dark:border-gray-600 dark:bg-gray-800' />
          <button type='submit' className='rounded bg-blue-700 px-3 py-2 font-medium text-white'>Search</button>
          <button
            type="button"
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
            <div id='post-filters' className='post-filter absolute right-0 top-full z-50 mt-2 w-full max-w-xs rounded-lg border border-gray-200 bg-white p-4 shadow-lg dark:border-gray-600 dark:bg-gray-800 dark:text-white'>
              <div className='flex flex-col gap-4'>
                <div className='flex flex-col gap-[10px]'>
                  <select aria-label="Sort posts" onChange={event => {
                    const value = event.currentTarget.value;
                    if (value === 'createdAt' || value === 'views' || value === 'oldest') setSortField(value);
                  }} value={sortField} className='p-2 border rounded dark:bg-gray-700 dark:border-gray-600'>
                    <option value="createdAt">Most Recent</option>
                    <option value="views">Most Viewed</option>
                    <option value="oldest">Oldest</option>
                  </select>
                  <div className='flex flex-col gap-[10px]'>
                    <label className='text-gray-700 dark:text-gray-300'>Start Date</label>
                    <input type="date" onChange={(e) => setStartDate(e.target.value)} value={startDate} max={endDate || undefined} aria-label="Start date" className='p-2 border rounded dark:bg-gray-700 dark:border-gray-600' />
                    <label className='text-gray-700 dark:text-gray-300'>End Date</label>
                    <input type="date" onChange={(e) => setEndDate(e.target.value)} value={endDate} min={startDate || undefined} aria-label="End date" className='p-2 border rounded dark:bg-gray-700 dark:border-gray-600' />
                  </div>
                  <Suspense fallback={<p role="status">Loading tag and category filters…</p>}>
                    <Select
                      isMulti
                      aria-label="Filter by tags"
                      options={tagOptions}
                      onChange={setSelectedTags}
                      value={selectedTags}
                      placeholder="Select Tags"
                      styles={customStyles}
                      className='w-full'
                    />
                    <Select
                      isMulti
                      aria-label="Filter by categories"
                      options={categoryOptions}
                      onChange={setSelectedCategories}
                      value={selectedCategories}
                      placeholder="Select Categories"
                      styles={customStyles}
                      className='w-full'
                    />
                  </Suspense>
                </div>
                {optionLoading && <p role='status'>Loading filters…</p>}
                {optionError && <div><p role='alert'>Could not load tags and categories.</p>
                  <button type='button' className='underline' onClick={() => setOptionRevision(value => value + 1)}>Retry filter options</button></div>}
                <button type="submit" className='bg-blue-700 text-white px-4 py-2 rounded mt-4 self-center'>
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

export default Filter;
