import { useState, type FormEvent } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faAngleLeft, faAngleRight, faAnglesLeft, faAnglesRight } from '@fortawesome/free-solid-svg-icons';

const pageSize = 12;

export function useTaxonomyPagination<T>(items: T[]) {
    const [requested, setPage] = useState(1);
    const total = Math.max(1, Math.ceil(items.length / pageSize));
    const page = Math.min(requested, total);
    return {
        items: items.slice((page - 1) * pageSize, page * pageSize),
        page, total, setPage,
    };
}

export default function TaxonomyPagination({ page, total, setPage }: {
    page: number; total: number; setPage: (page: number) => void;
}) {
    if (total === 1) return null;
    const button = 'grid size-10 place-items-center rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-40 dark:border-gray-600 dark:hover:bg-gray-700';
    function jump(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const input = event.currentTarget.elements.namedItem('page') as HTMLInputElement;
        const value = input.valueAsNumber;
        const next = Number.isInteger(value) ? Math.min(total, Math.max(1, value)) : page;
        input.value = String(next);
        setPage(next);
    }
    return (
        <nav aria-label="Taxonomy pagination" className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
            <button type="button" className={button} disabled={page === 1} aria-label="First page" onClick={() => setPage(1)}>
                <FontAwesomeIcon icon={faAnglesLeft} />
            </button>
            <button type="button" className={button} disabled={page === 1} aria-label="Previous page" onClick={() => setPage(page - 1)}>
                <FontAwesomeIcon icon={faAngleLeft} />
            </button>
            <form noValidate onSubmit={jump} className="flex items-center gap-1.5">
                <input key={page} type="number" name="page" min={1} max={total} defaultValue={page} aria-label="Page number"
                    className="h-10 w-16 rounded-lg border px-2 text-center dark:border-gray-600 dark:bg-gray-800" />
                <span aria-live="polite">/ {total}</span>
            </form>
            <button type="button" className={button} disabled={page === total} aria-label="Next page" onClick={() => setPage(page + 1)}>
                <FontAwesomeIcon icon={faAngleRight} />
            </button>
            <button type="button" className={button} disabled={page === total} aria-label="Last page" onClick={() => setPage(total)}>
                <FontAwesomeIcon icon={faAnglesRight} />
            </button>
        </nav>
    );
}
