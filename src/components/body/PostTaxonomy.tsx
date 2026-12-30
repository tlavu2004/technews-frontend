import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFolderOpen, faTags } from '@fortawesome/free-solid-svg-icons';
import { Link } from 'react-router-dom';

type Item = { name: string; id?: string; to?: string };

const categoryStyle = 'max-w-full break-words rounded-md bg-blue-50 px-2 py-1 font-medium text-blue-800 dark:bg-blue-950 dark:text-blue-200';
const tagStyle = 'max-w-full break-words rounded-full bg-gray-100 px-3 py-1 dark:bg-gray-800';

export default function PostTaxonomy({ category, tags }: { category?: Item; tags: Item[] }) {
    if (!category && !tags.length) return null;

    return (
        <dl className="flex flex-col gap-3 border-b border-gray-200 pb-4 text-sm dark:border-gray-700">
            {category && <div className="flex min-w-0 flex-wrap items-center gap-2">
                <dt className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                    <FontAwesomeIcon icon={faFolderOpen} aria-hidden="true" /> Category:
                </dt>
                <dd className={categoryStyle}>{category.to
                    ? <Link to={category.to} className="hover:underline focus-visible:underline">{category.name}</Link>
                    : category.name}</dd>
            </div>}
            {tags.length > 0 && <div className="flex min-w-0 flex-wrap items-center gap-2">
                <dt className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                    <FontAwesomeIcon icon={faTags} aria-hidden="true" /> Tags:
                </dt>
                {tags.map(tag => <dd key={tag.id ?? tag.name} className={tagStyle}>{tag.to
                    ? <Link to={tag.to} className="hover:underline focus-visible:underline">#{tag.name}</Link>
                    : '#' + tag.name}</dd>)}
            </div>}
        </dl>
    );
}
