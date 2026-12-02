import { API_ENDPOINTS } from '../../config';
import { useApiResource } from '../hook/useResource';
import RequestFeedback from '../body/RequestFeedback';
import Tag from '../card/tag.jsx';

const TagPage = () => {
  const { data: tags, error, retry } = useApiResource(API_ENDPOINTS.TAGS);

  return (
    <div className="mx-auto w-full max-w-5xl p-4">
      <h1 className="text-3xl font-bold mb-4">Tags</h1>
      <RequestFeedback error={error && 'Could not load tags.'} onRetry={retry}
        loading={!tags && 'Loading tags…'} empty={tags?.length === 0 && 'No tags available.'} />
      <div className="flex flex-row flex-wrap gap-4">
        {tags?.map(tag => (
          <Tag key={tag._id} tagName={tag.name} />
        ))}
      </div>
    </div>
  );
};

export default TagPage;