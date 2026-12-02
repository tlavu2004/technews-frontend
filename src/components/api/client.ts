import axios from 'axios';
import { isObject } from '../../domain';

declare module 'axios' {
    interface AxiosRequestConfig {
        session?: boolean;
    }
}

type SessionRequestInit = RequestInit & { session?: boolean };
import { getSessionToken, requireSignIn } from './session';

function handleExpiredSession(token: string | null, status: number | undefined, data: unknown) {
    if (token && token === getSessionToken() && status === 401 && isObject(data) && data.isExpired === true) {
        requireSignIn('expired');
    }
}

export async function apiFetch(url: string, { session = false, ...options }: SessionRequestInit = {}) {
    const token = session ? getSessionToken() : null;
    const headers = new Headers(options.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);

    const response = await fetch(url, { ...options, headers });
    if (token && response.status === 401) {
        const data: unknown = await response.clone().json().catch(() => null);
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

api.interceptors.response.use(undefined, (error: unknown) => {
    if (!axios.isAxiosError<unknown>(error)) return Promise.reject(error);
    const authorization = error.config?.headers?.get('Authorization');
    if (error.config?.session && typeof authorization === 'string') {
        handleExpiredSession(authorization.slice('Bearer '.length), error.response?.status, error.response?.data);
    }
    return Promise.reject(error);
});
