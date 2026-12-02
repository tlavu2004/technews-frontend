import { apiFetch } from './client';
import { API_ENDPOINTS } from '../../config';

export const updatePostStatus = async (postId, newStatus, reason) => {

  try {
    const response = await apiFetch(`${API_ENDPOINTS.POSTS}/${postId}/status`, {
      method: 'PATCH',
      session: true,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ status: newStatus, reason })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Error updating post status:', error);
    return { success: false, message: error.message };
  }
};