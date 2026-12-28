import type { Decoder } from '../../domain';
import { dataPayload, readApi } from '../api/response';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../api/client';

export function useResource<T>(load: (signal: AbortSignal) => Promise<T>, enabled = true) {
    const [data, setData] = useState<T | null>(null);
    const [error, setError] = useState<unknown>(null);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!enabled) return;
        const controller = new AbortController();
        load(controller.signal)
            .then(result => { if (!controller.signal.aborted) setData(result); })
            .catch(failure => { if (!controller.signal.aborted) setError(failure); });
        return () => controller.abort();
    }, [load, attempt, enabled]);

    const retry = () => {
        setError(null);
        setData(null);
        setAttempt(value => value + 1);
    };

    return { data, setData, error, retry };
}

export function useApiResource<T>(url: string, decode: Decoder<T>, session = false, enabled = true) {
    const load = useCallback(async (signal: AbortSignal) => {
        const response = await apiFetch(url, { session, signal });
        if (!response.ok) {
            throw new HttpError(response.status);
        }
        const result = await readApi(response, dataPayload(decode));
        if (!result.success) throw new Error('Request failed.');
        return result.data;
    }, [url, session, decode]);

    return useResource(load, enabled);
}

export class HttpError extends Error {
    constructor(readonly status: number) { super('Request failed.'); }
}
