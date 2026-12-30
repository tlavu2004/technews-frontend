import { decodePostState, type PostStatus } from '../../domain';
import { dataPayload, errorMessage, readApi, readMessage } from './response';
import { apiFetch } from './client';
import { API_ENDPOINTS } from '../../config';

export async function deletePostsById(postIds: string[]) {
  const response = await apiFetch(API_ENDPOINTS.POSTS, {
    method: 'DELETE',
    session: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ postIds }),
  });
  return readMessage(response);
}

export async function resubmitPost(postId: string, revisionId?: string) {
  const response = await apiFetch(`${API_ENDPOINTS.POSTS}/${encodeURIComponent(postId)}/resubmit`, {
    method: 'POST',
    session: true,
    ...(revisionId && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ revisionId }) }),
  });
  return readApi(response, dataPayload(decodePostState));
}

export async function setEmergencyVisibility(postId: string, hidden: boolean, reason: string) {
  const response = await apiFetch(`${API_ENDPOINTS.POSTS}/${encodeURIComponent(postId)}/emergency-visibility`, {
    method: 'PATCH',
    session: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ hidden, reason }),
  });
  return readApi(response, dataPayload(decodePostState));
}

export const updatePostStatus = async (postId: string, newStatus: PostStatus, reason?: string, revisionId?: string, reviewVersion?: string) => {

  try {
    const response = await apiFetch(`${API_ENDPOINTS.POSTS}/${postId}/status`, {
      method: 'PATCH',
      session: true,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ status: newStatus, reason, revisionId, reviewVersion })
    });

    const result = await readApi(response, dataPayload(decodePostState));
    return result;
  } catch (error) {
    console.error('Error updating post status:', error);
    return { success: false as const, message: errorMessage(error, 'Could not update post.'), isExpired: false };
  }
};
