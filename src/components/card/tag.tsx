import { Link } from 'react-router-dom';

export default function Tag({ tagName, PostStyle = false, to }: {
    tagName: string; PostStyle?: boolean; to?: string;
}) {
    const className = PostStyle
        ? 'rounded-lg bg-gray-100 px-2 py-1 font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-200'
        : 'rounded-lg border border-gray-400 px-2 py-1 text-xs text-gray-700 dark:border-gray-600 dark:text-gray-200';
    return to ? <Link to={to} className={className + ' hover:underline focus-visible:underline'}>{tagName}</Link>
        : <span className={className}>{tagName}</span>;
}
