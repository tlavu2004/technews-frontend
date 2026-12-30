import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faLock, faPen } from '@fortawesome/free-solid-svg-icons';
import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { API_ENDPOINTS } from '../../config';
import { decodePost, type Post } from '../../domain';
import { askForRejectionReason, askForSelfApprovalReason } from '../../utils/alert';
import { updatePostStatus } from '../api/post';
import { useApiResource } from '../hook/useResource';
import RequestFeedback from './RequestFeedback';

export default function PostReviewActions({ post, editing = false, dirty = false, onDiscard, onReviewed }: { post: Post; editing?: boolean; dirty?: boolean; onDiscard?: () => void; onReviewed: () => void }) {
    const { state } = useLocation();
    const { data: review, error, retry } = useApiResource(
        `${API_ENDPOINTS.POSTS}/${post._id}/working-copy`, decodePost, true,
    );
    const [busy, setBusy] = useState(false);
    const [failure, setFailure] = useState('');
    const lock = useRef(false);
    const current = !!post.reviewVersion && review?.reviewVersion === post.reviewVersion && review.status === 'PENDING' && review.revisionId === post.revisionId &&
        review.title === post.title && review.content === post.content && review.thumbnail === post.thumbnail;
    const needsAnotherReviewer = review?.approvalEligibility === 'OTHER_REVIEWER_REQUIRED';

    const submit = async (status: 'APPROVED' | 'REJECTED') => {
        if (dirty || !current || lock.current || (status === 'APPROVED' && needsAnotherReviewer)) return;
        lock.current = true;
        setFailure('');
        try {
            let reason: string | undefined;
            const prompt = status === 'REJECTED' ? askForRejectionReason(post.title) :
                review?.approvalEligibility === 'REASON_REQUIRED' ? askForSelfApprovalReason() : undefined;
            if (prompt) {
                const result = await prompt;
                if (!result.isConfirmed || typeof result.value !== 'string') return;
                reason = result.value.trim();
            }
            setBusy(true);
            const result = await updatePostStatus(post._id, status, reason, post.revisionId, post.reviewVersion);
            if (result.success) onReviewed();
            else {
                setFailure(result.message || 'Could not update the review.');
                retry();
            }
        } finally {
            lock.current = false;
            setBusy(false);
        }
    };

    const outdated = !!review && !current;
    const blocked = busy ? 'Updating review status…' : outdated ? 'Reload the latest copy before reviewing.' :
        dirty ? 'Save your changes before reviewing this submission.' :
        error ? 'Could not load reviewer permissions.' : !review ? 'Checking reviewer permissions…' : '';
    const approvalBlock = blocked || (needsAnotherReviewer ? 'Another reviewer must approve this submission.' : '');
    const label = outdated ? 'Outdated version' : dirty ? 'Unsaved changes' : post.revisionId ? 'Pending revision' : 'Pending review';
    const description = approvalBlock || (post.revisionId
        ? 'Approving this revision replaces the published version.'
        : null);
    const button = 'inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50';
    const confirmLeave = (event: React.MouseEvent) => {
        if (!dirty || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        if (!window.confirm('Discard unsaved changes and return to the preview?')) event.preventDefault();
        else onDiscard?.();
    };

    return (
        <section aria-label="Review post" aria-busy={busy}
            className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`rounded-lg px-3 py-1 text-sm font-semibold ${outdated
                    ? 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200'
                    : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'}`}>
                    {label}
                </span>
                <Link className="inline-flex items-center gap-2 rounded-lg border border-gray-400 px-3 py-1 text-sm font-medium transition-colors hover:bg-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 dark:hover:bg-gray-800"
                    state={state} onClick={confirmLeave}
                    to={editing ? `/post/${post._id}?review=${post.reviewVersion}` : '/admin/review-posts'}>
                    <span aria-hidden="true">← </span>{editing ? 'Back to preview' : 'Back to Review Posts'}
                </Link>
            </div>
            {description && <p role="status" className="mt-3 text-sm text-gray-700 dark:text-gray-300">{description}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-3">
                {outdated ? <Link state={state} onClick={confirmLeave}
                    to={`/post/${post._id}?revision=1`} className="font-medium underline">Reload latest copy</Link>
                    : !editing && current && !busy && <Link state={{ ...state, editFromApp: true }} to={`/edit/${post._id}?review=${post.reviewVersion}`}
                        className={`${button} border border-gray-400 hover:bg-gray-200 dark:hover:bg-gray-800`}>
                        <FontAwesomeIcon icon={faPen} /> Edit post
                    </Link>}
                <div className="grid w-full grid-cols-2 gap-2 sm:ml-auto sm:w-auto">
                    <span title={blocked || undefined} className={blocked ? 'cursor-not-allowed' : ''}>
                        <button type="button" disabled={!!blocked} onClick={() => void submit('REJECTED')}
                            className={`${button} w-full border border-red-700 text-red-700 enabled:hover:bg-red-700 enabled:hover:text-white dark:border-red-300 dark:text-red-300 dark:enabled:hover:text-white`}>
                            {blocked && <FontAwesomeIcon icon={faLock} />} Reject
                        </button>
                    </span>
                    <span title={approvalBlock || undefined} className={approvalBlock ? 'cursor-not-allowed' : ''}>
                        <button type="button" disabled={!!approvalBlock} onClick={() => void submit('APPROVED')}
                            className={`${button} w-full bg-green-700 text-white enabled:hover:bg-green-800`}>
                            <FontAwesomeIcon icon={approvalBlock ? faLock : faCheck} /> Approve
                        </button>
                    </span>
                </div>
            </div>
            <RequestFeedback error={failure || Boolean(error) && 'Review unavailable.'} onRetry={error ? retry : undefined} />
        </section>
    );
}
