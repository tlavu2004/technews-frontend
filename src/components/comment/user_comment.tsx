import { decodeComment, type Comment, type User } from '../../domain';
import { dataPayload, readApi } from '../api/response';
import AvatarImage from '../card/AvatarImage';
import { getSessionUser } from '../api/session';
import { apiFetch } from '../api/client';
import React, { useState, useEffect } from 'react';
import { API_ENDPOINTS } from '../../config';

const UserComment = ({ postId, addComment }: { postId: string; addComment: (comment: Comment) => void }) => {
  const [user, setUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    const userData = getSessionUser();
    setUser(userData);
  }, []);

  const handleCommentSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy || !content.trim()) return;
    setBusy(true);
    setError('');
    try {
      const response = await apiFetch(API_ENDPOINTS.COMMENT, {
        method: 'POST',
        session: true,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ content: content.trim(), postId })
      });
      const result = await readApi(response, dataPayload(decodeComment));
      if (result.success) {
        setContent(''); // Clear the input field after successful submission
        addComment(result.data); // Add the new comment to the list
      } else {
        setError(result.message || 'Could not post comment.');
      }
    } catch {
      setError('Could not post comment. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return null; // Or a loading spinner
  }

  return (
    <>
    <form onSubmit={handleCommentSubmit} className='flex group flex-row justify-center items-center text-[16px] border placeholder:text-black dark:placeholder:text-slate-400 bg-gray-200 dark:bg-[#181c21] border-gray-400 dark:border-gray-700 rounded-[16px] shadow-sm focus-within:outline-none hover:border-sky-500 focus-within:border-sky-500 focus-within:ring-sky-500 focus:ring-1 cursor-text'>
      <div className='size-10 flex justify-center items-center m-[12px]'>
        <AvatarImage className='rounded-full' src={user.profile?.avatar} alt='User Avatar' />
      </div>
      <input
        className='min-w-0 flex-1 bg-gray-200 dark:bg-[#181c21] text-wrap break-words focus:outline-none'
        aria-label='Comment'
        placeholder='Share your thoughts'
        type='text'
        value={content}
        onChange={(e) => setContent(e.target.value)}
        required
      />
      <button type='submit' disabled={busy || !content.trim()} className='mr-[12px] px-[20px] bg-white dark:bg-slate-800 border-[1px] border-gray-700 rounded-[16px] h-[40px]'>
        <span className='font-bold'>{busy ? 'Posting…' : 'Post'}</span>
      </button>
    </form>
    {error && <p role="alert">{error}</p>}
    </>
  );
};

export default UserComment;