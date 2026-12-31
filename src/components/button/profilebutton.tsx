import usePopover from '../hook/usePopover';
import { useEffect, useState } from 'react';
import { getSessionUser } from '../api/session';
import AvatarImage from '../card/AvatarImage';
import ProfileCard from '../card/profilecard';

export default function ProfileButton() {
    const popover = usePopover();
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
        <div>
            <button ref={popover.trigger} type='button' aria-label='Profile menu' aria-expanded={popover.isOpen}
                aria-controls={popover.isOpen ? popover.panelId : undefined}
                className='grid size-10 place-items-center rounded-xl bg-gray-100 dark:bg-gray-800'
                onClick={popover.toggle}>
                <AvatarImage src={user?.profile?.avatar} alt='' className='size-8 rounded-full object-cover' />
            </button>
            {popover.isOpen && <div ref={popover.panel} id={popover.panelId} className='absolute right-3 top-full z-50'><ProfileCard onAction={() => popover.close()} /></div>}
        </div>
    );
}
