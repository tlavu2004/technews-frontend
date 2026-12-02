import { decodeUser } from '../../domain';
import { dataPayload, errorMessage, readApi } from './response';
import { getSessionUser, updateSessionUser } from './session';
import { apiFetch } from './client';
import { API_BASE_URL, API_ENDPOINTS } from '../../config';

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

export const followUser = async (userId: string) => {
  try {
    const response = await apiFetch(`${API_ENDPOINTS.USERS}/${userId}/follow`, {
      method: 'POST',
      session: true,
      headers: {
        'Content-Type': 'application/json'
      }
    });
    if (response.ok) {
      const currentUser = getSessionUser();
      if (!currentUser) return { success: false, message: 'Sign in required.' };
      // Create a notification for the followed user
      await apiFetch(`${API_BASE_URL}/notifications`, {
        method: 'POST',
        session: true,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userId: userId,
          message: `User ${currentUser.username} started following you.`,
          type: 'FOLLOW',
          url: `/user/${currentUser._id}` // Set the URL to the user's profile
        })
      });
      return { success: true };
    } else {
      return { success: false, message: response.statusText };
    }
  } catch (error) {
    return { success: false, message: errorMessage(error, 'Request failed.') };
  }
};