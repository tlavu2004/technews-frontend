import { useLocation } from 'react-router-dom';
import Body from '../body/body';
import ListContentCard from '../body/listcontentcard';

const Home = () => {
    const { key } = useLocation();
    return <Body content={<ListContentCard key={key} feedKey={key} />} />;
};

export default Home;