import { getSessionUser, updateSessionUser } from './session';
import { apiFetch } from './client';
import { API_ENDPOINTS } from '../../config';

export const fetchUpdatedUser = async (userId) => {
  try {
    const response = await apiFetch(`${API_ENDPOINTS.USERS}/${userId}`, {
      method: 'GET',
      session: true,
      headers: {
        'Content-Type': 'application/json'
      }
    });
    if (response.ok) {
      const result = await response.json();
      updateSessionUser(result.data);
      return { success: true, user: result.data };
    } else {
      return { success: false, message: response.statusText };
    }
  } catch (error) {
    return { success: false, message: error.message };
  }
};

export const followUser = async (userId) => {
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
      // Create a notification for the followed user
      await apiFetch(`${API_ENDPOINTS.NOTIFICATIONS}`, {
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
    return { success: false, message: error.message };
  }
};