import { getSessionUser } from '../api/session';
import React from 'react';
import Comment from './comment.jsx';

const ListComment = ({ comments, onUpdate, onDelete }) => {
    const user = getSessionUser();
    const canModerate = user?.role === 'MANAGER' || user?.role === 'ADMIN';
    return (
        <div className='flex flex-col gap-[20px]'>
            {comments.map((item) => {
                const isAuthor = Boolean(user && user._id === (item.authorId?._id ?? item.authorId));
                return (
                    <Comment
                        key={item._id}
                        id={item._id}
                        Name={item.authorId?.profile?.name || 'Unknown'}
                        Image={item.authorId?.profile?.avatar}
                        onUpdate={isAuthor ? onUpdate : undefined}
                        onDelete={isAuthor || canModerate ? onDelete : undefined}
                        Date={new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        Content={item.content}
                    />
                );
            })}
        </div>
    );
};

export default ListComment;
