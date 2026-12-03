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

export async function markNotificationRead(id: string) {
    const response = await apiFetch(`${API_BASE_URL}/notifications/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
        session: true,
    });
    if (!response.ok) throw new Error('Could not mark notification as read.');
    window.dispatchEvent(new Event('notifications-changed'));
}
