import { getSessionUser } from '../api/session';
import { apiFetch } from '../api/client';
import { useState, useEffect } from 'react';
import { API_ENDPOINTS } from '../../config';

const useFetchPosts = (initialPage, initialFilters, authorId = null, status = 'APPROVED', isBookmarked = false, reviewMode = false, reloadVersion = 0) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(initialPage);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filters, setFilters] = useState(initialFilters);
  const [error, setError] = useState(false);

  const [revision, setRevision] = useState(0);
  const queryKey = JSON.stringify([status, reloadVersion]);
  const [previousQueryKey, setPreviousQueryKey] = useState(queryKey);

  if (previousQueryKey !== queryKey) {
    setPreviousQueryKey(queryKey);
    setPage(initialPage);
    setData([]);
    setLoading(true);
    setError(false);
  }

  const fetchPosts = async (page, filters, authorId, status, isBookmarked, signal) => {
    const { sortField, sortType, startDate, endDate, selectedTags, selectedCategories, searchQuery } = filters;

    const requestBody = {
      startDate,
      endDate,
      tagIds: selectedTags.map(tag => tag.value),
      categoryIds: selectedCategories.map(category => category.value),
      search: searchQuery,
      authorId: authorId, // Include authorId in the request body
      isBookmarked: isBookmarked // Include isBookmarked in the request body
    };

    if (status !== null) {
      requestBody.status = Array.isArray(status) ? status : [status]; // Include status in the request body if not null
    }

    if (isBookmarked) {
      const user = getSessionUser();
      if (!user) {
        setData([]);
        setHasMore(false);
        setLoading(false);
        return;
      }
      requestBody.bookmarkedByUserId = user._id;
    }

    try {
      const response = await apiFetch(`${API_ENDPOINTS.SEARCH_POSTS}?size=9&page=${page}&sortField=${sortField}&sortType=${sortType}`, {
        method: 'POST',
        signal,
        session: Boolean(authorId || isBookmarked || reviewMode),
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      if (signal.aborted) return;
      if (result.success) {
        if (page === 1) {
          setData(result.data); // Reset data when fetching the first page
        } else {
          setData(prevData => [...prevData, ...result.data]);
        }
        setHasMore(page < result.totalItems);
      } else setError(true);
    } catch (error) {
      if (!signal.aborted) setError(true);
    } finally {
      if (!signal.aborted) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchPosts(page, filters, authorId, status, isBookmarked, controller.signal);
    return () => controller.abort();
  }, [page, filters, authorId, status, isBookmarked, reviewMode, revision, reloadVersion]);

  const loadMore = () => {
    setLoadingMore(true);
    setPage(prevPage => prevPage + 1);
  };

  const applyFilters = (newFilters) => {
    setPage(1);
    setLoading(true);
    setError(false);
    setData([]); // Reset data when applying new filters
    setFilters(newFilters);
  };

  const refresh = (updatedPost) => {
    if (updatedPost) {
      const statuses = status === null ? null : [status].flat();
      setData(previous => previous.flatMap(post => {
        if (post._id !== updatedPost._id) return [post];
        if (statuses && !statuses.includes(updatedPost.status)) return [];
        return [{ ...post, status: updatedPost.status, rejectionReason: updatedPost.rejectionReason }];
      }));
    }
    setPage(1);
    setLoading(true);
    setError(false);
    setRevision(value => value + 1);
  };

  const retry = () => {
    setError(false);
    if (page === 1) setLoading(true);
    else setLoadingMore(true);
    setRevision(value => value + 1);
  };

  return { data, loading, error, hasMore, loadingMore, loadMore, applyFilters, refresh, retry };
};

export default useFetchPosts;
