import { API_ENDPOINTS } from '../../config';
import { arrayOf, decodeModerationEntry, moderationActions } from '../../domain';
import { useApiResource } from '../hook/useResource';
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import RequestFeedback from './RequestFeedback';

const decodeHistory = arrayOf(decodeModerationEntry);
const labels: Record<typeof moderationActions[number], string> = {
    APPROVED: 'Approved',
    SELF_APPROVED: 'Self-approved (single reviewer)',
    EMERGENCY_HIDDEN: 'Hidden from the public',
    EMERGENCY_RESTORED: 'Restored to the public',
    REJECTED: 'Rejected',
    RETURNED_TO_REVIEW: 'Returned to review',
    RESUBMITTED: 'Resubmitted for review',
};

export default function ModerationHistory({ postId, rejectionReason }: { postId: string; rejectionReason?: string }) {
    const { data, error, retry } = useApiResource(
        `${API_ENDPOINTS.POSTS}/${encodeURIComponent(postId)}/moderation-history`, decodeHistory, true,
    );
    const sectionRef = useRef<HTMLElement>(null);
    const { hash } = useLocation();
    useEffect(() => {
        if (hash === '#moderation-history') {
            sectionRef.current?.focus({ preventScroll: true });
            sectionRef.current?.scrollIntoView({ block: 'start' });
        }
    }, [hash]);
    const entries = data?.slice().reverse() ?? [];
    const latestRejection = entries.find(entry => entry.action === 'REJECTED');
    return (
        <section ref={sectionRef} id="moderation-history" tabIndex={-1}
            className="scroll-mt-24 rounded-lg border border-gray-300 p-4 dark:border-gray-700" aria-label="Moderation history">
            <h2 className="mb-2 font-semibold">Moderation history</h2>
            {rejectionReason && rejectionReason !== latestRejection?.reason &&
                <p className="whitespace-pre-wrap break-words">Rejection reason: {rejectionReason}</p>}
            <RequestFeedback error={Boolean(error) && 'Could not load moderation history.'} onRetry={retry}
                loading={!data && 'Loading moderation history…'} empty={data?.length === 0 && 'No moderation actions recorded yet.'} />
            {entries.length > 0 && <ol className="space-y-3">
                {entries.map((entry, index) => (
                    <li key={`${entry.at}-${index}`} className="border-t border-gray-200 pt-2 dark:border-gray-700">
                        <p className="font-medium">{labels[entry.action]} · Round {entry.round}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300">
                            @{entry.actorUsername} · <time dateTime={entry.at}>{new Date(entry.at).toLocaleString()}</time>
                        </p>
                        {entry.reason && <p className="whitespace-pre-wrap break-words">{entry.reason}</p>}
                    </li>
                ))}
            </ol>}
        </section>
    );
}
