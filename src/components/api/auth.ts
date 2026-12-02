import type { NavigateFunction } from 'react-router-dom';
import { decodeSession } from '../../domain';
import { readApi, readMessage } from './response';
import { clearSession } from './session';
import { apiFetch } from './client';
import { API_BASE_URL, API_ENDPOINTS } from '../../config';

export const signup = async (username: string, email: string, password: string) => {
    const response = await apiFetch(API_ENDPOINTS.SIGNUP, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, email, password })
    });
    return readApi(response, decodeSession);
};

export const signin = async (email: string, password: string) => {
    const response = await apiFetch(API_ENDPOINTS.SIGNIN, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
    });
    return readApi(response, decodeSession);
};


export const logoutUser = (navigate: NavigateFunction) => {
    clearSession();
    navigate('/login');
  };

export const sendVerificationCode = async (email: string) => {
    const response = await apiFetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email })
    });
    return readMessage(response);
};

export const verifyCodeAndResetPassword = async (email: string, code: string, newPassword: string) => {
    const response = await apiFetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, code, newPassword })
    });
    return readMessage(response);
};

