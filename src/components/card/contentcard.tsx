import usePopover from '../hook/usePopover';
import { populated } from '../../domain';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFolderOpen, faEye, faPen, faTrash, faGear, faGlobe, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import type { Post, PostState, PostStatus, Taxonomy } from '../../domain';
import AvatarImage from './AvatarImage';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Tag from './tag';
import DatePost from './datepost';
import ControlCard from './controlcard';
import PostImage from './PostImage';
import { setEmergencyVisibility, updatePostStatus } from '../api/post';
import { askForVisibilityReason, showSuccessAlert, showDeniedAlert } from '../../utils/alert';

const emptyTags: Taxonomy[] = [];

const ContentCard = ({
  ID,
  Title = 'This is Title',
  Tags = emptyTags,
  metadata,
  Image,
  lazyImage = false,
  CommentsCount,
  ReactionsCount,
  UserProfileImage,
  selectionMode = false,
  onPostSelect,
  isSelected = false,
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
  onPostSelect?: (id: string) => void; isSelected?: boolean; Status?: PostStatus;
  showStatus?: boolean; reviewMode?: boolean;
  revisionId?: string; isHidden?: boolean; approvalEligibility?: PostState['approvalEligibility'];
  onDelete?: (id: string, title: string, restoreFocus: () => void) => void; onStatusChange?: (post: PostState) => void;
}) => {
  const navigate = useNavigate();
  const { key, pathname, search } = useLocation();
  const state = { articleSource: pathname + search, ...(reviewMode && { reviewKey: key }) };
  const editState = { ...state, editFromApp: true };
  const category = populated(metadata.categoryId);
  const actionClass = 'flex items-center gap-2 rounded-md px-3 py-2 no-underline hover:bg-gray-100 focus-visible:outline dark:border-gray-600 dark:hover:bg-gray-700';
  const status = initialStatus;
  const { reviewVersion } = metadata;
  const query = reviewMode && status === 'PENDING' && reviewVersion ? '?review=' + reviewVersion : '';
  const previewUrl = `/post/${ID}${query || (revisionId ? '?revision=1' : '')}`;
  const canReview = reviewMode && status !== 'APPROVED' && !(revisionId && status === 'REJECTED');
  const [savingStatus, setSavingStatus] = useState(false);
  const reviewLock = useRef(false);
  const actions = usePopover();
  const moreTags = usePopover();
  const restoreActionFocus = () => {
    const button = actions.trigger.current;
    const target = button?.getClientRects().length ? button : document.getElementById('main-content');
    target?.focus();
  };

  const handleNavigate = () => {
    if (!selectionMode) navigate(previewUrl, { state });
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
        void showSuccessAlert('Success', 'Status updated successfully', true, restoreActionFocus);
      } else {
        console.error('Failed to update status:', result.message);
        showDeniedAlert('Error', result.message || 'Failed to update status', restoreActionFocus);
      }
    } catch (error) {
      console.error('Error updating status:', error);
      showDeniedAlert('Error', 'An unexpected error occurred', restoreActionFocus);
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
      const dialog = await askForVisibilityReason(Title, hidden, restoreActionFocus);
      if (!dialog.isConfirmed || typeof dialog.value !== 'string') return;
      setSavingStatus(true);
      const result = await setEmergencyVisibility(ID, hidden, dialog.value.trim());
      if (result.success) {
        onStatusChange?.(result.data);
        showSuccessAlert('Success', hidden ? 'Post hidden from the public.' : 'Post restored to the public.', true, restoreActionFocus);
      } else {
        showDeniedAlert('Error', result.message || 'Could not update post visibility.', restoreActionFocus);
      }
    } catch {
      showDeniedAlert('Error', 'Could not update post visibility. Try again.', restoreActionFocus);
    } finally {
      reviewLock.current = false;
      setSavingStatus(false);
    }
  };

  const tagsArray = Array.isArray(Tags) ? Tags : emptyTags;
  const row = useRef<HTMLDivElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(tagsArray.length);
  useLayoutEffect(() => {
    const list = row.current;
    const measure = ruler.current;
    if (!list || !measure) return;
    const fit = () => {
      const widths = [...measure.children].map(chip => chip.getBoundingClientRect().width);
      const more = widths.pop() ?? 0;
      const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
      const total = widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(0, widths.length - 1);
      if (total <= list.clientWidth) { setVisible(widths.length); return; }
      let used = 0;
      let count = 0;
      for (const width of widths) {
        const next = used + (count ? gap : 0) + width;
        if (next + gap + more > list.clientWidth) break;
        used = next;
        count++;
      }
      setVisible(count);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(list);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [tagsArray]);
  const statusColor = status === 'APPROVED' ? 'bg-green-500' : status === 'PENDING' ? 'bg-yellow-500' : 'bg-red-500';

  return (
    <>
      <div
        className={`relative flex flex-col p-4 rounded-2xl w-full min-w-0 min-h-[320px] border bg-slate-100 text-gray-800 border-gray-400 dark:bg-gray-800 dark:text-white dark:border-gray-700 hover:border-gray-600 cursor-pointer ${isSelected ? 'ring-2 ring-blue-500' : ''}`}
        onClick={event => {
          if (!(event.target instanceof Element) || event.target.closest('[data-card-popover]')) return;
          if (selectionMode) return handleSelect();
          if (!event.target.closest('a,button,input,[role="button"]')) {
            handleNavigate();
          }
        }}
      >
        <div className="flex flex-col px-2 justify-between items-start flex-1">
          <div className='flex flex-col w-full'>
            <div className='mb-2 flex flex-row items-center gap-1.5 sm:gap-3'>
              <div className='flex justify-center items-center size-8 shrink-0'>
                <AvatarImage className='rounded-full w-full h-full' src={UserProfileImage} alt="" />
              </div>
              {showStatus && (
                <div className={`text-sm ${statusColor} text-white font-bold py-1 px-2 rounded`}>
                  {status}
                </div>
              )}
              {revisionId && showStatus && <span className="ml-auto min-w-0 rounded-md bg-blue-50 px-1.5 py-0.5 text-right text-[11px] leading-3 text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                <strong className="block">Revision</strong>
                <span className="block truncate font-semibold" title={isHidden ? 'Published version hidden' : 'Published version is live'}>
                  {isHidden ? 'Published version hidden' : 'Published version is live'}
                </span>
              </span>}
              {selectionMode && (
                <input type="checkbox" aria-label={`Select ${Title}`} checked={isSelected}
                  onChange={handleSelect} onClick={event => event.stopPropagation()} />
              )}
            </div>
            <div className='flex min-w-0 items-center justify-between gap-2'>
            {selectionMode ? (
              <p className='break-words text-xl font-bold'>{Title}</p>
            ) : (
              <Link state={state} to={previewUrl} title={Title} className='min-w-0 truncate text-xl font-bold hover:underline focus-visible:outline'>{Title}</Link>
            )}
            {!selectionMode && (reviewMode || onDelete) && (
              <div className="relative shrink-0" data-card-popover>
                <button type="button" ref={actions.trigger} aria-expanded={actions.isOpen}
                  aria-controls={actions.isOpen ? actions.panelId : undefined} onClick={actions.toggle}
                  aria-label="Post actions" title="Post actions"
                  className="grid size-9 place-items-center rounded-md border hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-700">
                  <FontAwesomeIcon icon={faGear} />
                </button>
                {actions.isOpen && <div ref={actions.panel} id={actions.panelId}
                  className="absolute right-0 top-full z-20 mt-1 w-max max-w-[70vw] rounded-lg border bg-white p-1 text-sm shadow-lg dark:border-gray-600 dark:bg-gray-900">
                  <Link state={state} className={actionClass} to={previewUrl}><FontAwesomeIcon icon={faEye} />{revisionId ? 'Preview revision' : reviewMode ? 'Preview post' : status === 'APPROVED' && !isHidden ? 'View published post' : 'View post'}</Link>
                  {revisionId && <Link state={state} className={actionClass} to={`/post/${ID}`}><FontAwesomeIcon icon={faGlobe} />{isHidden ? 'View hidden post' : 'View published post'}</Link>}
                  <Link state={editState} className={actionClass} to={`/edit/${ID}${query}`}><FontAwesomeIcon icon={faPen} />Edit post</Link>
                  {onDelete && <button type="button" className={actionClass + ' w-full text-red-700 dark:text-red-300'} onClick={() => { actions.close(); onDelete(ID, Title, restoreActionFocus); }}><FontAwesomeIcon icon={faTrash} />Delete post</button>}
                  {canReview && !revisionId && status !== 'PENDING' && <button type="button" className={actionClass} disabled={savingStatus} onClick={() => { actions.close(true); void returnToReview(); }}>Return to review</button>}
                  {reviewMode && (status === 'APPROVED' || revisionId) && <button type="button" className={actionClass + ' w-full disabled:opacity-50'} disabled={savingStatus} onClick={() => { actions.close(); void handleVisibility(); }}><FontAwesomeIcon icon={isHidden ? faEye : faEyeSlash} />{isHidden ? 'Restore post' : 'Hide post'}</button>}
                </div>}
              </div>
            )}
            </div>
            {canReview && approvalEligibility === 'OTHER_REVIEWER_REQUIRED' && <p>Another reviewer must approve this submission.</p>}
            {isHidden && <p className='mt-2 text-sm font-semibold'>Hidden from the public</p>}
            {!selectionMode && showStatus && status === 'REJECTED' && (
              <Link state={state} className='mt-2 inline-block text-sm underline' to={`${previewUrl}#moderation-history`}>View rejection reason</Link>
            )}
          </div>
          <div className='flex flex-col items-start w-full'>
            <div className='flex w-full flex-col items-start gap-1.5 py-2'>
              {category && <span title={category.name} className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                <FontAwesomeIcon icon={faFolderOpen} /><span className="truncate">{category.name}</span>
              </span>}
              {!tagsArray.length && <span className="text-xs text-gray-600 dark:text-gray-400">No tags</span>}
              <div ref={row} className="relative flex w-full items-center gap-1.5">
                <div aria-hidden="true" className="invisible absolute inset-x-0 h-0 overflow-hidden">
                  <div ref={ruler} className="flex w-max items-center gap-1.5">
                    {tagsArray.map(tag => <Tag key={tag._id} tagName={'#' + tag.name} />)}
                    <span className="rounded-md border px-2 py-1 text-xs">…</span>
                  </div>
                </div>
                {tagsArray.slice(0, visible).map(tag => <Tag key={tag._id}
                  to={!selectionMode && status === 'APPROVED' && !revisionId && !isHidden && tag.isActive ? '/tags/' + tag._id : undefined}
                  tagName={'#' + tag.name} />)}
                {tagsArray.length > visible && <div className="relative" data-card-popover>
                  <button type="button" ref={moreTags.trigger} aria-expanded={moreTags.isOpen}
                    aria-controls={moreTags.isOpen ? moreTags.panelId : undefined} onClick={moreTags.toggle}
                    className="rounded-md border px-2 py-1 text-xs" aria-label="More tags">…</button>
                  {moreTags.isOpen && <div ref={moreTags.panel} id={moreTags.panelId}
                    className="absolute left-0 top-full z-10 w-44 max-w-[65vw] break-words rounded-md border bg-white p-2 text-xs shadow-lg dark:bg-gray-900">
                    {tagsArray.slice(visible).map(tag => '#' + tag.name).join(', ')}
                  </div>}
                </div>}
              </div>
            </div>
            <div className='pb-2'>
              <DatePost post={metadata} />
            </div>
          </div>
        </div>
        <div className='w-full'>
          <PostImage src={Image} alt="" loading={lazyImage ? 'lazy' : 'eager'} decoding="async" className='rounded-xl object-cover w-full max-h-[160px]' />
        </div>
        {savingStatus && <p role="status">Updating review status…</p>}
        {!isHidden && <ControlCard canShare={status === 'APPROVED'} vote={ReactionsCount} comment={CommentsCount} postId={ID} />}
      </div>
    </>
  );
};

export default ContentCard;
