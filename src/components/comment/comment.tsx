import { decodeComment, type Comment as CommentData } from '../../domain';
import { dataPayload, errorMessage, readApi, readMessage } from '../api/response';
import React, { useState } from 'react';
import AvatarImage from '../card/AvatarImage';
import { apiFetch } from '../api/client';
import { API_ENDPOINTS } from '../../config';

const Comment = ({ id, Name, Image, Date, Content, onUpdate, onDelete }: { id: string; Name: string; Image?: string; Date: string; Content: string; onUpdate?: (comment: CommentData) => void; onDelete?: (id: string) => void }) => {
    const [draft, setDraft] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const save = async (method: 'PUT' | 'DELETE') => {
        if (busy) return;
        if (method === 'DELETE' && !window.confirm('Delete this comment?')) return;
        const content = draft?.trim();
        if (method === 'PUT' && !content) {
            setError('Enter a comment.');
            return;
        }
        setError('');
        setBusy(true);
        try {
            const response = await apiFetch(`${API_ENDPOINTS.COMMENT}/${id}`, {
                method,
                session: true,
                ...(method === 'PUT' && {
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ content })
                })
            });
            if (method === 'DELETE') {
                const result = await readMessage(response);
                if (!response.ok || !result.success) throw new Error(result.message || 'Could not delete comment.');
                onDelete?.(id);
                window.dispatchEvent(new Event('notifications-changed'));
            } else {
                const result = await readApi(response, dataPayload(decodeComment));
                if (!response.ok || !result.success) throw new Error(result.message || 'Could not save comment.');
                onUpdate?.(result.data);
                setDraft(null);
            }
        } catch (failure) {
            setError(errorMessage(failure, 'Could not save comment.'));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className='flex flex-col gap-[12px] p-[16px] text-[15px] rounded-[24px] border-[1px] text-black dark:text-white border-gray-300 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-900 transition ease-in-out'>
            <div className='flex flex-row items-center gap-[6px]'>
                <div className='size-10 rounded-[12px] flex justify-center items-center'>
                    <AvatarImage className='rounded-full' src={Image} alt='User Avatar' />
                </div>
                <div className='flex flex-col'>
                    <span className='font-bold'>{Name}</span>
                    <span className='text-gray-500'>@{Name}- <span>{Date}</span></span>
                </div>
            </div>
            {draft === null ? (
                <>
                    <span>{Content}</span>
                    <div className='flex gap-3'>
                        {onUpdate && <button type='button' disabled={busy} onClick={() => { setError(''); setDraft(Content); }}>Edit comment</button>}
                        {onDelete && <button type='button' disabled={busy} onClick={() => save('DELETE')}>Delete comment</button>}
                    </div>
                </>
            ) : (
                <form className='flex flex-col gap-2' onSubmit={event => { event.preventDefault(); save('PUT'); }}>
                    <textarea aria-label='Edit comment' className='rounded border bg-transparent p-2' value={draft} onChange={event => setDraft(event.target.value)} disabled={busy} />
                    <div className='flex gap-3'>
                        <button type='submit' disabled={busy}>{busy ? 'Saving…' : 'Save comment'}</button>
                        <button type='button' disabled={busy} onClick={() => { setDraft(null); setError(''); }}>Cancel</button>
                    </div>
                </form>
            )}
            {busy && <p role='status'>Updating comment…</p>}
            {error && <p role='alert'>{error}</p>}
        </div>
    );
};

export default Comment;
