import React from 'react';
import ContentCard from '../card/contentcard.jsx';
import Filter from '../form/Filter.jsx';
import useFetchPosts from '../hook/useFetchPosts';
import RequestFeedback from './RequestFeedback';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSpinner } from '@fortawesome/free-solid-svg-icons';

const ListContentCard = ({ width = 'w-full', selectionMode = false, onPostSelect, onDelete, selectedPosts = [], authorId = null, isEditable = false, status = 'APPROVED', showStatus = false, reviewMode = false, isBookmarked = false, reloadVersion = 0 }) => {
  const { data, loading, error, hasMore, loadingMore, loadMore, applyFilters, refresh, retry } = useFetchPosts(1, {
    sortField: 'createdAt',
    sortType: 'desc',
    startDate: '',
    endDate: '',
    selectedTags: [],
    selectedCategories: [],
    searchQuery: '',
  }, authorId, status, isBookmarked, reviewMode, reloadVersion);

  return (
    <div className={`mx-auto flex min-w-0 max-w-7xl flex-col gap-5 p-4 sm:px-6 ${width}`}>
      <Filter onApplyFilters={applyFilters} />
      <div className='grid w-full gap-4 sm:grid-cols-2 xl:grid-cols-3' aria-busy={loading || loadingMore}>
        {data.map((da, index) => (
          <ContentCard
            ID={da._id}
            key={da._id}
            Title={da.title}
            Image={da.thumbnail}
            lazyImage={index >= 3}
            Author={da.authorId.profile.name}
            Date={da.createdAt}
            Description={da.content}
            Url={da.url}
            CommentsCount={da.totalCommentsCount}
            ReactionsCount={da.upvotesCount}
            ReadingTime={da.readingTime}
            Tags={da.tagsId}
            Category={da.categoryId}
            UserProfileImage={da.authorId.profile.avatar}
            Organization={da.organization ? da.organization.name : null}
            selectionMode={selectionMode}
            onPostSelect={onPostSelect}
            onDelete={onDelete}
            isSelected={selectedPosts.includes(da._id)}
            isEditable={isEditable}
            Status={da.status} // Pass the status of the post
            rejectionReason={da.rejectionReason}
            showStatus={showStatus} // Pass the showStatus prop
            reviewMode={reviewMode}
            onStatusChange={refresh} // Truyền callback để cập nhật trạng thái
          />
        ))}
      </div>
      <RequestFeedback error={error && 'Could not load posts.'} onRetry={retry}
        loading={loading && 'Loading posts…'} empty={!loading && !loadingMore && data.length === 0 && 'No posts found.'} />
      {hasMore && !loading && !error && (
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
