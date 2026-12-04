import { API_ENDPOINTS } from '../../config';
import { arrayOf, decodeModerationEntry, moderationActions } from '../../domain';
import { useApiResource } from '../hook/useResource';
import RequestFeedback from './RequestFeedback';

const decodeHistory = arrayOf(decodeModerationEntry);
const labels: Record<typeof moderationActions[number], string> = {
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
    RETURNED_TO_REVIEW: 'Returned to review',
    RESUBMITTED: 'Resubmitted for review',
};

export default function ModerationHistory({ postId }: { postId: string }) {
    const { data, error, retry } = useApiResource(
        `${API_ENDPOINTS.POSTS}/${encodeURIComponent(postId)}/moderation-history`, decodeHistory, true,
    );
    return (
        <section className="rounded-lg border border-gray-300 p-4 dark:border-gray-700" aria-label="Moderation history">
            <h2 className="mb-2 font-semibold">Moderation history</h2>
            <RequestFeedback error={Boolean(error) && 'Could not load moderation history.'} onRetry={retry}
                loading={!data && 'Loading moderation history…'} empty={data?.length === 0 && 'No moderation actions recorded yet.'} />
            {Boolean(data?.length) && <ol className="space-y-3">
                {data?.slice().reverse().map((entry, index) => (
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
