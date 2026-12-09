import { useEffect, useState, type FormEvent } from 'react';
import { API_BASE_URL } from '../../config';
import { arrayOf, isObject } from '../../domain';
import { apiFetch } from '../api/client';
import { dataPayload, readApi } from '../api/response';
import { fetchPublicUser } from '../api/user';
import { useApiResource } from '../hook/useResource';
import RequestFeedback from '../body/RequestFeedback';

const endpoint = `${API_BASE_URL}/users/media/settings`;
const decodeHistory = arrayOf(value => {
    if (!isObject(value) || typeof value.previousDays !== 'number' || typeof value.retentionDays !== 'number' ||
        typeof value.actorId !== 'string' || typeof value.at !== 'string') throw new Error('Invalid media history.');
    return { previousDays: value.previousDays, retentionDays: value.retentionDays, actorId: value.actorId, at: value.at };
});
function decodeSettings(value: unknown) {
    if (!isObject(value) || typeof value.retentionDays !== 'number') throw new Error('Invalid media settings.');
    return { retentionDays: value.retentionDays, history: decodeHistory(value.history) };
}

export default function MediaSettings() {
    const { data, setData, error, retry } = useApiResource(endpoint, decodeSettings, true);
    const [input, setInput] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [failure, setFailure] = useState('');
    const [saved, setSaved] = useState(false);
    const [actorNames, setActorNames] = useState<Record<string, string>>({});
    const history = data?.history;

    useEffect(() => {
        if (!history?.length) return;
        const controller = new AbortController();
        const actorIds = [...new Set(history.map(entry => entry.actorId))];

        void Promise.allSettled(actorIds.map(async id => {
            const user = await fetchPublicUser(id, controller.signal);
            return [id, user.profile.name?.trim() || (user.username ? `@${user.username}` : 'Admin')] as const;
        })).then(results => {
            if (controller.signal.aborted) return;
            setActorNames(Object.fromEntries(results.flatMap(result => result.status === 'fulfilled' ? [result.value] : [])));
        });

        return () => controller.abort();
    }, [history]);

    const save = async (event: FormEvent) => {
        event.preventDefault();
        if (!data || busy) return;
        setBusy(true);
        setSaved(false);
        setFailure('');
        try {
            const response = await apiFetch(endpoint, {
                method: 'PATCH', session: true, headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ retentionDays: input === null ? data.retentionDays : Number(input) }),
            });
            const result = await readApi(response, dataPayload(decodeSettings));
            if (!result.success) throw new Error(result.message);
            setData(result.data);
            setInput(null);
            setSaved(true);
        } catch (error) {
            setFailure(error instanceof Error ? error.message : 'Could not save media settings.');
        } finally {
            setBusy(false);
        }
    };

    return <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <h1 className="text-2xl font-bold">Media settings</h1>
        <RequestFeedback error={failure || (Boolean(error) && 'Could not load media settings.')}
            onRetry={error ? retry : undefined} loading={!data && 'Loading media settings…'} />
        {data && <>
            <form className="space-y-3 rounded-xl border border-gray-300 p-4 dark:border-gray-700 sm:p-5" onSubmit={save} aria-busy={busy}>
                <label className="block text-lg font-semibold" htmlFor="retention-days">Keep deleted images for (days)</label>
                <p id="retention-help" className="text-sm text-gray-600 dark:text-gray-300">
                    Changes apply to future deletions. Pictures already in trash keep their original deadline.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                    <input id="retention-days" type="number" min={1} max={365} step={1} required
                        aria-describedby="retention-help"
                        disabled={busy} value={input ?? data.retentionDays} onChange={event => setInput(event.target.value)}
                        className="min-h-10 w-28 rounded-md border border-gray-400 px-3 dark:border-gray-600 dark:bg-gray-800" />
                    <button type="submit" disabled={busy} className="min-h-10 rounded-md bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800 disabled:opacity-50">
                        {busy ? 'Saving…' : 'Save settings'}
                    </button>
                </div>
                {saved && <p role="status" className="flex items-center gap-2 rounded-md border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900 dark:border-green-900 dark:bg-green-950 dark:text-green-200">
                    <span aria-hidden="true">✓</span> Media settings saved.
                </p>}
            </form>
            <section className="space-y-3 rounded-xl border border-gray-300 p-4 dark:border-gray-700 sm:p-5">
                <h2 className="text-lg font-semibold">Change history</h2>
                {data.history.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">No changes recorded.</p>}
                <ol className="divide-y divide-gray-200 dark:divide-gray-700">
                    {data.history.slice().reverse().map((entry, index) => <li key={`${entry.at}-${index}`} className="space-y-1 py-3 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                            <p className="font-semibold tabular-nums">{entry.previousDays} → {entry.retentionDays} days</p>
                            <time dateTime={entry.at} className="text-sm text-gray-600 dark:text-gray-300">{new Date(entry.at).toLocaleString()}</time>
                        </div>
                        <p className="break-words text-sm text-gray-600 dark:text-gray-300">{actorNames[entry.actorId] ?? 'Admin'}</p>
                    </li>)}
                </ol>
            </section>
        </>}
    </main>;
}
