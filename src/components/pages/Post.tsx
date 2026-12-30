import { arrayOf, decodeComment, decodePost, populated, referenceId, type Comment } from '../../domain';
import { HttpError, useApiResource } from '../hook/useResource';
import RequestFeedback from '../body/RequestFeedback';
import ModerationHistory from '../body/ModerationHistory';
import PostReviewActions from '../body/PostReviewActions';
import { getSessionUser } from '../api/session';
import { deletePostsById, setEmergencyVisibility } from '../api/post';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { askForVisibilityReason, confirmItemDeletion } from '../../utils/alert';
import { useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import UserCard from '../card/usercard';
import PostImage, { applyPostImageFallback } from '../card/PostImage';
import DatePost from '../card/datepost';
import PostTaxonomy from '../body/PostTaxonomy';
import ControlCard from '../card/controlcard';
import UserComment from '../comment/user_comment';
import ListComment from '../comment/listcomment';
import { API_ENDPOINTS } from '../../config';

const decodeComments = arrayOf(decodeComment);

const Post = () => {
    const { id } = useParams();
    const { key } = useLocation();
    const [params] = useSearchParams();
    const preview = params.has('review') || params.get('revision') === '1';
    if (!id) return null;
    return <PostDetail key={`${id}:${key}`} id={id} preview={preview} />;
};

const PostDetail = ({ id, preview }: { id: string; preview: boolean }) => {
    const { state } = useLocation();
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const expected = params.get('review');
    const [restoring, setRestoring] = useState(false);
    const [restoreError, setRestoreError] = useState('');
    const restoreLock = useRef(false);
    const deleteLock = useRef(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');
    const { data: post, error, retry } = useApiResource(
        `${API_ENDPOINTS.POSTS}/${id}${preview ? '/working-copy' : ''}`, decodePost, true,
    );
    const { data: comments, setData: setComments, error: commentsError, retry: retryComments } =
        useApiResource(`${API_ENDPOINTS.POSTS}/${id}/comments`, decodeComments, true);

    const addComment = (newComment: Comment) => {
        setComments(previous => [...(previous ?? []), newComment]);
    };

    const updateComment = (updated: Comment) => {
        setComments(previous => (previous ?? []).map(comment =>
            comment._id === updated._id ? { ...comment, content: updated.content } : comment));
    };

    const removeComment = (commentId: string) => {
        setComments(previous => (previous ?? []).filter(comment => comment._id !== commentId));
    };

    if (!post) {
        const unavailable = error instanceof HttpError && [401, 403, 404].includes(error.status);
        return (
            <div className='mx-auto max-w-4xl p-4'>
                <RequestFeedback error={Boolean(error) && (unavailable ? 'This post is unavailable.' : 'Could not load this post.')}
                    loading='Loading post…' onRetry={unavailable ? undefined : retry} />
                {unavailable && <Link className='underline' to='/'>Back</Link>}
            </div>
        );
    }

    const {
        title,
        content,
        thumbnail,
        authorId,
        tagsId,
        upvotesCount,
        totalCommentsCount,
    } = post;

    const category = populated(post.categoryId);
    const publicTaxonomyLinks = post.status === 'APPROVED' && !post.isHidden && !post.revisionId;
    const author = populated(authorId);
    const viewer = getSessionUser();
    const isAuthor = Boolean(viewer && viewer._id === referenceId(authorId));
    const stale = expected !== null && expected !== post.reviewVersion;
    const canRestore = viewer?.role === 'ADMIN' || viewer?.role === 'MANAGER';
    const canViewHistory = isAuthor || canRestore;
    const reviewPreview = preview && canRestore;
    const history = canViewHistory && <ModerationHistory postId={id}
                    rejectionReason={post.status === 'REJECTED' ? post.rejectionReason : undefined} />;
    const thumbnailBlock = (<div className="relative rounded-xl overflow-hidden">
                    <PostImage src={thumbnail} alt="Post Thumbnail" className="h-44 w-full object-cover sm:h-72" />
                </div>);

    const source = typeof state?.articleSource === 'string' && /^\/(?![/\\])/.test(state.articleSource)
        ? state.articleSource : undefined;
    const backTo = source ?? (reviewPreview ? '/admin/review-posts' : isAuthor ? '/my-post' : '/');

    async function deletePost() {
        if (!isAuthor || deleteLock.current) return;
        deleteLock.current = true;
        try {
            if (!(await confirmItemDeletion(title)).isConfirmed) return;
            setDeleting(true);
            setDeleteError('');
            const result = await deletePostsById([id]);
            if (result.success) navigate('/my-post', { replace: true });
            else setDeleteError(result.message || 'Could not delete the post.');
        } catch {
            setDeleteError('Could not delete the post. Try again.');
        } finally {
            deleteLock.current = false;
            setDeleting(false);
        }
    }

    const restore = async () => {
        if (restoreLock.current) return;
        restoreLock.current = true;
        setRestoreError('');
        try {
            const dialog = await askForVisibilityReason(title, false);
            if (!dialog.isConfirmed || typeof dialog.value !== 'string') return;
            setRestoring(true);
            const result = await setEmergencyVisibility(id, false, dialog.value.trim());
            if (result.success) retry();
            else setRestoreError(result.message || 'Could not restore the post.');
        } catch {
            setRestoreError('Could not restore the post. Try again.');
        } finally {
            restoreLock.current = false;
            setRestoring(false);
        }
    };
    return (
        <div className="mx-auto w-full max-w-7xl text-black dark:text-white">
            <article className="flex min-w-0 flex-col gap-4 px-4 py-5 sm:px-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link to={backTo} state={state?.reviewKey ? { reviewKey: state.reviewKey } : undefined}
                        className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 font-medium hover:bg-gray-100 dark:hover:bg-gray-800">
                        <FontAwesomeIcon icon={faArrowLeft} /> Back
                    </Link>
                    {preview && <div className="ml-auto flex flex-wrap items-center justify-end gap-2 text-sm">
                        <span role="status" className="rounded-md bg-blue-50 px-3 py-2 font-medium text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                            {post.revisionId ? 'Revision preview' : post.status === 'APPROVED' ? 'Published post' : 'Submission preview'}
                        </span>
                        {post.revisionId && <Link className="rounded-lg border px-3 py-2 font-medium hover:bg-gray-100 dark:hover:bg-gray-800"
                            state={state} to={`/post/${id}`}>{post.isHidden ? 'View hidden post' : 'View published post'}</Link>}
                    </div>}
                    {isAuthor && !preview && <div className="flex flex-wrap gap-2">
                        <Link to={'/edit/' + id} state={{ ...state, editFromApp: true }} className="rounded-lg border px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-800">Edit post</Link>
                        <button type="button" disabled={deleting} onClick={deletePost}
                            className="rounded-lg border border-red-300 px-3 py-2 text-red-700 hover:bg-red-50 disabled:opacity-60 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950">
                            {deleting ? 'Deleting…' : 'Delete post'}
                        </button>
                    </div>}
                </div>
                <RequestFeedback error={deleteError} />
                {post.isHidden && <div className="rounded border p-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p role="status" className="font-semibold">This post is hidden from the public.</p>
                        {canRestore && <button type="button" onClick={restore} disabled={restoring}
                            className="rounded bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
                            {restoring ? 'Restoring…' : 'Restore'}
                        </button>}
                    </div>
                    {restoreError && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">{restoreError}</p>}
                </div>}
                {reviewPreview && post.status === 'PENDING' && !stale &&
                    <PostReviewActions post={post} onReviewed={() => navigate('/admin/review-posts', { state })} />}
                {history}

                <UserCard
                    Image={author?.profile.avatar}
                    Name={author?.profile.name}
                    Username={author?.username}
                    userId={referenceId(authorId)}
                />
                {thumbnailBlock}
                <div className="text-gray-600 dark:text-gray-400">
                    <DatePost showAuthor={false} post={post} />
                </div>
                <h1 className="break-words text-3xl font-bold">{title}</h1>
                <PostTaxonomy category={category && {
                    name: category.name,
                    to: publicTaxonomyLinks && category.isActive ? '/categories/' + category._id : undefined,
                }} tags={tagsId.flatMap(item => {
                    const tag = populated(item);
                    return tag ? [{
                        id: tag._id, name: tag.name,
                        to: publicTaxonomyLinks && tag.isActive ? '/tags/' + tag._id : undefined,
                    }] : [];
                })} />
                {post.status !== 'APPROVED' && !(canRestore && post.status === 'PENDING') && <p role="status">{post.status}</p>}
                {stale && <p role="alert" className="rounded-xl border border-red-400 p-4 text-red-700 dark:text-red-300">Outdated version. <Link className="underline" state={state} to={`/post/${id}?revision=1`}>Reload latest copy</Link></p>}
                {canRestore && post.status === 'PENDING' && !stale && !preview &&
                    <Link className="underline" state={state} to={`/post/${id}?revision=1`}>Open review preview</Link>}
                {post.status === 'REJECTED' && isAuthor &&
                    <Link className="self-start rounded bg-blue-700 px-4 py-2 font-medium text-white" to={`/edit/${id}`} state={{ ...state, editFromApp: true }}>Edit and resubmit</Link>}

                <div
                    className="main-container ck-content article-content mt-4 min-w-0 w-full overflow-x-auto"
                    onErrorCapture={event => {
                        if (event.target instanceof HTMLImageElement) applyPostImageFallback(event.target);
                    }}
                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(content, { USE_PROFILES: { html: true }, FORBID_TAGS: ['style'], ADD_TAGS: ['oembed'], ADD_ATTR: ['url'] }) }}
                />
                {!preview && !post.isHidden && <><div className="flex flex-col mt-6">
                    <ControlCard
                        vote={upvotesCount}
                        comment={comments?.length ?? totalCommentsCount}
                        PostStyle={true}
                        postId={id}
                        canShare={post.status === 'APPROVED'}
                    />
                </div>
                <h2 id="comments" tabIndex={-1} className="scroll-mt-20 text-xl font-semibold">Comments</h2>
                <RequestFeedback error={Boolean(commentsError) && 'Could not load comments.'} onRetry={retryComments}
                    loading={!comments && 'Loading comments…'} empty={comments?.length === 0 && 'No comments yet.'} />
                {post.status === 'APPROVED' && comments && <UserComment key={id} postId={id} addComment={addComment} />}
                {comments && <ListComment comments={comments} onUpdate={updateComment} onDelete={removeComment} />}</>}
            </article>
        </div>
    );
};

export default Post;
