import DOMPurify from 'dompurify';

export function hasPostContent(html: string) {
    const fragment = DOMPurify.sanitize(html, { RETURN_DOM_FRAGMENT: true, ADD_TAGS: ['oembed'], FORBID_TAGS: ['style'] });
    return !!fragment.textContent?.replace(/[\s\u200B\uFEFF]/gu, '') ||
        !!fragment.querySelector('img[src]:not([src=""]), video[src], audio[src], oembed[url]');
}
