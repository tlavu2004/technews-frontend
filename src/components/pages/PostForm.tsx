import { arrayOf, decodePostState, decodeTaxonomy, populated, referenceId, type Post, type PostState, type Taxonomy } from '../../domain';
import { dataPayload, readApi } from '../api/response';
import { apiFetch } from '../api/client';
import { resubmitPost } from '../api/post';
import ModerationHistory from '../body/ModerationHistory';
import PostImage from '../card/PostImage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useApiResource } from '../hook/useResource';
import RequestFeedback from '../body/RequestFeedback';
import CKEditor from '../ckeditor/CKeditor';
import { API_ENDPOINTS } from '../../config';
import { showSuccessAlert } from '../../utils/alert';

const decodeItems = arrayOf(decodeTaxonomy);
type FormTag = Pick<Taxonomy, 'name'>;

const PostForm = ({ postId, initialData, canResubmit = false, onSubmit }: {
    postId?: string; initialData?: Post; canResubmit?: boolean; onSubmit: (post: PostState) => void;
}) => {
    const [title, setTitle] = useState(initialData?.title || '');
    const [editRevisionId, setEditRevisionId] = useState(initialData?.revisionId ?? '');
    const [content, setContent] = useState(initialData?.content || '');
    const [thumbnail, setThumbnail] = useState<File | null>(null);
    const [preview, setPreview] = useState(initialData?.thumbnail);
    const [saving, setSaving] = useState(false);
    const savingLock = useRef(false);
    const [uploadCount, setUploadCount] = useState(0);
    const uploads = useRef(0);
    const onUploadChange = useCallback((delta: number) => {
        uploads.current = Math.max(0, uploads.current + delta);
        setUploadCount(uploads.current);
    }, []);
    const [error, setError] = useState('');
    const [editorError, setEditorError] = useState(false);
    const [editorAttempt, setEditorAttempt] = useState(0);
    const onEditorError = useCallback(() => setEditorError(true), []);
    const [tags, setTags] = useState<FormTag[]>(initialData?.tagsId.flatMap(tag => populated(tag) ?? []) ?? []);
    const [tagsEdited, setTagsEdited] = useState(false);
    const tagsResource = useApiResource(API_ENDPOINTS.TAGS, decodeItems);
    const tagOptions = tagsResource.data ?? [];
    const [newTag, setNewTag] = useState('');
    const categoriesResource = useApiResource(API_ENDPOINTS.CATEGORIES, decodeItems);
    const categories = categoriesResource.data ?? [];
    const [selectedCategory, setSelectedCategory] = useState(referenceId(initialData?.categoryId) || '');
    const maxTitleLength = 250;

    useEffect(() => {
        if (!thumbnail) return;
        const url = URL.createObjectURL(thumbnail);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [thumbnail]);

    const tagsWithInput = () => {
        const input = newTag.trim();
        const name = tagOptions.find(tag => tag.name.toLowerCase() === input.toLowerCase())?.name ?? input;
        return name && !tags.some(tag => tag.name.toLowerCase() === name.toLowerCase())
            ? [...tags, { name }]
            : tags;
    };

    const handleAddTag = () => {
        const updated = tagsWithInput();
        if (updated !== tags) setTagsEdited(true);
        setTags(updated);
        setNewTag('');
    };

    const handleRemoveTag = (tagToRemove: FormTag) => {
        setTags(tags.filter(tag => tag.name !== tagToRemove.name));
        setTagsEdited(true);
    };

    const handleThumbnailChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.currentTarget.files?.[0];
        if (file) {
            setThumbnail(file);
        }
    };
    
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const submitter = e.nativeEvent instanceof SubmitEvent ? e.nativeEvent.submitter : null;
        const shouldResubmit = canResubmit && submitter?.getAttribute('value') === 'resubmit';
        if (savingLock.current || uploads.current > 0) return;
        setError('');
        if (!title.trim() || !content.trim()) {
            setError('Add a title and post content before saving.');
            return;
        }
        if (!postId && !thumbnail) {
            setError('Choose a thumbnail for your post.');
            return;
        }
        const submittedTags = tagsWithInput();
        const includeTags = !postId || tagsEdited || submittedTags !== tags;
        if (includeTags && initialData?.tagsId.some(tag => typeof tag === 'string')) {
            setError('Some existing tags could not be loaded. Reload the editor before changing tags.');
            return;
        }
        savingLock.current = true;
        setSaving(true);
    
        // Tạo FormData
        const formData = new FormData();
        formData.append('title', title);
        formData.append('content', content);
        formData.append('categoryId', selectedCategory);
        if (postId) formData.append('editRevisionId', editRevisionId);
        if (includeTags) formData.append('tags', JSON.stringify(submittedTags.map(tag => tag.name)));
        if (thumbnail) {
            formData.append('thumbnail', thumbnail); // File ảnh
        }
    
        try {
            const response = await apiFetch(postId ? `${API_ENDPOINTS.POSTS}/${postId}` : API_ENDPOINTS.POSTS, {
                method: postId ? 'PUT' : 'POST',
                session: true,
                body: formData
            });
            const result = await readApi(response, dataPayload(decodePostState));
            if (!response.ok || !result.success) {
                setError(result.message || 'Could not save the post. Try again.');
                return;
            }
            setTags(submittedTags);
            setTagsEdited(false);
            setNewTag('');
            setEditRevisionId(result.data.revisionId ?? '');
            if (shouldResubmit && postId) {
                const submitted = await resubmitPost(postId, result.data.revisionId).catch(() => null);
                if (!submitted?.success) {
                    setError(`Post saved. ${submitted?.message || 'Could not resubmit for review. Try again.'}`);
                    return;
                }
                await showSuccessAlert('Success', 'Post resubmitted for review.');
                onSubmit(submitted.data);
                return;
            }
            const message = result.data.revisionId && result.data.status === 'PENDING'
                ? result.data.isHidden ? 'Revision saved for review. The post remains hidden.' : 'Revision saved for review. The published version is still live.'
                : result.data.status === 'PENDING' ? 'Post saved and pending review.' : `Post saved. Status: ${result.data.status}.`;
            await showSuccessAlert('Success', message);
            onSubmit(result.data);
        } catch {
            setError('Could not save the post. Your changes are still here. Try again.');
        } finally {
            savingLock.current = false;
            setSaving(false);
        }
    };

    return (
        <div className='mx-auto w-full max-w-4xl p-4 sm:p-6'>
            <h1 className='text-2xl font-bold text-gray-800 dark:text-white'>{postId ? 'Edit Post' : 'Create Post'}</h1>
            {initialData?.revisionId && <p className="mt-2">
                {initialData.isHidden ? 'You are editing a revision of a hidden post.' : 'You are editing a revision. The published version stays live during review.'}
            </p>}
            {postId && <div className="mt-4 space-y-3">
                <ModerationHistory postId={postId}
                    rejectionReason={initialData?.status === 'REJECTED' ? initialData.rejectionReason : undefined} />
            </div>}
            <div className='mt-5 w-full min-w-0'>
                <form onSubmit={handleSubmit} aria-busy={saving} className='flex flex-col gap-4'>
                    <fieldset disabled={saving} className='flex min-w-0 flex-col gap-4'>
                    <div className='relative '>
                        <label className='group w-[240px] h-[160px] relative flex items-center justify-center overflow-hidden border border-gray-300 rounded-xl bg-gray-100 text-gray-700 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 cursor-pointer focus-within:ring-2 focus-within:ring-blue-500'>
                            <input type='file' name='thumbnail' aria-label='Thumbnail' accept='image/png,image/jpeg' className='sr-only' onChange={handleThumbnailChange} />
                            {preview ? (
                                <PostImage src={preview} alt='Thumbnail' className='w-full h-full object-cover' />
                            ) : (
                                <>
                                    <svg width='1em' height='1em' viewBox='0 0 24 24' xmlns='http://www.w3.org/2000/svg' className='w-5 h-5 pointer-events-none'>
                                        <path d='M13 4.2a4 4 0 013.619 2.293c.305.036.615.076.929.12A4 4 0 0121 10.573v4.856a4 4 0 01-3.452 3.962c-1.987.275-3.836.412-5.548.412-1.712 0-3.561-.137-5.548-.412A4 4 0 013 15.43v-4.856a4 4 0 013.452-3.962 49.6 49.6 0 01.93-.12A3.998 3.998 0 0111 4.2h2zM12 9a4 4 0 100 8 4 4 0 000-8zm6 .2a1 1 0 100 2 1 1 0 000-2z' fill='currentColor' fillRule='evenodd'></path>
                                    </svg>
                                    <span className='ml-1.5 flex flex-row font-bold'>Thumbnail</span>
                                </>
                            )}
                        </label>
                    </div>
                    <div className='group flex flex-col items-stretch mt-6 w-full'>
                        <div className='relative flex rounded-2xl flex-row items-center h-12 px-4 overflow-hidden border-l-2 dark:text-gray-100 border-gray-700 dark:bg-gray-700 bg-gray-100 text-black hover:border-l-2 dark:hover:border-white cursor-text group-hover:text-gray-400 dark:focus-within:text-white focus-within:ring-2 focus-within:ring-blue-500 dark:focus-within:border-white'>
                            <input
                                placeholder='Post Title*'
                                aria-label='Post title'
                                name='title'
                                id='title'
                                maxLength={maxTitleLength}
                                size={1}
                                className='self-stretch text-ellipsis dark:group-hover:placeholder-white focus:text-black dark:focus:text-white dark:focus:placeholder-white min-w-0 bg-transparent focus:outline-none w-full h-full px-2'
                                required
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                            />
                            <div className='ml-2 font-bold'>
                                {maxTitleLength - title.length}
                            </div>
                        </div>
                    </div>
                    <div className='relative flex flex-col rounded dark:bg-gray-700 bg-white mt-4'>
                        {editorError ? <RequestFeedback error='Could not load the post editor.' onRetry={() => {
                            setEditorError(false);
                            setEditorAttempt(value => value + 1);
                        }} /> : <CKEditor key={editorAttempt} initialData={content} onChange={setContent}
                            onUploadChange={onUploadChange} onError={onEditorError} disabled={saving} />}
                    </div>
                    <div className='relative flex flex-col mt-4'>
                        <label htmlFor='newTag' className='font-bold text-gray-700 dark:text-gray-300'>Tags</label>
                        <div className='tags-input flex flex-row items-center'>
                            <input
                                type='text'
                                id='newTag'
                                list='available-post-tags'
                                placeholder='Find or add a tag'
                                onKeyDown={event => {
                                    if (event.key === 'Enter') {
                                        event.preventDefault();
                                        handleAddTag();
                                    }
                                }}
                                value={newTag}
                                onChange={(e) => setNewTag(e.target.value)}
                                className='flex-1 p-2 border border-gray-300 dark:border-gray-600 rounded-l bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100'
                            />
                            <datalist id='available-post-tags'>
                                {tagOptions.filter(option => !tags.some(tag => tag.name === option.name)).map(tag => (
                                    <option key={tag._id} value={tag.name} />
                                ))}
                            </datalist>
                            <button type='button' disabled={!newTag.trim()} onClick={handleAddTag} className='p-2 bg-blue-700 text-white rounded-r hover:bg-blue-600 dark:bg-blue-700 dark:hover:bg-blue-800'>
                                Add Tag
                            </button>
                        </div>
                        <div className='tags-list flex flex-wrap gap-2 mt-2'>
                            {tags.map(tag => (
                                <div key={tag.name} className='tag-item flex gap-3 items-center pl-[12px] bg-gray-200 dark:bg-gray-700 rounded text-gray-900 dark:text-gray-100'>
                                    {tag.name}
                                    <button type='button' aria-label={`Remove tag ${tag.name}`} onClick={() => handleRemoveTag(tag)} className='py-[2px] px-[4px] h-full rounded font-bold dark:bg-white bg-gray-700 text-[#FC538d] dark:text-red-400 hover:text-red-600 dark:hover:text-red-500'>
                                        x
                                    </button>
                                </div>
                            ))}
                            {tags.length > 0 && <button type='button' className='text-sm underline' onClick={() => {
                                setTags([]);
                                setNewTag('');
                                setTagsEdited(true);
                            }}>Clear tags</button>}
                        </div>
                    </div>
                    <div className='relative flex flex-col mt-4'>
                        <label htmlFor='category' className='font-bold text-gray-700 dark:text-gray-300'>Category</label>
                        <select
                            id='category'
                            required
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            className='p-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100'
                        >
                            <option value=''>Select a category</option>
                            {categories.map((category) => (
                                <option key={category._id} value={category._id}>
                                    {category.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <RequestFeedback error={Boolean(tagsResource.error) && 'Could not load tag suggestions.'} onRetry={tagsResource.retry}
                        loading={!tagsResource.data && 'Loading tag suggestions…'} />
                    <RequestFeedback error={Boolean(categoriesResource.error) && 'Could not load categories.'} onRetry={categoriesResource.retry}
                        loading={!categoriesResource.data && 'Loading categories…'} empty={categoriesResource.data?.length === 0 && 'No categories available.'} />
                    <RequestFeedback error={error} />
                    {(saving || uploadCount > 0) && <p role='status'>
                        {saving ? (thumbnail ? 'Uploading thumbnail and saving post…' : 'Saving post…') : 'Uploading images…'}
                    </p>}
                    <div className='relative mt-5 flex flex-wrap items-center justify-end gap-2'>
                        <button type='submit' disabled={saving || uploadCount > 0 || !categories.length || editorError} className='btn inline-flex cursor-pointer select-none flex-row items-center border no-underline shadow-none transition duration-200 ease-in-out justify-center font-bold h-10 px-5 rounded bg-blue-700 text-white ml-auto w-full tablet:mt-0 tablet:w-32 laptop:flex disabled:cursor-not-allowed disabled:opacity-60'>
                            {saving ? 'Saving…' : postId ? 'Update Post' : 'Create Post'}
                        </button>
                        {canResubmit && <button type="submit" value="resubmit"
                            disabled={saving || uploadCount > 0 || !categories.length || editorError}
                            className="rounded bg-blue-700 px-5 py-2 font-bold text-white disabled:opacity-60">
                            Save and resubmit for review
                        </button>}
                    </div>
                    </fieldset>
                </form>
            </div>
        </div>
    );
};

export default PostForm;
