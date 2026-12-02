import { fetchNotifications } from '../api/notifications';
import { getSessionUser } from '../api/session';
import React, { useState, useEffect } from 'react';
import Techlogo from '../../assets/logo.svg';
import { Link, useLocation } from 'react-router-dom';
import SquareButton from '../button/squarebutton.jsx';
import ProfileButton from '../button/profilebutton.jsx';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBell, faPlus, faBars, faTimes, faMoon } from '@fortawesome/free-solid-svg-icons';


const Header = ({ navItems }) => {
    const isLoggedIn = Boolean(getSessionUser());
    const { pathname } = useLocation();
    const [unreadCount, setUnreadCount] = useState(0);
    const [isOpen, setIsOpen] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('darkMode') === 'enabled');

    const toggleDarkMode = () => {
        const enabled = !isDarkMode;
        localStorage.setItem('darkMode', enabled ? 'enabled' : 'disabled');
        document.body.classList.toggle('dark', enabled);
        setIsDarkMode(enabled);
    };

    useEffect(() => {
        if (!isLoggedIn) return;
        let controller;
        const refresh = () => {
            controller?.abort();
            const request = new AbortController();
            controller = request;
            fetchNotifications(request.signal)
                .then(items => {
                    if (!request.signal.aborted) setUnreadCount(items.filter(item => !item.isRead).length);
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
    }, [isLoggedIn, pathname]);

    const toggleMenu = () => {
        setIsOpen(!isOpen);
    };

    return (
        <header className='flex flex-row items-center justify-between sticky top-0 z-50 px-[16px] py-[12px] border-b-[1px] bg-white text-[#333] dark:bg-[#0e1217] dark:text-[#fff] border-gray-700'>
            <a href='/'><img src={Techlogo} alt="Tech logo" className='h-[30px] w-auto' /></a>
            <div className='flex flex-row gap-2 sm:gap-[12px]'>
                <button
                    type='button'
                    aria-label='Dark mode'
                    aria-pressed={isDarkMode}
                    title='Dark mode'
                    onClick={toggleDarkMode}
                    className='flex items-center justify-center rounded-xl bg-gray-200 px-3 text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700'
                >
                    <FontAwesomeIcon icon={faMoon} />
                </button>
                <SquareButton content={
                    <Link to="/create">
                        <FontAwesomeIcon icon={faPlus} className='icon-border' />
                    </Link>
                } />
                <SquareButton content={
                    <Link to="/notifications" aria-label={`Notifications (${unreadCount} unread)`}>
                        <FontAwesomeIcon icon={faBell} className='icon-border' />
                        {unreadCount > 0 && <span aria-hidden='true' className='ml-1 text-xs'>{unreadCount}</span>}
                    </Link>
                } />
                {isLoggedIn ? (
                    <ProfileButton />
                ) : (
                    <div className='flex flex-row gap-2 sm:gap-[12px]'>
                        <Link to='/welcome' className='self-center underline'>About TechNews</Link>
                <button
                    type='button'
                    aria-label='Dark mode'
                    aria-pressed={isDarkMode}
                    title='Dark mode'
                    onClick={toggleDarkMode}
                    className='flex items-center justify-center rounded-xl bg-gray-200 px-3 text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700'
                >
                    <FontAwesomeIcon icon={faMoon} />
                </button>
                        <Link to="/login">
                            <button className='bg-blue-500 text-white px-4 py-2 rounded'>Sign In</button>
                        </Link>
                        <Link to="/signup">
                            <button className='bg-green-500 text-white px-4 py-2 rounded'>Sign Up</button>
                        </Link>
                    </div>
                )}
                <div className='md:hidden'>
                    <button onClick={toggleMenu} className="p-2 text-gray-600 dark:text-white">
                        <FontAwesomeIcon icon={isOpen ? faTimes : faBars} />
                    </button>
                </div>
                {isOpen && (
                    <div className="absolute top-full left-0 w-full bg-white dark:bg-gray-800 shadow-lg z-50 md:hidden">
                        <ul className="flex flex-col p-4">
                            {navItems.map((item) => (
                                <li key={item.tag} className="py-2 px-3">
                                    <Link to={item.to} className="text-gray-900 dark:text-gray-400 dark:hover:text-white">
                                        <FontAwesomeIcon icon={item.icon} className="mr-2" />
                                        {item.tag}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </header>
    );
};

export default Header;
