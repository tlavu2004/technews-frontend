export default function RequestFeedback({ error, loading, empty, onRetry }: { error?: string | false | null; loading?: string | false | null; empty?: string | false | null; onRetry?: () => void }) {
    if (error) {
        return (
            <div className='my-3 rounded-lg border border-red-300 bg-red-50 p-4 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100'>
                <p role='alert'>{error}</p>
                {onRetry && <button type='button' className='mt-2 rounded border border-current px-3 py-1 font-medium' onClick={onRetry}>Try again</button>}
            </div>
        );
    }
    if (loading) return <p role='status' className='my-3 rounded-lg bg-gray-100 p-4 dark:bg-gray-800'>{loading}</p>;
    if (empty) return <p className='my-3 rounded-lg bg-gray-100 p-4 dark:bg-gray-800'>{empty}</p>;
    return null;
}
