import { API_BASE_URL } from '../../config';
import { isObject } from '../../domain';
import { apiFetch } from './client';

export const avatarTypes = ['image/jpeg', 'image/png', 'image/webp'];
export const avatarMaxBytes = 5 * 1024 * 1024;
export type AvatarConfirmation = { publicId: string; version: number; expiresAt: number };

export async function uploadAvatar(file: File): Promise<AvatarConfirmation> {
    const response = await apiFetch(`${API_BASE_URL}/users/avatar/upload-signature`, {
        method: 'POST', session: true, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contentType: file.type, sizeBytes: file.size }),
    });
    const result: unknown = await response.json();
    if (!response.ok || !isObject(result) || !isObject(result.data)) throw new Error('Could not start the avatar upload.');
    const { publicId, expiresAt, uploadUrl, fields } = result.data;
    if (typeof publicId !== 'string' || typeof expiresAt !== 'string' || !Number.isFinite(Date.parse(expiresAt)) ||
        typeof uploadUrl !== 'string' || !isObject(fields)) throw new Error('Invalid avatar upload response.');
    const url = new URL(uploadUrl);
    if (url.origin !== 'https://api.cloudinary.com' || !/^\/v1_1\/[\w-]+\/image\/upload$/.test(url.pathname)) {
        throw new Error('Invalid avatar upload destination.');
    }
    const body = new FormData();
    body.append('file', file);
    for (const key of ['timestamp', 'public_id', 'asset_folder', 'allowed_formats', 'overwrite', 'api_key', 'signature']) {
        const value = fields[key];
        if (typeof value !== 'string' && typeof value !== 'number') throw new Error('Invalid avatar upload fields.');
        body.append(key, String(value));
    }
    const upload = await fetch(url, { method: 'POST', body });
    const asset: unknown = await upload.json();
    if (!upload.ok || !isObject(asset) || asset.public_id !== publicId ||
        typeof asset.version !== 'number' || !Number.isSafeInteger(asset.version)) {
        throw new Error('Could not upload avatar. Select Save Changes to retry.');
    }
    return { publicId, version: asset.version, expiresAt: Date.parse(expiresAt) };
}
