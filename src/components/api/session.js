export const getSessionToken = () => localStorage.getItem('token');

export function getSessionUser() {
    if (!getSessionToken()) return null;
    try {
        return JSON.parse(localStorage.getItem('user'));
    } catch {
        return null;
    }
}

export function updateSessionUser(user) {
    localStorage.setItem('user', JSON.stringify(user));
}

export function saveSession({ token, user }) {
    localStorage.setItem('token', token);
    updateSessionUser(user);
    localStorage.setItem('isLoggedIn', 'true');
}

export function clearSession() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('isLoggedIn');
}

export function requireSignIn(reason) {
    clearSession();
    window.location.replace(`/login?reason=${reason}`);
}
