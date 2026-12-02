import { arrayOf, decodeNotification } from '../../domain';
import { dataPayload, parseApi } from './response';
import { API_BASE_URL } from '../../config';
import { api } from './client';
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
