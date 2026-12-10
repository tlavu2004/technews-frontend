import { decodeUser, type Session, type User } from '../../domain';

export const getSessionToken = () => localStorage.getItem('token');

export function getSessionUser() {
    if (!getSessionToken()) return null;
    try {
        const stored = localStorage.getItem('user');
        const data: unknown = stored ? JSON.parse(stored) : null;
        return data === null ? null : decodeUser(data);
    } catch {
        return null;
    }
}

export function updateSessionUser(user: User) {
    localStorage.setItem('user', JSON.stringify(user));
    window.dispatchEvent(new Event('session-user-changed'));
}

export function saveSession({ token, user }: Session) {
    localStorage.setItem('token', token);
    updateSessionUser(user);
    localStorage.setItem('isLoggedIn', 'true');
}

export function clearSession() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('isLoggedIn');
}

export function requireSignIn(reason: 'expired' | 'password') {
    clearSession();
    window.location.replace(`/login?reason=${reason}`);
}
