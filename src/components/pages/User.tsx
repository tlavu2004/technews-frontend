import { useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { fetchPublicUser } from '../api/user';
import UserCard from '../card/usercard';
import RequestFeedback from '../body/RequestFeedback';
import ListContentCard from '../body/listcontentcard';
import { useResource } from '../hook/useResource';

export default function User() {
    const { id } = useParams();
    const load = useCallback((signal: AbortSignal) => fetchPublicUser(id ?? '', signal), [id]);
    const { data, error, retry } = useResource(load);
    const user = data?._id === id ? data : undefined;

    return (
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-8">
            <RequestFeedback error={Boolean(error) && 'Could not load this profile.'} onRetry={retry}
                loading={!error && !user && 'Loading profile…'} />
            {user && <>
                <section className="space-y-3">
                    <UserCard key={user._id} userId={user._id} Username={user.username}
                        Name={user.profile.name || user.username} Image={user.profile.avatar} />
                    {user.profile.bio && <p className="whitespace-pre-wrap">{user.profile.bio}</p>}
                </section>
                <h2 className="text-lg font-semibold">Published posts</h2>
                <ListContentCard key={user._id} authorId={user._id} />
            </>}
        </main>
    );
}
