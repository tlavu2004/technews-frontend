import { useEffect, useRef, useState } from 'react';
import { getSessionUser } from '../api/session';
import AvatarImage from '../card/AvatarImage';
import ProfileCard from '../card/profilecard';

export default function ProfileButton() {
    const [open, setOpen] = useState(false);
    const trigger = useRef<HTMLButtonElement>(null);
    const [user, setUser] = useState(getSessionUser);
    useEffect(() => {
        const refresh = () => setUser(getSessionUser());
        window.addEventListener('session-user-changed', refresh);
        window.addEventListener('storage', refresh);
        return () => {
            window.removeEventListener('session-user-changed', refresh);
            window.removeEventListener('storage', refresh);
        };
    }, []);

    return (
        <div onKeyDown={event => {
            if (open && event.key === 'Escape') {
                event.stopPropagation();
                setOpen(false);
                trigger.current?.focus();
            }
        }}>
            <button ref={trigger} type='button' aria-label='Profile menu' aria-expanded={open}
                aria-controls={open ? 'profile-card-container' : undefined}
                className='grid size-10 place-items-center rounded-xl bg-gray-100 dark:bg-gray-800'
                onClick={() => setOpen(!open)}>
                <AvatarImage src={user?.profile?.avatar} alt='' className='size-8 rounded-full object-cover' />
            </button>
            {open && <div id='profile-card-container' className='absolute right-3 top-full z-50'><ProfileCard /></div>}
        </div>
    );
}
