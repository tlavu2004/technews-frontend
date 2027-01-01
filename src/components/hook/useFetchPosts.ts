import { decodeFeedPage, decodePostList, type Post, type PostState, type PostStatus } from '../../domain';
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
import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { API_ENDPOINTS } from '../../config';

type FeedSnapshot = {
  key: string; data: Post[]; page: number; filters: PostFilters;
  pageSize: number; hasMore: boolean; nextCursor: string | null; scroll: number;
};

// Keep one recent entry per public list type. A reload fetches fresh posts.
const feedSnapshots: Partial<Record<"home" | "taxonomy", FeedSnapshot>> = {};

const feedFilterStorageKey = 'technews.news-feed.filters';

export function isPostFilters(input: unknown): input is PostFilters {
  if (!input || typeof input !== 'object') return false;
  const value = input as Partial<PostFilters>;
  const options = (items: unknown): items is FilterOption[] => Array.isArray(items) &&
      items.every(item => item && typeof item.value === 'string' && typeof item.label === 'string');
  return (value.sortField === 'createdAt' || value.sortField === 'views') &&
        (value.sortType === 'asc' || value.sortType === 'desc') &&
        typeof value.startDate === 'string' && typeof value.endDate === 'string' &&
        typeof value.searchQuery === 'string' && options(value.selectedTags) && options(value.selectedCategories);
}

function readFeedFilters(storageKey: string, defaults: PostFilters): PostFilters {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
    if (!saved || typeof saved !== 'object') return defaults;
    const value = saved as Partial<PostFilters>;
    if (isPostFilters(value)) {
      return {
        sortField: value.sortField, sortType: value.sortType, startDate: value.startDate,
        endDate: value.endDate, searchQuery: value.searchQuery,
        selectedTags: defaults.selectedTags.length ? defaults.selectedTags : value.selectedTags,
        selectedCategories: defaults.selectedCategories.length ? defaults.selectedCategories : value.selectedCategories,
      };
    }
  } catch {
    // Feed remains usable when session storage is blocked or malformed.
  }
  return defaults;
}

