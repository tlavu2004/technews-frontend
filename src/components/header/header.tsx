import { ThemeContext, themes } from '../../theme';
import type { NavigationItem } from '../navigation/navigation_bar';
import Notifications from '../pages/Notifications';
import { fetchUnreadCount, streamNotificationChanges } from '../api/notifications';
import { getSessionUser } from '../api/session';
import React, { useState, useEffect, useRef } from 'react';
import Techlogo from '../../assets/logo.svg';
import { Link, useLocation } from 'react-router-dom';
import NavigationBar from '../navigation/navigation_bar';
import ProfileButton from '../button/profilebutton';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBell, faPlus, faBars, faTimes, faMoon, faSun, faDesktop } from '@fortawesome/free-solid-svg-icons';


const Header = ({ navItems }: { navItems: readonly NavigationItem[] }) => {
    const recipientId = getSessionUser()?._id;
    const isLoggedIn = Boolean(recipientId);
    const { pathname } = useLocation();
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [badge, setBadge] = useState<{ recipientId: string; count: number }>();
    const unreadCount = badge && badge.recipientId === recipientId ? badge.count : 0;
    const [isOpen, setIsOpen] = useState(false);
    const { theme, choose } = React.useContext(ThemeContext);

    useEffect(() => {
        if (!recipientId) return;
        let controller: AbortController | undefined;
        const refresh = () => {
            controller?.abort();
            const request = new AbortController();
            controller = request;
            fetchUnreadCount(request.signal)
                .then(count => {
                    if (!request.signal.aborted) setBadge({ recipientId, count });
                })
                .catch(() => {});
        };
        refresh();
        window.addEventListener('focus', refresh);
        window.addEventListener('notifications-changed', refresh);
        return () => {
            controller?.abort();
            window.removeEventListener('focus', refresh);
            window.removeEventListener('notifications-changed', refresh);
        };
    }, [recipientId, pathname]);

    useEffect(() => {
        if (!recipientId) return;
        const connection = new AbortController();
        let retry: number | undefined;
        const connect = async () => {
            const reconnect = await streamNotificationChanges(connection.signal, () => {
                window.dispatchEvent(new Event('notifications-changed'));
            }).catch(() => true);
            if (reconnect && !connection.signal.aborted) {
                retry = window.setTimeout(connect, 5_000);
            }
        };
        void connect();
        return () => {
            connection.abort();
            window.clearTimeout(retry);
        };
    }, [recipientId]);

    const menuButton = useRef<HTMLButtonElement>(null);
    const mobileMenu = useRef<HTMLDivElement>(null);
    const closeMenu = () => {
        setIsOpen(false);
        menuButton.current?.focus();
    };

    useEffect(() => {
        if (isOpen) mobileMenu.current?.querySelector('a')?.focus();
    }, [isOpen]);

    return (
        <header className='sticky top-0 z-50 flex items-center justify-between gap-2 border-b border-gray-300 bg-white px-3 py-2 dark:border-gray-700 dark:bg-[#0e1217]'>
            <Link to='/' aria-label='TechNews feed'><img src={Techlogo} alt='' className='h-7 w-auto' /></Link>
            <div className='flex items-center gap-2'>
                <label className="relative grid size-10 place-items-center rounded-xl bg-gray-100 hover:bg-gray-200 focus-within:ring-2 focus-within:ring-blue-500 dark:bg-gray-800 dark:hover:bg-gray-700"
                    title={`Theme: ${themes[theme]}`}>
                    <FontAwesomeIcon icon={{ system: faDesktop, light: faSun, dark: faMoon }[theme]} />
                    <select aria-label="Theme" value={theme} onChange={event => choose(event.target.value)}
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
                        {Object.entries(themes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                </label>
                {isLoggedIn ? (
                    <>
                        <Link to='/create' aria-label='Create post' className='grid size-10 place-items-center rounded-xl bg-gray-100 dark:bg-gray-800'>
                            <FontAwesomeIcon icon={faPlus} />
                        </Link>
                        <div className="relative" onBlur={event => {
                            if (!event.currentTarget.contains(event.relatedTarget)) setNotificationsOpen(false);
                        }} onKeyDown={event => {
                            if (event.key === 'Escape') {
                                event.currentTarget.querySelector('button')?.focus();
                                setNotificationsOpen(false);
                            }
                        }}>
                        <button type="button" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(open => !open)} aria-label={`Notifications (${unreadCount} unread)`} className='flex size-10 items-center justify-center gap-1 rounded-xl bg-gray-100 dark:bg-gray-800'>
                            <FontAwesomeIcon icon={faBell} />
                            {unreadCount > 0 && <span aria-hidden='true' className='text-xs'>{unreadCount}</span>}
                        </button>
                        {notificationsOpen && <div onClick={event => {
                            if (event.target instanceof Element && event.target.closest('a')) setNotificationsOpen(false);
                        }} className="fixed inset-x-3 top-16 z-50 max-h-[70vh] overflow-auto rounded-xl border bg-white shadow-lg dark:border-gray-700 dark:bg-gray-900 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:w-96">
                            <Notifications preview />
                        </div>}
                        </div>
                        <ProfileButton />
                    </>
                ) : (
                    <div className='hidden items-center gap-3 md:flex'>
                        <Link to='/welcome' className='underline'>About TechNews</Link>
                        <Link to='/login' className='rounded bg-blue-700 px-3 py-2 text-white'>Sign In</Link>
                        <Link to='/sign-up' className='rounded bg-green-700 px-3 py-2 text-white'>Sign Up</Link>
                    </div>
                )}
                <div className='md:hidden' ref={mobileMenu} onKeyDown={event => {
                    if (event.key === 'Escape' && isOpen) {
                        event.stopPropagation();
                        closeMenu();
                    }
                }}>
                    <button type='button' ref={menuButton} aria-label='Navigation menu' aria-expanded={isOpen}
                        aria-controls={isOpen ? 'mobile-navigation' : undefined}
                        className='grid size-10 place-items-center rounded-xl bg-gray-100 dark:bg-gray-800'
                        onClick={() => isOpen ? closeMenu() : setIsOpen(true)}>
                        <FontAwesomeIcon icon={isOpen ? faTimes : faBars} />
                    </button>
                    {isOpen && (
                        <NavigationBar id='mobile-navigation' label='Mobile navigation' onNavigate={closeMenu}
                            className='absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-auto border-b bg-white p-3 shadow dark:border-gray-700 dark:bg-gray-900'
                            items={isLoggedIn ? navItems : [...navItems, {tag:'About TechNews',to:'/welcome'}, {tag:'Sign In',to:'/login'}, {tag:'Sign Up',to:'/sign-up'}]} />
                    )}
                </div>
            </div>
        </header>
    );
};

export default Header;
