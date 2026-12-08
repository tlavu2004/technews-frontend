import { useState, type FormEvent } from 'react';
import { API_BASE_URL } from '../../config';
import { arrayOf, isObject } from '../../domain';
import { apiFetch } from '../api/client';
import { dataPayload, readApi } from '../api/response';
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

    return <main className="mx-auto max-w-2xl space-y-4 p-4">
        <h1 className="text-2xl font-bold">Media settings</h1>
        <RequestFeedback error={failure || (Boolean(error) && 'Could not load media settings.')}
            onRetry={error ? retry : undefined} loading={!data && 'Loading media settings…'} />
        {data && <>
            <form className="space-y-3" onSubmit={save}>
                <p>Changes apply to future deletions. Pictures already in trash keep their original deadline.</p>
                <label className="block font-medium" htmlFor="retention-days">Keep deleted images for (days)</label>
                <div className="flex flex-wrap gap-2">
                    <input id="retention-days" type="number" min={1} max={365} step={1} required
                        disabled={busy} value={input ?? data.retentionDays} onChange={event => setInput(event.target.value)}
                        className="w-28 rounded border p-2 dark:bg-gray-800" />
                    <button type="submit" disabled={busy} className="rounded bg-blue-700 px-4 py-2 font-medium text-white disabled:opacity-50">
                        {busy ? 'Saving…' : 'Save settings'}
                    </button>
                </div>
                {saved && <p role="status">Media settings saved.</p>}
            </form>
            <section className="space-y-2">
                <h2 className="text-lg font-semibold">Change history</h2>
                {data.history.length === 0 && <p>No changes recorded.</p>}
                <ol className="space-y-2">
                    {data.history.slice().reverse().map((entry, index) => <li key={`${entry.at}-${index}`} className="rounded border p-2">
                        <p>{entry.previousDays} → {entry.retentionDays} days</p>
                        <p className="break-words text-sm">Admin {entry.actorId} · {new Date(entry.at).toLocaleString()}</p>
                    </li>)}
                </ol>
            </section>
        </>}
    </main>;
}
