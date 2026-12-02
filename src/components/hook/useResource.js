import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../api/client';

export function useResource(load) {
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        load(controller.signal)
            .then(result => { if (!controller.signal.aborted) setData(result); })
            .catch(failure => { if (!controller.signal.aborted) setError(failure); });
        return () => controller.abort();
    }, [load, attempt]);

    const retry = () => {
        setError(null);
        setData(null);
        setAttempt(value => value + 1);
    };

    return { data, setData, error, retry };
}

export function useApiResource(url, session = false) {
    const load = useCallback(async signal => {
        const response = await apiFetch(url, { session, signal });
        if (!response.ok) {
            const error = new Error('Request failed.');
            error.status = response.status;
            throw error;
        }
        const result = await response.json();
        if (!result.success) throw new Error('Request failed.');
        return result.data;
    }, [url, session]);

    return useResource(load);
}
