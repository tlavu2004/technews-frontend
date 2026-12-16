import DOMPurify from 'dompurify';
import { useMemo } from 'react';
import { populated, type Post } from '../../domain';

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function readingMinutes(html: string) {
    const fragment = DOMPurify.sanitize(html, { RETURN_DOM_FRAGMENT: true, USE_PROFILES: { html: true }, FORBID_TAGS: ['style'] });
    fragment.querySelectorAll('[hidden],template,noscript').forEach(node => node.remove());
    fragment.querySelectorAll('p,br,div,li,td,th,h1,h2,h3,h4,h5,h6,pre,blockquote,figcaption,section,article')
        .forEach(node => { node.before(' '); node.after(' '); });
    const words = fragment.textContent?.match(/\S+/gu)?.length ?? 0;
    return Math.ceil(words / 200);
}

export default function DatePost({ post, showAuthor = true }: { post: Post; showAuthor?: boolean }) {
    const minutes = useMemo(() => readingMinutes(post.content), [post.content]);
    const username = populated(post.authorId)?.username;
    const date = new Date(post.publishedAt || post.createdAt);
    return <p className="flex flex-wrap gap-x-2 text-sm text-gray-600 dark:text-gray-400">
        {Number.isFinite(date.getTime()) && <time dateTime={date.toISOString()}>
            {post.publishedAt ? 'Published' : 'Created'} {dateFormat.format(date)}
        </time>}
        {minutes > 0 && <span>· {minutes} min read</span>}
        {showAuthor && username && <span>· By @{username}</span>}
    </p>;
}