const useFetchPosts = (initialPage: number, initialFilters: PostFilters, authorId: string | null = null, status: StatusSelection = 'APPROVED', isBookmarked = false, reviewMode = false, reloadVersion = 0, workingCopies = false, hiddenOnly = false, feedKey?: string, pageSize = 9) => {
  const feedType = feedKey?.startsWith('taxonomy:') ? 'taxonomy' : 'home';
  // Exclude the history entry key so a reload or a fresh visit restores this taxonomy.
  const storageKey = feedKey && feedType === 'taxonomy'
    ? 'technews.filters.' + feedKey.slice(0, feedKey.lastIndexOf(':'))
    : feedFilterStorageKey;
  const [snapshot] = useState(() => {
    const entry = feedSnapshots[feedType];
    return entry?.key === feedKey ? entry : undefined;
  });
  const [restored] = useState(() => snapshot?.pageSize === pageSize ? snapshot : undefined);
  const [data, setData] = useState<Post[]>(restored?.data ?? []);
  const [loading, setLoading] = useState(!restored);
  const [page, setPage] = useState(restored?.page ?? initialPage);
  const [hasMore, setHasMore] = useState(restored?.hasMore ?? true);
  const nextCursor = useRef(restored?.nextCursor ?? null);
  const requestedCursor = useRef<string | null>(null);
  const loadingNext = useRef(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filters, setFilters] = useState(() => snapshot?.filters ?? (feedKey === undefined ? initialFilters : readFeedFilters(storageKey, initialFilters)));
  const [error, setError] = useState(false);

  const [revision, setRevision] = useState(0);
  const [previousPageSize, setPreviousPageSize] = useState(pageSize);
  if (previousPageSize !== pageSize) {
    setPreviousPageSize(pageSize);
    setRevision(value => value + 1);
    setPage(initialPage);
    setData([]);
    setLoading(true);
    setLoadingMore(false);
    setError(false);
  }
  const queryKey = JSON.stringify([status, reloadVersion, hiddenOnly]);
  const [previousQueryKey, setPreviousQueryKey] = useState(queryKey);

  if (previousQueryKey !== queryKey) {
    setPreviousQueryKey(queryKey);
    setPage(initialPage);
    setData([]);
    setLoading(true);
    setError(false);
  }

  const cursorMode = feedKey !== undefined && filters.sortField === 'createdAt';

  useLayoutEffect(() => {
    if (restored?.pageSize === pageSize) window.scrollTo(0, restored.scroll);
  }, [restored, pageSize]);

  const previousSize = useRef(pageSize);
  useLayoutEffect(() => {
    if (previousSize.current === pageSize) return;
    previousSize.current = pageSize;
    requestedCursor.current = null;
    nextCursor.current = null;
    loadingNext.current = false;
    window.scrollTo(0, 0);
  }, [pageSize]);

  useLayoutEffect(() => {
    if (feedKey === undefined || loading || loadingMore || error) return;
    const snapshot = { key: feedKey, data, page, pageSize, filters, hasMore, nextCursor: nextCursor.current, scroll: window.scrollY };
    feedSnapshots[feedType] = snapshot;
    const saveScroll = () => { snapshot.scroll = window.scrollY; };
    window.addEventListener('scroll', saveScroll, { passive: true });
    return () => window.removeEventListener('scroll', saveScroll);
  }, [feedKey, feedType, data, page, pageSize, filters, hasMore, loading, loadingMore, error]);

  useEffect(() => {
    if (restored && revision === 0 && page === restored.page && filters === restored.filters) return;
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
        const pagination = cursorMode ? `cursor=${encodeURIComponent(requestedCursor.current ?? '')}` : `page=${page}`;
        const response = await apiFetch(`${API_ENDPOINTS.SEARCH_POSTS}?size=${pageSize}&${pagination}&sortField=${sortField}&sortType=${sortType}`, {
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

        const result = await readApi<ReturnType<typeof decodeFeedPage> | ReturnType<typeof decodePostList>>(response, cursorMode ? decodeFeedPage : decodePostList);
        if (signal.aborted) return;
        if (result.success) {
          if ('nextCursor' in result) nextCursor.current = result.nextCursor;
          if (page === 1) {
            setData(result.data); // Reset data when fetching the first page
          } else {
            setData(prevData => {
              if (feedKey === undefined) return [...prevData, ...result.data];
              const seen = new Set(prevData.map(post => post._id));
              const fresh = result.data.filter(post => {
                if (seen.has(post._id)) return false;
                seen.add(post._id);
                return true;
              });
              return [...prevData, ...fresh];
            });
          }
          setHasMore('nextCursor' in result ? result.nextCursor !== null : page < result.totalItems);
        } else setError(true);
      } catch {
        if (!signal.aborted) setError(true);
      } finally {
        if (!signal.aborted) {
          loadingNext.current = false;
          setLoading(false);
          setLoadingMore(false);
        }
      }
    };
    fetchPosts();
    return () => controller.abort();
  }, [page, filters, authorId, status, isBookmarked, reviewMode, revision, reloadVersion, workingCopies, hiddenOnly, cursorMode, feedKey, pageSize, restored]);

  const loadMore = () => {
    if (loading || loadingNext.current || error || !hasMore) return;
    loadingNext.current = true;
    requestedCursor.current = nextCursor.current;
    setLoadingMore(true);
    setPage(prevPage => prevPage + 1);
  };

  const applyFilters = (newFilters: PostFilters) => {
    if (feedKey !== undefined) {
      delete feedSnapshots[feedType];
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(newFilters));
      } catch {
        // Keep the newly applied filters in memory if the tab cannot write storage.
      }
      window.scrollTo(0, 0);
    }
    requestedCursor.current = null;
    nextCursor.current = null;
    loadingNext.current = false;
    setLoadingMore(false);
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
    requestedCursor.current = null;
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

  return { data, page, loading, error, hasMore, loadingMore, loadMore, applyFilters, refresh, retry, filters };
};

export default useFetchPosts;
