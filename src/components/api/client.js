import axios from 'axios';
import { getSessionToken, requireSignIn } from './session';

function handleExpiredSession(token, status, data) {
    if (token && token === getSessionToken() && status === 401 && data?.isExpired === true) {
        requireSignIn('expired');
    }
}

export async function apiFetch(url, { session = false, ...options } = {}) {
    const token = session ? getSessionToken() : null;
    const headers = new Headers(options.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);

    const response = await fetch(url, { ...options, headers });
    if (token && response.status === 401) {
        const data = await response.clone().json().catch(() => null);
        handleExpiredSession(token, response.status, data);
    }
    return response;
}

export const api = axios.create();

api.interceptors.request.use((config) => {
    const token = config.session ? getSessionToken() : null;
    if (token) config.headers.set('Authorization', `Bearer ${token}`);
    return config;
});

api.interceptors.response.use(undefined, (error) => {
    const authorization = error.config?.headers?.get('Authorization');
    if (error.config?.session && authorization) {
        handleExpiredSession(authorization.slice('Bearer '.length), error.response?.status, error.response?.data);
    }
    return Promise.reject(error);
});
