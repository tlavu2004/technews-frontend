import { newThumbnailId, readThumbnail, replaceThumbnail } from './draftThumbnail';
import { useEffect, useRef, useState } from 'react';
import { getSessionUser } from '../api/session';

type Draft = {
    title: string; content: string; selectedCategory: string; newTag: string;
    tags: { name: string }[]; tagsEdited: boolean; hasThumbnail: boolean; thumbnailId?: string;
};

function readDraft(key: string): Draft | null {
    try {
        const data = JSON.parse(sessionStorage.getItem(key) ?? 'null');
        if (data && [data.title, data.content, data.selectedCategory, data.newTag].every(v => typeof v === 'string')
            && Array.isArray(data.tags) && data.tags.every((t: Draft['tags'][number]) => typeof t?.name === 'string')
            && typeof data.tagsEdited === 'boolean' && typeof data.hasThumbnail === 'boolean'
            && (data.thumbnailId === undefined || typeof data.thumbnailId === 'string')) return data;
    } catch { /* Storage may be unavailable or contain an obsolete format. */ }
    return null;
}

export function usePostDraft(postId: string | undefined, version: string | undefined, draft: Draft, busy: boolean, thumbnail: File | null) {
    const [key] = useState(() => JSON.stringify(['technews-draft', getSessionUser()?._id, postId, version]));
    const [pending, setPending] = useState(() => readDraft(key));
    const [warning, setWarning] = useState('');
    const [storedFile, setStoredFile] = useState<File | null>(null);
    const [loadingFile, setLoadingFile] = useState(!!pending?.thumbnailId);
    const [writing, setWriting] = useState(false);
    const [imageWarning, setImageWarning] = useState('');
    const saved = useRef(false);
    const fileRef = useRef<File | null>(null);
    const imageId = useRef(pending?.thumbnailId);

    useEffect(() => {
        if (!pending?.thumbnailId) return;
        let active = true;
        readThumbnail(key, pending.thumbnailId).catch(() => null).then(file => {
            if (!active) return;
            fileRef.current = file;
            setStoredFile(file);
            setLoadingFile(false);
        });
        return () => { active = false; };
    }, [key, pending]);
    const serialized = JSON.stringify(draft);
    const initial = useRef(serialized);

    function clear() {
        try { sessionStorage.removeItem(key); } catch { setWarning('Could not clear the local draft.'); }
        if (imageId.current) {
            void replaceThumbnail(key, imageId.current).catch(() => setImageWarning('Could not remove the local thumbnail.'));
            imageId.current = undefined;
        }
        fileRef.current = null;
        setStoredFile(null);
        setLoadingFile(false);
        setPending(null);
    }

    useEffect(() => {
        if (pending || saved.current) return;
        const previous = imageId.current;
        if (thumbnail !== fileRef.current || (!thumbnail && previous)) {
            const next = thumbnail ? newThumbnailId() : undefined;
            imageId.current = next;
            fileRef.current = thumbnail;
            setWriting(true);
            setImageWarning('');
            void replaceThumbnail(key, previous, next && thumbnail ? { id: next, file: thumbnail } : undefined)
                .catch(() => {
                    if (imageId.current === next) setImageWarning('Thumbnail storage unavailable. Select the image again after reloading.');
                })
                .finally(() => {
                    if (imageId.current === next) setWriting(false);
                });
        }
        try {
            if (initial.current === serialized) sessionStorage.removeItem(key);
            else sessionStorage.setItem(key, JSON.stringify({ ...JSON.parse(serialized), thumbnailId: imageId.current }));
            setWarning('');
        } catch {
            setWarning('Draft storage unavailable. Reloading will lose your changes.');
        }
    }, [key, pending, serialized, thumbnail]);

    useEffect(() => {
        if (!busy && !writing && !imageWarning && !(warning && initial.current !== serialized)) return;
        const warn = (event: BeforeUnloadEvent) => {
            if (saved.current) return;
            event.preventDefault();
            event.returnValue = true;
        };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [busy, writing, imageWarning, warning, serialized]);

    return {
        pending, storedFile, loadingFile, warning: warning || imageWarning, discard: clear,
        resume: () => { setPending(null); setStoredFile(null); },
        complete: () => { saved.current = true; clear(); },
    };
}
