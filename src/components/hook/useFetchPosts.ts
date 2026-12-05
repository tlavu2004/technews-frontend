import { decodePostList, type Post, type PostState, type PostStatus } from '../../domain';
import { readApi } from '../api/response';

export type FilterOption = { value: string; label: string };
export type PostFilters = {
  sortField: 'createdAt' | 'views'; sortType: 'asc' | 'desc';
  startDate: string; endDate: string; searchQuery: string;
  selectedTags: readonly FilterOption[]; selectedCategories: readonly FilterOption[];
};
export type StatusSelection = PostStatus | PostStatus[] | null;
import { getSessionUser } from '../api/session';
import { apiFetch } from '../api/client';
import { useState, useEffect } from 'react';
import { API_ENDPOINTS } from '../../config';

const useFetchPosts = (initialPage: number, initialFilters: PostFilters, authorId: string | null = null, status: StatusSelection = 'APPROVED', isBookmarked = false, reviewMode = false, reloadVersion = 0, workingCopies = false, hiddenOnly = false) => {
  const [data, setData] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(initialPage);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filters, setFilters] = useState(initialFilters);
  const [error, setError] = useState(false);

  const [revision, setRevision] = useState(0);
  const queryKey = JSON.stringify([status, reloadVersion, hiddenOnly]);
  const [previousQueryKey, setPreviousQueryKey] = useState(queryKey);

  if (previousQueryKey !== queryKey) {
    setPreviousQueryKey(queryKey);
    setPage(initialPage);
    setData([]);
    setLoading(true);
    setError(false);
  }

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const fetchPosts = async () => {
      const { sortField, sortType, startDate, endDate, selectedTags, selectedCategories, searchQuery } = filters;

      const requestBody = {
        startDate,
        endDate,
        tagIds: selectedTags.map(tag => tag.value),
        categoryIds: selectedCategories.map(category => category.value),
        search: searchQuery,
        authorId: authorId, // Include authorId in the request body
        isBookmarked,
        reviewMode,
        workingCopies,
        hiddenOnly,
        status: status === null ? undefined : Array.isArray(status) ? status : [status],
        bookmarkedByUserId: isBookmarked ? getSessionUser()?._id : undefined
      };

      if (isBookmarked && !requestBody.bookmarkedByUserId) {
        setData([]);
        setHasMore(false);
        setLoading(false);
        return;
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

        const result = await readApi(response, decodePostList);
        if (signal.aborted) return;
        if (result.success) {
          if (page === 1) {
            setData(result.data); // Reset data when fetching the first page
          } else {
            setData(prevData => [...prevData, ...result.data]);
          }
          setHasMore(page < result.totalItems);
        } else setError(true);
      } catch {
        if (!signal.aborted) setError(true);
      } finally {
        if (!signal.aborted) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    };
    fetchPosts();
    return () => controller.abort();
  }, [page, filters, authorId, status, isBookmarked, reviewMode, revision, reloadVersion, workingCopies, hiddenOnly]);

  const loadMore = () => {
    setLoadingMore(true);
    setPage(prevPage => prevPage + 1);
  };

  const applyFilters = (newFilters: PostFilters) => {
    setPage(1);
    setLoading(true);
    setError(false);
    setData([]); // Reset data when applying new filters
    setFilters(newFilters);
  };

  const refresh = (updatedPost?: PostState) => {
    if (updatedPost) {
      const statuses = status === null ? null : [status].flat();
      setData(previous => previous.flatMap(post => {
        if (post._id !== updatedPost._id) return [post];
        if (hiddenOnly && !updatedPost.isHidden) return [];
        if (statuses && !statuses.includes(updatedPost.status)) return [];
        return [{ ...post, ...updatedPost }];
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
