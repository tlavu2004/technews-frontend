import { arrayOf, decodeNotification } from '../../domain';
import { dataPayload, parseApi } from './response';
import { API_BASE_URL } from '../../config';
import { api, apiFetch } from './client';
import { getSessionUser } from './session';

export async function fetchNotifications(signal?: AbortSignal) {
    const recipient = getSessionUser();
    if (!recipient) return [];

    const response = await api.get<unknown>(`${API_BASE_URL}/notifications/${recipient._id}`, {
        session: true,
        signal
    });
    const result = parseApi(response.data, dataPayload(arrayOf(decodeNotification)));
    if (!result.success) throw new Error(result.message);
    return result.data;
}

export async function fetchUnreadCount(signal: AbortSignal) {
    const response = await api.get<unknown>(`${API_BASE_URL}/notifications/unread-count`, {
        session: true,
        signal,
    });
    const result = parseApi(response.data, dataPayload(value => {
        if (typeof value !== 'object' || value === null || !('count' in value) ||
            typeof value.count !== 'number' || !Number.isSafeInteger(value.count) || value.count < 0) {
            throw new Error('Invalid unread count.');
        }
        return value.count;
    }));
    if (!result.success) throw new Error(result.message);
    return result.data;
}

export async function markNotificationRead(id: string) {
    const response = await apiFetch(`${API_BASE_URL}/notifications/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
        session: true,
    });
    if (!response.ok) throw new Error('Could not mark notification as read.');
    window.dispatchEvent(new Event('notifications-changed'));
}

export async function streamNotificationChanges(signal: AbortSignal, onChange: () => void) {
    const response = await apiFetch(`${API_BASE_URL}/notifications/stream`, {
        session: true,
        signal,
        headers: { Accept: 'text/event-stream' },
    });
    if (response.status === 401 || response.status === 403) return false;
    if (!response.ok || !response.body || !response.headers.get('content-type')?.includes('text/event-stream')) {
        await response.body?.cancel();
        throw new Error('Notification stream unavailable.');
    }

    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    let event = '';
    try {
        while (!signal.aborted) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += value;
            let newline = buffer.indexOf('\n');
            while (newline !== -1) {
                const line = buffer.slice(0, newline).replace(/\r$/, '');
                buffer = buffer.slice(newline + 1);
                if (line.startsWith('event:')) event = line.slice(6).trim();
                if (!line) {
                    if (event === 'notifications-changed' && !signal.aborted) onChange();
                    event = '';
                }
                newline = buffer.indexOf('\n');
            }
        }
    } finally {
        reader.releaseLock();
    }
    return true;
}
