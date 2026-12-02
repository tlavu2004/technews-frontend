import { API_BASE_URL } from '../../config';
import { api } from './client';
import { getSessionUser } from './session';

export async function fetchNotifications(signal) {
    const recipient = getSessionUser();
    if (!recipient) return [];

    const response = await api.get(`${API_BASE_URL}/notifications/${recipient._id}`, {
        session: true,
        signal
    });
    return response.data.data;
}
