import { apiFetch } from '../api/client';
import React, { useState, useEffect } from 'react';
import Select from 'react-select';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFilter, faChevronDown, faChevronUp } from '@fortawesome/free-solid-svg-icons';
import { API_ENDPOINTS } from '../../config';

const Filter = ({ onApplyFilters }) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [sortField, setSortField] = useState('createdAt');
  const [activeFilters, setActiveFilters] = useState([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [tagOptions, setTagOptions] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState([]);

  const fetchTags = async () => {
    try {
      const response = await apiFetch(API_ENDPOINTS.TAGS);
      const result = await response.json();
      if (result.success) {
        setTagOptions(result.data.map(tag => ({ value: tag._id, label: tag.name })));
      } else {
        console.error('Error fetching tags:', result.message);
      }
    } catch (error) {
      console.error('Error fetching tags:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await apiFetch(API_ENDPOINTS.CATEGORIES);
      const result = await response.json();
      if (result.success) {
        setCategoryOptions(result.data.map(category => ({ value: category._id, label: category.name })));
      } else {
        console.error('Error fetching categories:', result.message);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  useEffect(() => {
    fetchTags();
    fetchCategories();
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const search = searchQuery.trim();
    onApplyFilters({
      sortField: sortField === 'oldest' ? 'createdAt' : sortField,
      sortType: sortField === 'oldest' ? 'asc' : 'desc',
      startDate,
      endDate,
      selectedTags,
      selectedCategories,
      searchQuery: search,
    });
    setActiveFilters([
      ...(search ? [search] : []),
      ...selectedTags.map(tag => tag.label),
      ...selectedCategories.map(category => category.label),
      ...([startDate, endDate].filter(Boolean)),
      ...(sortField === 'views' ? ['Most viewed'] : sortField === 'oldest' ? ['Oldest first'] : []),
    ]);
    setIsDropdownOpen(false);
  };

  const clearFilters = () => {
    setSortField('createdAt');
    setStartDate('');
    setEndDate('');
    setSelectedTags([]);
    setSelectedCategories([]);
    setSearchQuery('');
    setActiveFilters([]);
    onApplyFilters({ sortField: 'createdAt', sortType: 'desc', startDate: '', endDate: '',
      selectedTags: [], selectedCategories: [], searchQuery: '' });
  };

  const customStyles = {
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
    <div className='relative'>
      <button
        type="button"
        aria-expanded={isDropdownOpen}
        aria-controls="post-filters"
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className='bg-blue-500 text-white px-4 py-2 rounded flex items-center'
      >
        <FontAwesomeIcon icon={faFilter} className='mr-2' />
        Filter
        <FontAwesomeIcon icon={isDropdownOpen ? faChevronUp : faChevronDown} className='ml-2' />
      </button>
      {activeFilters.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span>Applied filters: {activeFilters.join(", ")}</span>
          <button type="button" className="underline" onClick={clearFilters}>Clear filters</button>
        </div>
      )}
      {isDropdownOpen && (
        <div id='post-filters' className='post-filter absolute bg-white dark:bg-gray-800 dark:text-white shadow-lg rounded p-4 mt-2 w-full z-50 max-w-[300px]'>
          <form onSubmit={handleSubmit} className='flex flex-col gap-[20px]'>
            <div className='flex flex-col gap-[10px]'>
              <select aria-label="Sort posts" onChange={(e) => setSortField(e.target.value)} value={sortField} className='p-2 border rounded dark:bg-gray-700 dark:border-gray-600'>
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
              <input type="text" placeholder="Search" onChange={(e) => setSearchQuery(e.target.value)} value={searchQuery} className='p-2 border rounded dark:bg-gray-700 dark:border-gray-600' />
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
            </div>
            <button type="submit" className='bg-blue-500 text-white px-4 py-2 rounded mt-4 self-center'>
              Apply Filters
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default Filter;