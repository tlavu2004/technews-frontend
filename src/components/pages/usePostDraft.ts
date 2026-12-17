import { useEffect, useRef, useState } from 'react';
import { getSessionUser } from '../api/session';

type Draft = {
    title: string; content: string; selectedCategory: string; newTag: string;
    tags: { name: string }[]; tagsEdited: boolean; hasThumbnail: boolean;
};

function readDraft(key: string): Draft | null {
    try {
        const data = JSON.parse(sessionStorage.getItem(key) ?? 'null');
        if (data && [data.title, data.content, data.selectedCategory, data.newTag].every(v => typeof v === 'string')
            && Array.isArray(data.tags) && data.tags.every((t: Draft['tags'][number]) => typeof t?.name === 'string')
            && typeof data.tagsEdited === 'boolean' && typeof data.hasThumbnail === 'boolean') return data;
    } catch { /* Storage may be unavailable or contain an obsolete format. */ }
    return null;
}

export function usePostDraft(postId: string | undefined, version: string | undefined, draft: Draft, busy: boolean) {
    const [key] = useState(() => JSON.stringify(['technews-draft', getSessionUser()?._id, postId, version]));
    const [pending, setPending] = useState(() => readDraft(key));
    const [warning, setWarning] = useState('');
    const saved = useRef(false);
    const serialized = JSON.stringify(draft);
    const initial = useRef(serialized);

    function clear() {
        try { sessionStorage.removeItem(key); } catch { setWarning('Could not clear the local draft.'); }
        setPending(null);
    }

    useEffect(() => {
        if (pending || saved.current) return;
        try {
            if (initial.current === serialized) sessionStorage.removeItem(key);
            else sessionStorage.setItem(key, serialized);
            setWarning('');
        } catch {
            setWarning('Draft storage unavailable. Reloading will lose your changes.');
        }
    }, [key, pending, serialized]);

    useEffect(() => {
        if (!busy && !(warning && initial.current !== serialized)) return;
        const warn = (event: BeforeUnloadEvent) => {
            if (saved.current) return;
            event.preventDefault();
            event.returnValue = true;
        };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [busy, warning, serialized]);

    return {
        pending, warning, discard: clear, resume: () => setPending(null),
        complete: () => { saved.current = true; clear(); },
    };
}
