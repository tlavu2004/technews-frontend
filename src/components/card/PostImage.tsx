import type { ComponentPropsWithoutRef } from 'react';
import fallback from '../../assets/post-image-placeholder.svg';

export function applyPostImageFallback(image: HTMLImageElement) {
    if (image.getAttribute('src') === fallback) return;
    image.removeAttribute('srcset');
    image.src = fallback;
}

export default function PostImage({ src, ...props }: ComponentPropsWithoutRef<'img'>) {
    return <img {...props} src={src || fallback} onError={event => applyPostImageFallback(event.currentTarget)} />;
}
