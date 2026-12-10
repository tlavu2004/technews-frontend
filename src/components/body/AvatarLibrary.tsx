import { useRef, useState } from 'react';
import { faRotateRight } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { API_BASE_URL } from '../../config';
import { arrayOf, decodeUser, isObject } from '../../domain';
import { confirmAvatarDeletion } from '../../utils/alert';
import { apiFetch } from '../api/client';
import { dataPayload, readApi } from '../api/response';
import { updateSessionUser } from '../api/session';
import AvatarImage from '../card/AvatarImage';
import { useApiResource } from '../hook/useResource';
import RequestFeedback from './RequestFeedback';

const endpoint = `${API_BASE_URL}/users/avatar/library`;
const deadlineFormat = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
type Action = 'use' | 'default' | 'delete' | 'restore' | 'purge';
const decodeLibrary = arrayOf(value => {
    if (!isObject(value) || typeof value.id !== 'string' || typeof value.url !== 'string' ||
        typeof value.active !== 'boolean' || (value.state !== 'available' && value.state !== 'deleted' && value.state !== 'purging')) {
        throw new Error('Invalid avatar library response.');
    }
    return { id: value.id, url: value.url, active: value.active, state: value.state,
        purgeAfter: typeof value.purgeAfter === 'string' ? value.purgeAfter : undefined };
});

export default function AvatarLibrary({ disabled, usesDefaultAvatar, onProfileChange }: {
    disabled: boolean; usesDefaultAvatar: boolean; onProfileChange: (avatar: string) => void;
}) {
    const { data, error, retry } = useApiResource(endpoint, decodeLibrary, true);
    const [busy, setBusy] = useState(false);
    const [showTrash, setShowTrash] = useState(false);
    const [failure, setFailure] = useState('');
    const [message, setMessage] = useState('');
    const lock = useRef(false);
    const items = data?.filter(item => showTrash ? item.state !== 'available' : item.state === 'available');

    const change = async (action: Action, id?: string) => {
        if (disabled || lock.current) return;
        lock.current = true;
        setBusy(true);
        setFailure('');
        setMessage('');
        try {
            if (action === 'purge' && !(await confirmAvatarDeletion()).isConfirmed) return;
            const response = await apiFetch(endpoint, {
                method: 'PATCH', session: true, headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action, id }),
            });
            const result = await readApi(response, dataPayload(decodeUser));
            if (!result.success) throw new Error(result.message);
            if (action === 'use' || action === 'default') {
                updateSessionUser(result.data);
                onProfileChange(result.data.profile.avatar);
            }
            setMessage(action === 'purge' ? 'Permanent deletion queued. Refresh to check its progress.' :
                action === 'delete' ? 'Picture moved to trash.' : action === 'restore' ? 'Picture restored to your library.' :
                    action === 'default' ? 'Default profile picture is now active.' : 'Selected picture is now your profile picture.');
            retry();
        } catch (error) {
            setFailure(error instanceof Error ? error.message : 'Could not update your avatar library.');
        } finally {
            lock.current = false;
            setBusy(false);
        }
    };

    const button = 'rounded border border-current px-2 py-1 text-sm hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800';
    const tabButton = 'min-h-9 rounded-md px-3 text-sm font-semibold aria-pressed:bg-blue-700 aria-pressed:text-white hover:bg-gray-200 dark:hover:bg-gray-700 aria-pressed:hover:bg-blue-700 dark:aria-pressed:hover:bg-blue-700';
    const loading = !data && !error;
    return (
        <section className="mt-4 space-y-3 rounded-lg border border-gray-300 p-4 dark:border-gray-700" aria-busy={busy}>
            <h2 className="font-semibold">Avatar library</h2>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div role="group" aria-label="Avatar library view" className="inline-flex gap-1 rounded-lg bg-gray-100 p-1 dark:bg-gray-800">
                    <button type="button" className={tabButton} aria-pressed={!showTrash} onClick={() => setShowTrash(false)}>Available</button>
                    <button type="button" className={tabButton} aria-pressed={showTrash} onClick={() => setShowTrash(true)}>Trash</button>
                </div>
                <div className="flex items-center gap-2">
                    <button type="button" className={`min-h-9 ${usesDefaultAvatar
                        ? 'rounded border border-blue-700 bg-blue-700 px-2 py-1 text-sm font-semibold text-white'
                        : button}`} disabled={disabled || busy || usesDefaultAvatar} onClick={() => void change('default')}>
                        {usesDefaultAvatar ? 'Default avatar active' : 'Use default avatar'}
                    </button>
                    {showTrash && <button type="button" className={`${button} grid size-9 place-items-center`}
                        aria-label="Refresh avatar library" title="Refresh avatar library" disabled={busy || loading} onClick={retry}>
                        <FontAwesomeIcon icon={faRotateRight} aria-hidden="true" className={loading ? 'motion-safe:animate-spin' : undefined} />
                    </button>}
                </div>
            </div>
            {message && <p role="status" className={`flex items-start gap-2 rounded-md border px-3 py-2 text-sm ${
                message.startsWith('Permanent deletion queued')
                    ? 'border-blue-300 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-200'
                    : 'border-green-300 bg-green-50 text-green-900 dark:border-green-900 dark:bg-green-950 dark:text-green-200'
            }`}><span aria-hidden="true">{message.startsWith('Permanent deletion queued') ? 'ⓘ' : '✓'}</span>{message}</p>}
            <RequestFeedback error={failure || (Boolean(error) && 'Could not load your avatar library.')}
                onRetry={error ? retry : undefined} loading={!data && 'Loading pictures…'}
                empty={items?.length === 0 && (showTrash ? 'Trash is empty.' : 'No pictures in your library yet.')} />
            <ul className="grid gap-3 sm:grid-cols-2">
                {items?.map(item => {
                    const expired = item.purgeAfter ? Date.parse(item.purgeAfter) <= Date.now() : false;
                    const queued = item.state === 'purging' || (item.state === 'deleted' && expired);
                    return <li key={item.id} className="space-y-2 rounded border border-gray-300 p-3 dark:border-gray-700">
                        <AvatarImage src={item.url} alt="Saved profile picture" className="size-16 rounded-full object-cover" />
                        {item.active ? <p className="text-sm font-semibold">Current picture</p> :
                            queued ? <p className="text-sm">Pending permanent deletion</p> :
                                <div className="flex flex-wrap gap-2">
                                    {item.state === 'available' ? <>
                                        <button type="button" className={button} disabled={disabled || busy} onClick={() => void change('use', item.id)}>Use picture</button>
                                        <button type="button" className={button} disabled={disabled || busy} onClick={() => void change('delete', item.id)}>Move to trash</button>
                                    </> : <button type="button" className={button} disabled={disabled || busy} onClick={() => void change('restore', item.id)}>Restore</button>}
                                    <button type="button" className={button} disabled={disabled || busy} onClick={() => void change('purge', item.id)}>Delete permanently</button>
                                </div>}
                        {!queued && item.state === 'deleted' && item.purgeAfter && <p className="text-sm">
                            Restore by: <time dateTime={item.purgeAfter}>{deadlineFormat.format(new Date(item.purgeAfter))}</time>
                        </p>}
                    </li>;
                })}
            </ul>
        </section>
    );
}
