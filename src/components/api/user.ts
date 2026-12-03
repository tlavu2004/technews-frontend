import { decodeUser } from '../../domain';
import { dataPayload, errorMessage, readApi, readMessage } from './response';
import { updateSessionUser } from './session';
import { apiFetch } from './client';
import { API_ENDPOINTS } from '../../config';

export const fetchUpdatedUser = async (userId: string) => {
  try {
    const response = await apiFetch(`${API_ENDPOINTS.USERS}/${userId}`, {
      method: 'GET',
      session: true,
      headers: {
        'Content-Type': 'application/json'
      }
    });
    if (response.ok) {
      const result = await readApi(response, dataPayload(decodeUser));
      if (!result.success) return result;
      updateSessionUser(result.data);
      return { success: true, user: result.data };
    } else {
      return { success: false, message: response.statusText };
    }
  } catch (error) {
    return { success: false, message: errorMessage(error, 'Request failed.') };
  }
};

export async function toggleFollow(userId: string) {
  const response = await apiFetch(`${API_ENDPOINTS.USERS}/${userId}/follow`, {
    method: 'POST',
    session: true,
  });
  return readMessage(response);
}

export async function fetchPublicUser(id: string, signal: AbortSignal) {
  const response = await apiFetch(`${API_ENDPOINTS.USERS}/${encodeURIComponent(id)}`, { signal });
  const result = await readApi(response, dataPayload(decodeUser));
  if (!result.success) throw new Error(result.message);
  return result.data;
}
