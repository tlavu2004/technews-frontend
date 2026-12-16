import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { API_ENDPOINTS } from '../../config';
import { decodePost, type Post } from '../../domain';
import { askForRejectionReason, askForSelfApprovalReason } from '../../utils/alert';
import { updatePostStatus } from '../api/post';
import { useApiResource } from '../hook/useResource';
import RequestFeedback from './RequestFeedback';

export default function PostReviewActions({ post, onReviewed }: { post: Post; onReviewed: () => void }) {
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
        if (!current || lock.current || (status === 'APPROVED' && needsAnotherReviewer)) return;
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

    return (
        <section aria-label="Review post" aria-busy={busy}
            className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                    Pending review
                </span>
                <Link className="rounded px-2 py-1 text-sm font-medium text-gray-700 no-underline hover:bg-gray-200 focus-visible:outline focus-visible:outline-2 dark:text-gray-200 dark:hover:bg-gray-800"
                    state={state} to="/admin/review-posts"><span aria-hidden="true">← </span>Back to Review Posts</Link>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
                <button type="button" disabled={!current || busy || needsAnotherReviewer} onClick={() => void submit('APPROVED')}
                    className="rounded-md bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50">Approve</button>
                <button type="button" disabled={!current || busy} onClick={() => void submit('REJECTED')}
                    className="rounded-md border border-red-700 px-4 py-2 font-medium text-red-700 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 dark:border-red-300 dark:text-red-300 dark:hover:bg-red-950">Reject</button>
            </div>
            {needsAnotherReviewer && <p className="mt-2 text-sm">Another reviewer must approve this submission.</p>}
            {review && !current && <p className="mt-2 text-sm">The review copy has changed. Reload the post before reviewing.</p>}
            {busy && <p role="status" className="mt-2 text-sm">Updating review status…</p>}
            <RequestFeedback error={failure || (Boolean(error) && 'Could not load reviewer permissions.')}
                onRetry={error ? retry : undefined} loading={!review && 'Checking reviewer permissions…'} />
        </section>
    );
}
