type Field = { name: string; valid: boolean; selector: string };

export default function PostCompletion({ fields }: { fields: Field[] }) {
    const missing = fields.filter(field => !field.valid);
    const complete = fields.length - missing.length;
    return (
        <section aria-label="Post completion" className="mt-3 rounded-xl border border-gray-300 p-4 dark:border-gray-700">
            <div className="flex justify-between font-semibold" role="status">
                <span>Post completion</span>
                <span className="tabular-nums">{complete}/{fields.length}</span>
            </div>
            <progress aria-label="Required fields completed" value={complete} max={fields.length}
                className="my-2 block h-2 w-full overflow-hidden rounded-full accent-blue-600" />
            {missing.length > 0 && <div className="flex flex-wrap items-center gap-2 text-sm">
                <span>Needs attention</span>
                {missing.map(({ name, selector }) => (
                    <button type="button" key={name}
                        className="rounded-md bg-blue-50 px-2 py-1 font-medium text-blue-800 hover:underline dark:bg-blue-950 dark:text-blue-200"
                        onClick={event => {
                            const field = Array.from(event.currentTarget.form?.querySelectorAll<HTMLElement>(selector) ?? [])
                                .find(element => element.getClientRects().length > 0);
                            field?.scrollIntoView({ block: 'center' });
                            field?.focus({ preventScroll: true });
                        }}>
                        {name}
                    </button>
                ))}
            </div>}
        </section>
    );
}
