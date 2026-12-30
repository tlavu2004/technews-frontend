import PostCompletion from './PostCompletion';
import { hasPostContent } from './hasPostContent';
import PostTagPicker, { tagLimit } from './PostTagPicker';
import CategoryPicker from '../form/CategoryPicker';
import { taxonomyKey } from '../form/taxonomy';
import { formatFileSize, useThumbnailPreview } from './useThumbnailPreview';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faEye, faPen } from '@fortawesome/free-solid-svg-icons';
import DOMPurify from 'dompurify';
import { usePostDraft } from './usePostDraft';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import PostReviewActions from '../body/PostReviewActions';
import PostTaxonomy from '../body/PostTaxonomy';
import { arrayOf, decodePostState, decodeTaxonomy, populated, referenceId, type Post, type PostState, type Taxonomy } from '../../domain';
import { dataPayload, readApi } from '../api/response';
import { apiFetch } from '../api/client';
import { resubmitPost } from '../api/post';
import ModerationHistory from '../body/ModerationHistory';
import PostImage from '../card/PostImage';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useApiResource } from '../hook/useResource';
import RequestFeedback from '../body/RequestFeedback';
import CKEditor from '../ckeditor/CKeditor';
import { API_ENDPOINTS } from '../../config';
import { showSuccessAlert } from '../../utils/alert';

const requiredMark = <span aria-hidden="true" className="text-red-600 dark:text-red-400">*</span>;
const fieldLabel = 'mb-2 block font-bold text-gray-700 dark:text-gray-300';
const decodeItems = arrayOf(decodeTaxonomy);
type FormTag = Pick<Taxonomy, 'name'> & Partial<Pick<Taxonomy, 'isActive'>>;

function tagNames(tags: FormTag[]) {
    return JSON.stringify(tags.map(tag => taxonomyKey(tag.name)).sort());
}

