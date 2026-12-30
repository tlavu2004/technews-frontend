import { useSyncExternalStore } from 'react';

// Match the feed grid's sm and xl breakpoints, with three rows per page.
const twoColumns = '(min-width: 640px)';
const threeColumns = '(min-width: 1280px)';

function subscribeToGridWidth(onChange: () => void) {
    const queries = [twoColumns, threeColumns].map(query => window.matchMedia(query));
    queries.forEach(query => query.addEventListener('change', onChange));
    return () => queries.forEach(query => query.removeEventListener('change', onChange));
}

function feedPageSize() {
    if (window.matchMedia(threeColumns).matches) return 9;
    return window.matchMedia(twoColumns).matches ? 6 : 3;
}

export default function useFeedPageSize() {
    return useSyncExternalStore(subscribeToGridWidth, feedPageSize);
}
