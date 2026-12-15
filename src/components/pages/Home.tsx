import { useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import Body from '../body/body';
import ListContentCard from '../body/listcontentcard';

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

const Home = () => {
    const { key } = useLocation();
    const pageSize = useSyncExternalStore(subscribeToGridWidth, feedPageSize);
    return <Body content={<ListContentCard key={key} feedKey={key} pageSize={pageSize} />} />;
};

export default Home;