const PostForm = ({ postId, initialData, reviewer, canResubmit = false, onSubmit }: {
    postId?: string; initialData?: Post; reviewer?: boolean; canResubmit?: boolean; onSubmit: (post: PostState) => void;
}) => {
    const { state } = useLocation();
    const navigate = useNavigate();
    const [previewing, setPreviewing] = useState(false);
    const [title, setTitle] = useState(initialData?.title || '');
    const [editRevisionId, setEditRevisionId] = useState(initialData?.revisionId ?? '');
    const [content, setContent] = useState(initialData?.content || '');
    const [thumbnail, setThumbnail] = useState<File | null>(null);
    const [thumbnailError, setThumbnailError] = useState('');
    const thumbnailInput = useRef<HTMLInputElement>(null);
    const chooseThumbnail = useRef<HTMLButtonElement>(null);
    const [savePhase, setSavePhase] = useState<'idle' | 'saving' | 'confirmed'>('idle');
    const saving = savePhase !== 'idle';
    const showProgress = savePhase === 'saving';
    const [resubmitting, setResubmitting] = useState(false);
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
    const [initialTags, setInitialTags] = useState<FormTag[]>(() => initialData?.tagsId.flatMap(tag => populated(tag) ?? []) ?? []);
    const [tags, setTags] = useState(initialTags);
    const tagsEdited = tagNames(tags) !== tagNames(initialTags);
    const tagsResource = useApiResource(API_ENDPOINTS.TAGS, decodeItems);
    const tagOptions = tagsResource.data ?? [];
    const [newTag, setNewTag] = useState('');
    const [tagHelpOpen, setTagHelpOpen] = useState(false);
    const categoriesResource = useApiResource(API_ENDPOINTS.CATEGORIES, decodeItems);
    const categories = categoriesResource.data ?? [];
    const [selectedCategory, setSelectedCategory] = useState(referenceId(initialData?.categoryId) || '');
    const originalCategory = populated(initialData?.categoryId);
    const unavailableCategory = originalCategory?._id === selectedCategory &&
        !categories.some(category => category._id === selectedCategory) ? originalCategory : undefined;
    const selectedCategoryItem = categories.find(category => category._id === selectedCategory) ?? unavailableCategory;
    const draft = usePostDraft(postId, initialData?.reviewVersion, {
        title, content, selectedCategory, newTag, tags: tagsEdited ? tags : initialTags, tagsEdited, hasThumbnail: !!thumbnail,
    }, saving || uploadCount > 0, thumbnail);
    const previewFile = draft.pending ? draft.storedFile : thumbnail;

    function restoreDraft() {
        const data = draft.pending;
        if (!data) return;
        setTitle(data.title);
        setContent(data.content);
        setSelectedCategory(data.selectedCategory);
        setTags(data.tags);
        setNewTag(data.newTag);
        if (draft.storedFile) setThumbnail(draft.storedFile);
        else if (data.hasThumbnail) setThumbnailError('Thumbnail unavailable. Please select it again.');
        setPreviewing(false);
        draft.resume();
    }
    // Let IMEs finish replacing characters before enforcing the limit on submission.
    const normalizedTitle = title.normalize('NFC');
    const remaining = 250 - normalizedTitle.length;
    const titleTooLong = remaining < 0;

    const image = useThumbnailPreview(previewFile);
    const preview = image?.url;
    const thumbnailSrc = thumbnail ? preview : initialData?.thumbnail;
    const thumbnailIssue = image?.error || thumbnailError;
    const thumbnailBlocked = !!thumbnail && !preview;

    const contentReady = useMemo(() => hasPostContent(content), [content]);
    const fields = [
        { name: 'Post thumbnail', valid: !!thumbnailSrc && !thumbnailBlocked, selector: '#choose-thumbnail' },
        { name: 'Post title', valid: !!normalizedTitle.trim() && !titleTooLong, selector: '#title' },
        { name: 'Post content', valid: contentReady, selector: '.ck-source-editing-area textarea, .ck-editor__main > [contenteditable="true"]' },
        { name: 'Category', valid: Boolean(selectedCategoryItem), selector: '#category' },
    ];
    const submitBlocked = fields.some(field => !field.valid) || saving || uploadCount > 0 || editorError;

    const handleThumbnailChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (!file) return;
        setThumbnailError('');
        setThumbnail(file);
    };
    
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const submitter = e.nativeEvent instanceof SubmitEvent ? e.nativeEvent.submitter : null;
        const shouldResubmit = canResubmit && submitter?.getAttribute('value') === 'resubmit';
        if (submitBlocked || previewing || savingLock.current) return;
        setError('');
        if (taxonomyKey(newTag)) {
            setError('Add the typed tag or clear the tag field before saving.');
            document.getElementById('newTag')?.focus();
            return;
        }
        if (tagsEdited && new Set(tags.map(tag => taxonomyKey(tag.name))).size > tagLimit) {
            setError('Choose at most 10 different tags before saving changes to tags.');
            return;
        }
        const includeTags = !postId || tagsEdited;
        if (includeTags && initialData?.tagsId.some(tag => typeof tag === 'string')) {
            setError('Some existing tags could not be loaded. Reload the editor before changing tags.');
            return;
        }
        savingLock.current = true;
        setSavePhase('saving');
    
        // Tạo FormData
        const formData = new FormData();
        formData.append('title', normalizedTitle);
        formData.append('content', content);
        formData.append('categoryId', selectedCategory);
        if (initialData?.reviewVersion) formData.append('reviewVersion', initialData.reviewVersion);
        if (postId) formData.append('editRevisionId', editRevisionId);
        if (includeTags) formData.append('tags', JSON.stringify(tags.map(tag => tag.name)));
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
            setInitialTags(tags);
            setNewTag('');
            setEditRevisionId(result.data.revisionId ?? '');
            if (shouldResubmit && postId) {
                setResubmitting(true);
                const submitted = await resubmitPost(postId, result.data.revisionId).catch(() => null);
                if (!submitted?.success) {
                    setError(`Post saved. ${submitted?.message || 'Could not resubmit for review. Try again.'}`);
                    return;
                }
                draft.complete();
                setSavePhase('confirmed');
                await showSuccessAlert('Post resubmitted', 'Your changes have been sent for review.', false);
                onSubmit(submitted.data);
                return;
            }
            const message = result.data.revisionId && result.data.status === 'PENDING'
                ? result.data.isHidden ? 'Revision saved for review. The post remains hidden.' : 'Revision saved for review. The published version is still live.'
                : result.data.status === 'PENDING' ? 'Post saved and pending review.' : `Post saved. Status: ${result.data.status}.`;
            draft.complete();
            setSavePhase('confirmed');
            await showSuccessAlert(postId ? 'Post updated' : 'Post created', message, false);
            onSubmit(result.data);
        } catch {
            setError('Could not save the post. Your changes are still here. Try again.');
        } finally {
            savingLock.current = false;
            setSavePhase('idle');
            setResubmitting(false);
        }
    };

    const pending = draft.pending;
    const previewTitle = pending?.title ?? title;
    const previewContent = pending?.content ?? content;
    const previewImage = pending ? (pending.hasThumbnail ? preview : initialData?.thumbnail) : thumbnailSrc;
    const previewTags = previewing ? (pending?.tags ?? tags) : [];
    const previewCategoryId = pending?.selectedCategory ?? selectedCategory;
    const previewCategory = categories.find(category => category._id === previewCategoryId)?.name ??
        (originalCategory?._id === previewCategoryId ? originalCategory?.name : undefined);
    const article = previewing && <article id="post-preview" className="mt-5 space-y-4">
        {previewImage && <PostImage src={previewImage} alt="Post thumbnail" className="h-44 w-full rounded-xl object-cover sm:h-72" />}
        {previewTitle.trim() ? <h2 className="break-words text-3xl font-bold">{previewTitle.trim()}</h2> :
            <p className="flex items-center gap-2 text-sm font-medium text-amber-800 dark:text-amber-300">
                <FontAwesomeIcon icon={faPen} /> No title added yet
            </p>}
        <PostTaxonomy category={previewCategory ? { name: previewCategory } : undefined} tags={previewTags} />
        {!previewContent.trim() ? <p className="rounded-xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-600 dark:border-gray-600 dark:text-gray-300">
            Add content in the editor to see it here.
        </p> : <div className="main-container ck-content article-content min-w-0 w-full overflow-x-auto"
            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(previewContent, { USE_PROFILES: { html: true }, FORBID_TAGS: ['style'], ADD_TAGS: ['oembed'], ADD_ATTR: ['url'] }) }} />}
    </article>;

    if (draft.pending) return (
        <section aria-labelledby="restore-heading" className={previewing ? "mx-auto w-full max-w-4xl p-4 sm:p-6" : "mx-auto my-10 max-w-lg p-4"}>
            <div className="rounded-xl border border-gray-300 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-900">
                <h1 id="restore-heading" className="text-xl font-bold">Restore unsaved draft?</h1>
                <p hidden={previewing} className="my-4 break-words">{draft.pending.title.trim() || <em className="text-sm text-gray-600 dark:text-gray-300">No title added yet</em>}</p>
                <p className="my-4 text-sm text-gray-600 dark:text-gray-300">This draft is saved in this tab. {draft.loadingFile ? 'Loading thumbnail…' : draft.pending.hasThumbnail && !draft.storedFile && 'Thumbnail unavailable. Select it again after restoring.'}</p>
                <div className="flex flex-wrap items-center justify-end gap-2">
                    <button type="button" aria-controls={previewing ? "post-preview" : undefined} aria-expanded={previewing} onClick={() => setPreviewing(!previewing)}
                        className="mr-auto inline-flex items-center gap-2 rounded-lg border border-blue-400 px-3 py-2 text-blue-700 hover:bg-blue-100 dark:text-blue-200 dark:hover:bg-gray-800">
                        <FontAwesomeIcon icon={previewing ? faArrowLeft : faEye} /> {previewing ? 'Back' : 'Preview draft'}
                    </button>
                    <button type="button" className="rounded-lg border px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-800" onClick={() => { setPreviewing(false); draft.discard(); }}>Discard</button>
                    <button type="button" className="rounded-lg bg-blue-700 px-4 py-2 text-white hover:bg-blue-800 disabled:opacity-50" disabled={draft.loadingFile} onClick={restoreDraft}>Restore</button>
                </div>
            </div>
            {article}
        </section>
    );

    return (
        <div className='mx-auto w-full max-w-4xl p-4 sm:p-6'>
            <div className="flex flex-wrap items-center justify-between gap-3">
                {previewing ? <h1 className="order-last ml-auto flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                    <FontAwesomeIcon icon={faEye} /> Preview
                </h1> : <h1 className="mr-auto text-2xl font-bold">{postId ? 'Edit Post' : 'Create Post'}</h1>}
                {postId && !previewing && <Link to={'/post/' + postId + '?revision=1'} state={state} onClick={event => {
                    if (state?.editFromApp && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                        event.preventDefault();
                        navigate(-1);
                    }
                }}
                    className="order-first inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 font-medium text-gray-900 hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700">
                    <FontAwesomeIcon icon={faArrowLeft} /> Back
                </Link>}
                <button type="button" aria-controls={previewing ? "post-preview" : undefined} aria-expanded={previewing}
                    disabled={saving || uploadCount > 0 || editorError}
                    onClick={() => setPreviewing(!previewing)}
                    className={previewing ? "order-first inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 font-medium text-gray-900 hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700" : "inline-flex items-center gap-2 rounded-lg border border-blue-600 px-4 py-2 font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50 dark:border-blue-400 dark:text-blue-200 dark:hover:bg-gray-800"}>
                    <FontAwesomeIcon icon={previewing ? faArrowLeft : faEye} />
                    {previewing ? 'Back' : 'Preview post'}
                </button>
            </div>
            {article}
            <div hidden={previewing}>
            {draft.warning && <p role="alert">{draft.warning}</p>}
            {initialData?.revisionId && <p className="mt-2">
                {initialData.isHidden ? 'You are editing a revision of a hidden post.' : 'You are editing a revision. The published version stays live during review.'}
            </p>}
            {postId && <div className="mt-4 space-y-3">
                <ModerationHistory postId={postId} formLabel={fieldLabel}
                    rejectionReason={initialData?.status === 'REJECTED' ? initialData.rejectionReason : undefined} />
            </div>}
            <div className='mt-3 w-full min-w-0'>
                <form onSubmit={handleSubmit} aria-busy={showProgress} className='flex flex-col gap-4'>
                    <fieldset disabled={saving} className='flex min-w-0 flex-col gap-4'>
                    <section aria-labelledby="thumbnail-title">
                        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                            <h2 id="thumbnail-title" className="font-bold text-gray-700 dark:text-gray-300">Post thumbnail {requiredMark}</h2>
                            <p className="ml-auto -translate-y-0.5 text-right text-xs italic text-gray-600 dark:text-gray-300">Fields marked with {requiredMark} are required.</p>
                        </div>
                        <div className="flex flex-col gap-4 rounded-xl border border-gray-300 p-4 dark:border-gray-700 sm:flex-row sm:items-center">
                            <div className="flex aspect-video w-full shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100 text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-300 sm:w-60">
                                {thumbnailSrc
                                    ? <PostImage src={thumbnailSrc} alt="Thumbnail preview" className="size-full object-cover" />
                                    : <span>{!thumbnail ? 'No thumbnail selected' : image?.error ? 'Preview unavailable' : 'Checking image…'}</span>}
                            </div>
                            <div className="min-w-0 space-y-2">
                                {thumbnail && <div role="status">
                                    <p className="break-all text-sm font-semibold">{thumbnail.name}</p>
                                    <p className="text-sm tabular-nums text-gray-700 dark:text-gray-200">
                                        {[thumbnail.type.split('/')[1]?.toUpperCase(), formatFileSize(thumbnail.size), image?.dimensions].filter(Boolean).join(' · ')}
                                    </p>
                                </div>}
                                <p id="thumbnail-hint" className="text-sm text-gray-600 dark:text-gray-300">
                                    JPEG or PNG · Up to 10 MiB and 25 MP
                                </p>
                                <input ref={thumbnailInput} type="file" name="thumbnail" accept="image/png,image/jpeg"
                                    hidden onChange={handleThumbnailChange} />
                                <div className="flex flex-wrap items-center gap-3">
                                    <button id="choose-thumbnail" ref={chooseThumbnail} type="button"
                                        aria-describedby={thumbnailIssue ? 'thumbnail-hint thumbnail-error' : 'thumbnail-hint'}
                                        onClick={() => thumbnailInput.current?.click()}
                                        className="rounded-md bg-blue-700 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-800 focus:ring-4 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-blue-300 dark:focus:ring-offset-gray-900 disabled:opacity-60">
                                        {thumbnail || thumbnailSrc ? 'Change thumbnail' : 'Choose thumbnail'}
                                    </button>
                                    {thumbnail && <button type="button"
                                        onClick={() => {
                                            setThumbnail(null);
                                            setThumbnailError('');
                                            chooseThumbnail.current?.focus();
                                        }}
                                        className="rounded-md border border-gray-400 px-3 py-2 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800">
                                        {initialData?.thumbnail ? 'Keep current thumbnail' : 'Clear selection'}
                                    </button>}
                                </div>
                                {thumbnailIssue && <p id="thumbnail-error" role="alert" className="text-sm text-red-700 dark:text-red-300">{thumbnailIssue}</p>}
                            </div>
                        </div>
                    </section>
                    <div className='flex flex-col mt-4 w-full'>
                        <label htmlFor='title' className={fieldLabel}>Post title {requiredMark}</label>
                        <div className='relative flex h-12 items-center rounded-xl border border-slate-300 bg-slate-50 px-4 text-slate-950 focus-within:ring-2 focus-within:ring-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-50'>
                            <div className="h-full min-w-0 flex-1 overflow-x-auto overflow-y-hidden [scroll-padding-inline:8px] [scrollbar-width:none]">
                                <input
                                    placeholder='Enter a title'
                                    name='title'
                                    id='title'
                                    aria-invalid={titleTooLong}
                                    aria-describedby={titleTooLong ? 'title-limit' : 'title-count'}
                                    size={1}
                                    className='h-full w-full supports-[field-sizing:content]:w-auto supports-[field-sizing:content]:min-w-full [field-sizing:content] bg-transparent px-2 caret-black dark:caret-white font-medium placeholder:text-slate-600 dark:placeholder:text-slate-300 focus:outline-none'
                                    required
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    onInput={({ currentTarget: input }) => {
                                        // Keep the trailing padding visible when the browser scrolls to the caret.
                                        const viewport = input.parentElement;
                                        if (viewport && input.selectionStart === input.value.length) {
                                            viewport.scrollLeft = viewport.scrollWidth;
                                        }
                                    }}
                                />
                            </div>
                            <span id="title-count" className={`ml-2 min-w-[7ch] shrink-0 text-right text-sm tabular-nums ${titleTooLong ? 'font-semibold text-red-700 dark:text-red-300' : 'text-slate-600 dark:text-slate-300'}`}>
                                {normalizedTitle.length}/250
                            </span>
                        </div>
                        {titleTooLong && <p id="title-limit" role="status" className="mt-2 text-sm text-red-700 dark:text-red-300">
                            Remove {-remaining} {remaining === -1 ? 'character' : 'characters'} before saving.
                        </p>}
                    </div>
                    <section aria-labelledby="content-heading" className="mt-4">
                        <h2 id="content-heading" className={fieldLabel}>Post content {requiredMark}</h2>
                        {editorError ? <RequestFeedback error='Could not load the post editor.' onRetry={() => {
                            setEditorError(false);
                            setEditorAttempt(value => value + 1);
                        }} /> : <CKEditor key={editorAttempt} initialData={content} onChange={setContent}
                            onUploadChange={onUploadChange} onError={onEditorError} disabled={saving} />}
                        {uploadCount > 0 && <p role="status" className="rounded-b bg-blue-50 px-3 py-2 text-sm text-blue-900 dark:bg-blue-950 dark:text-blue-200">
                            Uploading {uploadCount} editor {uploadCount === 1 ? 'image' : 'images'}… Saving will be available when uploads finish.
                        </p>}
                    </section>
                    <div className='relative flex flex-col mt-4'>
                        <div className="mb-2 flex items-center gap-2">
                            <label htmlFor="newTag" className="font-bold text-gray-700 dark:text-gray-300">Tags</label>
                            <div className="group relative" onKeyDown={event => {
                                if (event.key === 'Escape') setTagHelpOpen(false);
                            }}>
                                <button type="button" aria-label="Tag picker help" aria-expanded={tagHelpOpen}
                                    aria-controls="tag-picker-help" aria-describedby="tag-picker-help"
                                    className="grid size-7 place-items-center rounded-full border border-gray-400 text-sm focus-visible:outline focus-visible:outline-2"
                                    onClick={() => setTagHelpOpen(value => !value)} onBlur={() => setTagHelpOpen(false)}>?</button>
                                <p id="tag-picker-help" className={('absolute left-0 top-full z-30 w-[min(17rem,calc(100vw-5rem))] rounded-lg border border-gray-300 bg-white p-3 text-sm leading-relaxed shadow-lg dark:border-gray-600 dark:bg-gray-800 ') +
                                    (tagHelpOpen ? 'block' : 'hidden group-hover:block')}>
                                    <strong className="block font-semibold">↑ / ↓ and Enter</strong>
                                    Select a suggestion. Enter can reuse a unique match even without accents.
                                    <span className="mt-2 block">Use <strong>Add Tag</strong> to create a separate name.</span>
                                </p>
                            </div>
                        </div>
                        <PostTagPicker options={tagOptions} selected={tags} input={newTag}
                            onInput={setNewTag} onChange={setTags} disabled={saving} />
                    </div>
                    <div className='relative flex flex-col mt-4'>
                        <label htmlFor='category' className={fieldLabel}>Category {requiredMark}</label>
                        <CategoryPicker options={categories} value={selectedCategoryItem} onChange={setSelectedCategory}
                            disabled={saving} />
                        {unavailableCategory && categoriesResource.data && <p role="status" className="mt-2 text-sm">
                            The existing category is disabled. You can keep it or choose an available category.
                        </p>}
                        {postId && !originalCategory && !selectedCategoryItem && <p role="status" className="mt-2 text-sm">
                            The existing category is missing. Choose a replacement before saving.
                        </p>}
                    </div>
                    <RequestFeedback error={Boolean(tagsResource.error) && 'Could not load tag suggestions.'} onRetry={tagsResource.retry}
                        loading={!tagsResource.data && 'Loading tag suggestions…'} empty={tagsResource.data?.length === 0 && 'No existing tag suggestions.'} />
                    <RequestFeedback error={Boolean(categoriesResource.error) && 'Could not load categories.'} onRetry={categoriesResource.retry}
                        loading={!categoriesResource.data && 'Loading categories…'} empty={categoriesResource.data?.length === 0 && 'No categories available.'} />
                    <PostCompletion fields={fields} />
                    <RequestFeedback error={error} />
                    {showProgress && <p role='status' className='flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-200'>
                        <span aria-hidden='true' className='size-4 shrink-0 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin' />
                        {resubmitting ? 'Submitting changes for review…' : thumbnail ? 'Uploading thumbnail and saving post…' : 'Saving post…'}
                    </p>}
                    <div className='relative mt-5 flex flex-wrap items-center justify-end gap-2'>
                        <button type='submit' disabled={submitBlocked} className='btn inline-flex cursor-pointer select-none flex-row items-center border no-underline shadow-none transition duration-200 ease-in-out justify-center font-bold h-10 px-5 rounded bg-blue-700 text-white ml-auto w-full tablet:mt-0 tablet:w-32 laptop:flex disabled:cursor-not-allowed disabled:opacity-60'>
                            {showProgress && resubmitting ? 'Submitting…' : showProgress ? 'Saving…' : uploadCount ? 'Uploading…' : postId ? 'Update Post' : 'Create Post'}
                        </button>
                        {canResubmit && <button type="submit" value="resubmit"
                            disabled={submitBlocked}
                            className="rounded bg-blue-700 px-5 py-2 font-bold text-white disabled:opacity-60">
                            Save and resubmit for review
                        </button>}
                    </div>
                    </fieldset>
                </form>
                {reviewer && initialData?.status === 'PENDING' && (
                    <div className="mt-5">
                        <PostReviewActions post={initialData} editing onDiscard={draft.complete}
                            dirty={Boolean(saving || uploadCount || thumbnail || title !== initialData.title ||
                                content !== initialData.content || tagsEdited || newTag.trim() ||
                                selectedCategory !== (referenceId(initialData.categoryId) || '') || editorError)}
                            onReviewed={() => navigate('/admin/review-posts', { state })} />
                    </div>
                )}
            </div>
            </div>
        </div>
    );
};

export default PostForm;
