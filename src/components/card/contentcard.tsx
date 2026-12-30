import { populated } from '../../domain';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFolderOpen, faEye, faPen, faTrash } from '@fortawesome/free-solid-svg-icons';
import type { Post, PostState, PostStatus, Taxonomy } from '../../domain';
import AvatarImage from './AvatarImage';
import React, { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Tag from './tag';
import DatePost from './datepost';
import ControlCard from './controlcard';
import PostImage from './PostImage';
import { setEmergencyVisibility, updatePostStatus } from '../api/post';
import { askForVisibilityReason, showSuccessAlert, showDeniedAlert } from '../../utils/alert';

const ContentCard = ({
  ID,
  Title = 'This is Title',
  Tags = [],
  metadata,
  Image,
  lazyImage = false,
  CommentsCount,
  ReactionsCount,
  UserProfileImage,
  selectionMode = false,
  onPostSelect,
  isSelected = false,
  isEditable = false,
  Status: initialStatus,
  revisionId,
  isHidden = false,
  approvalEligibility,
  showStatus = false,
  reviewMode = false,
  onDelete,
  onStatusChange
}: {
  ID: string; Title?: string; Tags?: Taxonomy[]; metadata: Post; Image?: string; lazyImage?: boolean;
  CommentsCount?: number; ReactionsCount?: number; UserProfileImage?: string; selectionMode?: boolean;
  onPostSelect?: (id: string) => void; isSelected?: boolean; isEditable?: boolean; Status?: PostStatus;
  showStatus?: boolean; reviewMode?: boolean;
  revisionId?: string; isHidden?: boolean; approvalEligibility?: PostState['approvalEligibility'];
  onDelete?: (id: string, title: string) => void; onStatusChange?: (post: PostState) => void;
}) => {
  const navigate = useNavigate();
  const { key, pathname, search } = useLocation();
  const state = { articleSource: pathname + search, ...(reviewMode && { reviewKey: key }) };
  const editState = { ...state, editFromApp: true };
  const category = populated(metadata.categoryId);
  const actionClass = 'inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-2 py-1 no-underline hover:bg-gray-100 focus-visible:outline dark:border-gray-600 dark:hover:bg-gray-700';
  const status = initialStatus;
  const { reviewVersion } = metadata;
  const query = reviewMode && status === 'PENDING' && reviewVersion ? '?review=' + reviewVersion : '';
  const previewUrl = `/post/${ID}${query || (revisionId ? '?revision=1' : '')}`;
  const canReview = reviewMode && status !== 'APPROVED' && !(revisionId && status === 'REJECTED');
  const [savingStatus, setSavingStatus] = useState(false);
  const reviewLock = useRef(false);

  const handleNavigate = () => {
    if (!selectionMode) {
      if (isEditable) {
        navigate(`/edit/${ID}${query}`, { state: editState });
      } else {
        navigate(previewUrl, { state });
      }
    }
  };

  const handleSelect = () => {
    if (selectionMode && onPostSelect) {
      onPostSelect(ID);
    }
  };

  const returnToReview = async () => {
    if (reviewLock.current) return;
    reviewLock.current = true;

    try {
      setSavingStatus(true);
      const result = await updatePostStatus(ID, 'PENDING');
      if (result.success) {
        onStatusChange?.(result.data);
        showSuccessAlert('Success', 'Status updated successfully');
      } else {
        console.error('Failed to update status:', result.message);
        showDeniedAlert('Error', result.message || 'Failed to update status');
      }
    } catch (error) {
      console.error('Error updating status:', error);
      showDeniedAlert('Error', 'An unexpected error occurred');
    } finally {
      reviewLock.current = false;
      setSavingStatus(false);
    }
  };

  const handleVisibility = async () => {
    if (reviewLock.current) return;
    reviewLock.current = true;
    const hidden = !isHidden;
    try {
      const dialog = await askForVisibilityReason(Title, hidden);
      if (!dialog.isConfirmed || typeof dialog.value !== 'string') return;
      setSavingStatus(true);
      const result = await setEmergencyVisibility(ID, hidden, dialog.value.trim());
      if (result.success) {
        onStatusChange?.(result.data);
        showSuccessAlert('Success', hidden ? 'Post hidden from the public.' : 'Post restored to the public.');
      } else {
        showDeniedAlert('Error', result.message || 'Could not update post visibility.');
      }
    } catch {
      showDeniedAlert('Error', 'Could not update post visibility. Try again.');
    } finally {
      reviewLock.current = false;
      setSavingStatus(false);
    }
  };

  const tagsArray = Array.isArray(Tags) ? Tags : [];
  const statusColor = status === 'APPROVED' ? 'bg-green-500' : status === 'PENDING' ? 'bg-yellow-500' : 'bg-red-500';

  return (
    <>
      <div
        className={`relative flex flex-col p-4 rounded-2xl w-full min-w-0 min-h-[320px] border bg-slate-100 text-gray-800 border-gray-400 dark:bg-gray-800 dark:text-white dark:border-gray-700 hover:border-gray-600 ${reviewMode ? 'cursor-pointer' : ''} ${isSelected ? 'ring-2 ring-blue-500' : ''}`}
        onClick={event => {
          if (selectionMode) return handleSelect();
          if (reviewMode && event.target instanceof Element && !event.target.closest('a,button,input,[role="button"]')) {
            navigate(previewUrl, { state });
          }
        }}
      >
        <div className="flex flex-col px-2 justify-between items-start flex-1">
          <div className='flex flex-col w-full'>
            <div className='flex flex-row items-center gap-4'>
              <div className='flex justify-center items-center size-8'>
                <AvatarImage className='rounded-full w-full h-full' src={UserProfileImage} alt="" />
              </div>
              {showStatus && (
                <div className={`text-sm ${statusColor} text-white font-bold py-1 px-2 rounded`}>
                  {status}
                </div>
              )}
              {selectionMode && (
                <input type="checkbox" aria-label={`Select ${Title}`} checked={isSelected}
                  onChange={handleSelect} onClick={event => event.stopPropagation()} />
              )}
            </div>
            {selectionMode ? (
              <p className='break-words text-xl font-bold'>{Title}</p>
            ) : (
              <Link state={isEditable ? editState : state} to={isEditable ? `/edit/${ID}${query}` : previewUrl} className='break-words text-xl font-bold hover:underline focus-visible:underline focus-visible:outline'>{Title}</Link>
            )}
            {!selectionMode && (reviewMode || onDelete) && (
              <div className='mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm'>
                <Link state={state} className={actionClass} to={previewUrl}><FontAwesomeIcon icon={faEye} />{revisionId ? 'Preview revision' : reviewMode ? 'Preview post' : 'View post'}</Link>
                {revisionId && <Link state={state} className='underline' to={`/post/${ID}`}>{isHidden ? 'View hidden post' : 'View published post'}</Link>}
                <Link state={editState} className={actionClass} to={`/edit/${ID}${query}`}><FontAwesomeIcon icon={faPen} />Edit post</Link>
                {onDelete && <button type='button' className={actionClass + ' text-red-700 dark:text-red-300'} onClick={() => onDelete(ID, Title)}><FontAwesomeIcon icon={faTrash} />Delete post</button>}
                {canReview && !revisionId && status !== 'PENDING' && (
                  <button type='button' className='underline' disabled={savingStatus} onClick={returnToReview}>Return to review</button>
                )}
                {canReview && approvalEligibility === 'OTHER_REVIEWER_REQUIRED' &&
                  <p className='w-full'>Another reviewer must approve this submission.</p>}
                {reviewMode && (status === 'APPROVED' || revisionId) &&
                  <button type='button' className='rounded border border-current px-2 py-1 font-medium disabled:opacity-50'
                    disabled={savingStatus} onClick={handleVisibility}>{isHidden ? 'Restore post' : 'Hide post'}</button>}
              </div>
            )}
            {isHidden && <p className='mt-2 text-sm font-semibold'>Hidden from the public</p>}
            {revisionId && showStatus && <p className='mt-2 text-sm'>
              {isHidden ? 'Revision · Review can continue while the post is hidden' : 'Revision · Published version is live'}
            </p>}
            {!selectionMode && showStatus && status === 'REJECTED' && (
              <Link state={state} className='mt-2 inline-block text-sm underline' to={`${previewUrl}#moderation-history`}>View rejection reason</Link>
            )}
          </div>
          <div className='flex flex-col items-start w-full'>
            <div className='flex flex-wrap gap-2 py-2'>
              {category && <span title={category.name} className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                <FontAwesomeIcon icon={faFolderOpen} /><span className="truncate">{category.name}</span>
              </span>}
              {tagsArray.slice(0, 3).map((tag) => (
                <Tag key={tag._id} to={!selectionMode && status === 'APPROVED' && !revisionId && !isHidden && tag.isActive ? '/tags/' + tag._id : undefined} tagName={`#${tag.name}`} />
              ))}
              {tagsArray.length > 3 && (
                <Tag key="more-tags" tagName={`+${tagsArray.length - 3} more`} />
              )}
            </div>
            <div className='pb-2'>
              <DatePost post={metadata} />
            </div>
          </div>
        </div>
        <div className='w-full cursor-pointer' onClick={reviewMode ? undefined : handleNavigate}>
          <PostImage src={Image} alt="" loading={lazyImage ? 'lazy' : 'eager'} decoding="async" className='rounded-xl object-cover w-full max-h-[160px]' />
        </div>
        {savingStatus && <p role="status">Updating review status…</p>}
        {!isHidden && <ControlCard canShare={status === 'APPROVED'} vote={ReactionsCount} comment={CommentsCount} postId={ID} />}
      </div>
    </>
  );
};

export default ContentCard;
