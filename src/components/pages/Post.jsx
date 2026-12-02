import DOMPurify from 'dompurify';
import { apiFetch } from '../api/client';
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import UserCard from '../card/usercard.jsx';
import DatePost from '../card/datepost.jsx';
import Tag from '../card/tag.jsx';
import ControlCard from '../card/controlcard.jsx';
import UserComment from '../comment/user_comment.jsx';
import ListComment from '../comment/listcomment.jsx';
import { API_ENDPOINTS } from '../../config';

const Post = () => {
    const { id } = useParams();
    return <PostDetail key={id} id={id} />;
};

const PostDetail = ({ id }) => {
    const [unavailable, setUnavailable] = useState(false);
    const [post, setPost] = useState(null);
    const [comments, setComments] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        const options = { session: true, signal: controller.signal };
        setPost(null);
        setComments(null);
        setUnavailable(false);

        // Fetch post data
        apiFetch(`${API_ENDPOINTS.POSTS}/${id}`, options)
            .then((response) => response.json())
            .then((data) => {
                if (controller.signal.aborted) return;
                if (data.success) {
                    setPost(data.data);
                } else {
                    setUnavailable(true);
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) setUnavailable(true);
            });

        // Fetch comments
        apiFetch(`${API_ENDPOINTS.POSTS}/${id}/comments`, options)
            .then((response) => response.json())
            .then((data) => {
                if (controller.signal.aborted) return;
                if (data.success) {
                    setComments(data.data);
                } else {
                    console.error('Error fetching comments:', data.message);
                }
            })
            .catch((error) => {
                if (!controller.signal.aborted) console.error('Error fetching comments:', error);
            });

        return () => controller.abort();
    }, [id]);

    const addComment = (newComment) => {
        setComments(previous => [...previous, newComment]);
    };

    const updateComment = (updated) => {
        setComments(previous => previous.map(comment =>
            comment._id === updated._id ? { ...comment, content: updated.content } : comment));
    };

    const removeComment = (commentId) => {
        setComments(previous => previous.filter(comment => comment._id !== commentId));
    };

    if (unavailable) return <p>This post is unavailable.</p>;

    if (!post || post._id !== id) {
        return <div>Loading...</div>;
    }

    const {
        title,
        content,
        thumbnail,
        authorId,
        categoryId,
        tagsId,
        createdAt,
        upvotesCount,
        totalCommentsCount,
    } = post;

    return (
        <div className="flex flex-row md:w-4/5 w-full px-10 text-black dark:text-white text-lg">
            <main className="flex flex-col pt-8 px-8 border-x border-gray-300 dark:border-gray-700 w-full gap-4">
                <div className="relative rounded-xl overflow-hidden">
                    <img src={thumbnail} alt="Post Thumbnail" className="w-full h-72 object-cover" />
                </div>
                <UserCard
                    Image={authorId.profile.avatar}
                    Name={authorId.profile.name}
                    Username={authorId.username}
                    Organization={categoryId?.name}
                    userId={authorId._id}
                />
                <div className="text-gray-600 dark:text-gray-400">
                    <DatePost Data={createdAt} PostStyle={true} />
                </div>
                <h1 className="text-3xl font-bold mt-6">{title}</h1>
                {post.status !== 'APPROVED' && <p role="status">{post.status}</p>}
                {post.status === 'REJECTED' && post.rejectionReason && <p>{post.rejectionReason}</p>}
                <div className="flex flex-wrap gap-2">
                    {tagsId.map((tag) => (
                        <Tag
                            key={tag._id}
                            tagName={`#${tag.name}`}
                            PostStyle={true}
                            className="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded"
                        />
                    ))}
                </div>
                <div
                    className="main-container ck-content w-full mt-4"
                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(content, { USE_PROFILES: { html: true }, FORBID_TAGS: ['style'], ADD_TAGS: ['oembed'], ADD_ATTR: ['url'] }) }}
                />
                <div className="flex flex-col mt-6">
                    <ControlCard
                        vote={upvotesCount}
                        comment={comments?.length ?? totalCommentsCount}
                        PostStyle={true}
                        postId={id}
                    />
                </div>
                {post.status === 'APPROVED' && comments && <UserComment key={id} postId={id} addComment={addComment} />}
                {comments && <ListComment comments={comments} onUpdate={updateComment} onDelete={removeComment} />}
            </main>
        </div>
    );
};

export default Post;
