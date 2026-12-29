import useFeedPageSize from '../hook/useFeedPageSize';
import { useLocation } from 'react-router-dom';
import Body from '../body/body';
import ListContentCard from '../body/listcontentcard';

const Home = () => {
    const { key } = useLocation();
    const pageSize = useFeedPageSize();
    return <Body content={<ListContentCard key={key} feedKey={key} pageSize={pageSize} />} />;
};

export default Home;