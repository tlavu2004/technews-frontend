import { useEffect, useRef } from 'react';

export default function Modal({ titleId, onDismiss, children }: { titleId: string; onDismiss: () => void; children: React.ReactNode }) {
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        const trigger = document.activeElement;
        dialog.showModal();
        return () => {
            dialog.close();
            if (trigger instanceof HTMLElement) trigger.focus();
        };
    }, []);

    return (
        <dialog ref={ref} aria-labelledby={titleId}
            className='m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-md overflow-auto rounded-lg bg-white p-5 text-gray-900 shadow-xl backdrop:bg-black/60 dark:bg-gray-800 dark:text-gray-100'
            onCancel={event => { event.preventDefault(); onDismiss(); }}>
            {children}
        </dialog>
    );
}
