import { decodePost, referenceId } from '../../domain';
import { getSessionUser } from '../api/session';
import { HttpError, useApiResource } from '../hook/useResource';
import RequestFeedback from '../body/RequestFeedback';
import { Link, useLocation, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import PostForm from './PostForm';
import { API_ENDPOINTS } from '../../config';

const EditPost = () => {
    const { id } = useParams();
    if (!id) return null;
    return <EditPostForm key={id} id={id} />;
};

const EditPostForm = ({ id }: { id: string }) => {
    const [params] = useSearchParams();
    const { state } = useLocation();
    const navigate = useNavigate();
    const { data: initialData, error, retry } = useApiResource(`${API_ENDPOINTS.POSTS}/${id}/working-copy`, decodePost, true);
    const author = initialData?.authorId;
    const user = getSessionUser();
    const canEdit = user && (['ADMIN', 'MANAGER'].includes(user.role) || referenceId(author) === user._id);
    const unavailable = (error instanceof HttpError && [401, 403, 404].includes(error.status)) || (initialData && !canEdit);

    if (!initialData || unavailable) {
        return <div className='p-4'><RequestFeedback
            error={unavailable ? 'This post is unavailable for editing.' : Boolean(error) && 'Could not load the post for editing.'}
            loading='Loading post…' onRetry={unavailable ? undefined : retry} /></div>;
    }

    const expected = params.get('review');
    if (expected !== null && expected !== initialData.reviewVersion) {
        return <p role="alert" className="rounded-xl border border-red-400 p-4 text-red-700 dark:text-red-300">Outdated version. <Link state={state} className="underline" to={`/post/${id}?revision=1`}>Reload latest copy</Link></p>;
    }
    const reviewer = user?.role === 'ADMIN' || user?.role === 'MANAGER';
    const handlePostSubmit = () => navigate(reviewer ? `/post/${id}?revision=1` : '/my-post', { state });

    return (
        <PostForm key={id} postId={id} initialData={initialData} reviewer={reviewer}
            canResubmit={initialData.status === 'REJECTED' && referenceId(author) === user?._id}
            onSubmit={handlePostSubmit} />
    );
};

export default EditPost;
