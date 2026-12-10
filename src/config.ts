const configuredBase: unknown = import.meta.env.VITE_API_BASE_URL;
export const API_BASE_URL = (typeof configuredBase === 'string' && configuredBase ? configuredBase : 'http://localhost:3000/api/v1').replace(/\/+$/, '');

export const API_ENDPOINTS = {
    SEARCH_POSTS: `${API_BASE_URL}/posts/search`,
    SIGNUP: `${API_BASE_URL}/auth/sign-up`,
    SIGNIN: `${API_BASE_URL}/auth/sign-in`,
    USERS: `${API_BASE_URL}/users`,
    POSTS: `${API_BASE_URL}/posts`,
    COMMENTS: `${API_BASE_URL}/posts/:id/comments`,
    COMMENT: `${API_BASE_URL}/comments`,
    VIEW: `${API_BASE_URL}/posts/:id/view`,
    TAGS: `${API_BASE_URL}/tags`,
    CATEGORIES: `${API_BASE_URL}/categories`,
    UPVOTE: `${API_BASE_URL}/posts/:id/upvote`,
    DOWNVOTE: `${API_BASE_URL}/posts/:id/downvote`,
    BOOKMARK: `${API_BASE_URL}/posts/:id/bookmark`,
    UPLOAD_POST_IMAGE: `${API_BASE_URL}/posts/uploads`
};
