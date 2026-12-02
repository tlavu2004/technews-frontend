import { arrayOf, decodeTaxonomy } from '../../domain';
import { API_ENDPOINTS } from '../../config';
import { useApiResource } from '../hook/useResource';
import RequestFeedback from '../body/RequestFeedback';

const decodeItems = arrayOf(decodeTaxonomy);

const CategoryPage = () => {
  const { data: categories, error, retry } = useApiResource(API_ENDPOINTS.CATEGORIES, decodeItems);

  return (
    <div className="mx-auto w-full max-w-5xl p-4">
      <h1 className="text-3xl font-bold mb-4">Categories</h1>
      <RequestFeedback error={Boolean(error) && 'Could not load categories.'} onRetry={retry}
        loading={!categories && 'Loading categories…'} empty={categories?.length === 0 && 'No categories available.'} />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories?.map(category => (
          <div key={category._id} className="p-4 border rounded-lg">
            <h2 className="text-xl font-semibold">{category.name}</h2>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CategoryPage;