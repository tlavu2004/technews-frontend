import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLink } from '@fortawesome/free-solid-svg-icons';
import { showShareLink } from '../../utils/alert';

export default function ShareButton({ postId, size = '' }: { postId?: string; size?: string }) {
    const [copied, setCopied] = useState(false);
    if (!postId) return null;

    const share = async () => {
        const url = new URL(`/post/${encodeURIComponent(postId)}`, window.location.origin).href;
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
        } catch {
            showShareLink(url);
        }
    };

    return (
        <div className='flex items-center gap-1'>
            <button type='button' aria-label='Share public post' title='Copy public link'
                className={`flex ${size} items-center justify-center rounded-lg hover:bg-purple-100 dark:hover:bg-purple-900`} onClick={share}>
                <FontAwesomeIcon icon={faLink} aria-hidden='true' />
            </button>
            <span role='status' className='text-xs'>{copied ? 'Link copied' : ''}</span>
        </div>
    );
}
