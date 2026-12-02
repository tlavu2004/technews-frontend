import { populated, referenceId, type Comment as CommentData } from '../../domain';
import { getSessionUser } from '../api/session';
import React from 'react';
import Comment from './comment';

const ListComment = ({ comments, onUpdate, onDelete }: { comments: CommentData[]; onUpdate: (comment: CommentData) => void; onDelete: (id: string) => void }) => {
    const user = getSessionUser();
    const canModerate = user?.role === 'MANAGER' || user?.role === 'ADMIN';
    return (
        <div className='flex flex-col gap-[20px]'>
            {comments.map((item) => {
                const isAuthor = Boolean(user && user._id === referenceId(item.authorId));
                return (
                    <Comment
                        key={item._id}
                        id={item._id}
                        Name={populated(item.authorId)?.profile.name || 'Unknown'}
                        Image={populated(item.authorId)?.profile.avatar}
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
