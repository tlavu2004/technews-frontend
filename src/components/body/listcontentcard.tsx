import { populated } from '../../domain';
import type { PostFilters, StatusSelection } from '../hook/useFetchPosts';

interface ListProps {
  fixedTaxonomy?: 'tag' | 'category';
  initialFilters?: PostFilters; onFiltersChange?: (filters: PostFilters) => void;
  width?: string; selectionMode?: boolean; onPostSelect?: (id: string) => void;
  onDelete?: (id: string, title: string, restoreFocus: () => void) => void; selectedPosts?: string[]; authorId?: string | null;
  isEditable?: boolean; status?: StatusSelection; showStatus?: boolean; reviewMode?: boolean;
  isBookmarked?: boolean; reloadVersion?: number; hiddenOnly?: boolean; feedKey?: string; pageSize?: number;
}
import { useEffect, useRef } from 'react';
import ContentCard from '../card/contentcard';
import Filter from '../form/Filter';
import useFetchPosts from '../hook/useFetchPosts';
import RequestFeedback from './RequestFeedback';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSpinner } from '@fortawesome/free-solid-svg-icons';

const ListContentCard = ({ fixedTaxonomy, initialFilters, onFiltersChange, width = 'w-full', selectionMode = false, onPostSelect, onDelete, selectedPosts = [], authorId = null, isEditable = false, status = 'APPROVED', showStatus = false, reviewMode = false, isBookmarked = false, reloadVersion = 0, hiddenOnly = false, feedKey, pageSize }: ListProps) => {
  const { data, page, loading, error, hasMore, loadingMore, loadMore, applyFilters, refresh, retry, filters } = useFetchPosts(1, initialFilters ?? {
    sortField: 'createdAt',
    sortType: 'desc',
    startDate: '',
    endDate: '',
    selectedTags: [],
    selectedCategories: [],
    searchQuery: '',
  }, authorId, status, isBookmarked, reviewMode, reloadVersion, isEditable, hiddenOnly, feedKey, pageSize);
  const sentinel = useRef<HTMLDivElement>(null);

  const isFeed = feedKey !== undefined;
  const autoLoad = isFeed && page > 1 && typeof IntersectionObserver !== 'undefined';

  useEffect(() => {
    if (!autoLoad || loading || loadingMore || error || !hasMore || !sentinel.current) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) loadMore();
    }, { rootMargin: '200px' });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [autoLoad, loading, loadingMore, error, hasMore, loadMore]);

  return (
    <div className={`mx-auto flex min-w-0 max-w-7xl flex-col gap-5 px-4 pb-4 sm:px-6 ${isFeed ? "" : "pt-4"} ${width}`}>
      <Filter fixedTaxonomy={fixedTaxonomy} initialFilters={filters} onApplyFilters={next => { applyFilters(next); onFiltersChange?.(next); }} sticky={isFeed} />
      <div className={reviewMode && data.length === 0 ? 'hidden' : 'grid w-full gap-4 sm:grid-cols-2 xl:grid-cols-3'} aria-busy={loading || loadingMore}>
        {data.map((da, index) => (
          <ContentCard
            ID={da._id}
            key={da._id}
            Title={da.title}
            Image={da.thumbnail}
            lazyImage={index >= 3}
            metadata={da}
            CommentsCount={da.totalCommentsCount}
            ReactionsCount={da.upvotesCount}
            Tags={da.tagsId.flatMap(tag => populated(tag) ?? [])}
            UserProfileImage={populated(da.authorId)?.profile.avatar}
            selectionMode={selectionMode}
            onPostSelect={onPostSelect}
            onDelete={onDelete}
            isSelected={selectedPosts.includes(da._id)}
            Status={da.status} // Pass the status of the post
            revisionId={da.revisionId}
            isHidden={da.isHidden}
            approvalEligibility={da.approvalEligibility}
            showStatus={showStatus} // Pass the showStatus prop
            reviewMode={reviewMode}
            onStatusChange={refresh} // Truyền callback để cập nhật trạng thái
          />
        ))}
      </div>
      <RequestFeedback error={error && 'Could not load posts.'} onRetry={retry}
        loading={loading && 'Loading posts…'} empty={!loading && !loadingMore && data.length === 0 && 'No posts found.'} />
      {autoLoad && <div ref={sentinel} aria-hidden='true' />}
      {autoLoad && loadingMore && <p role='status' className='text-center'>Loading more posts…</p>}
      {isFeed && !loading && !error && !hasMore && data.length > 0 && (
        <p role='status' className='text-center'>You’re caught up.</p>
      )}
      {!autoLoad && hasMore && !loading && !error && (
        <button
          className='bg-blue-700 text-white px-4 py-2 rounded mt-4 self-center flex items-center'
          onClick={loadMore}
          disabled={loadingMore}
        >
          {loadingMore ? (
            <>
              <FontAwesomeIcon icon={faSpinner} spin className='mr-2' />
              Loading...
            </>
          ) : (
            'Load More'
          )}
        </button>
      )}
    </div>
  );
};

export default ListContentCard;
