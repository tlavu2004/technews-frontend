import { Suspense } from 'react';
import RequestFeedback from './RequestFeedback';
import { getSessionUser } from '../api/session';
import ListContentCard from './listcontentcard';
import NavigationBar from '../navigation/navigation_bar';
import Header from '../header/header';
import { faFire, faTag, faUsers, faTachometerAlt, faClipboardCheck, faFolderOpen, faUserShield } from '@fortawesome/free-solid-svg-icons';
import { faBookmark } from '@fortawesome/free-regular-svg-icons';

export default function Body({ content = <ListContentCard /> }: { content?: React.ReactNode }) {
    const user = getSessionUser();
    const staff = user?.role === 'ADMIN' || user?.role === 'MANAGER';
    const items = [
        { tag: 'My Feed', icon: faFire, to: '/' },
        ...(!staff ? [{ tag: 'Tags', icon: faTag, to: '/tags' },
        { tag: 'Categories', icon: faFolderOpen, to: '/categories' }] : []),
        ...(user ? [
            { tag: 'My Posts', icon: faUsers, to: '/my-post' },
            { tag: 'Bookmarks', icon: faBookmark, to: '/bookmarks' },
        ] : []),
        ...(staff ? [
            { tag: 'Review Posts', icon: faClipboardCheck, to: '/admin/review-posts' },
            { tag: 'Manage Categories & Tags', icon: faFolderOpen, to: '/admin/manage-categories' },
        ] : []),
        ...(user?.role === 'ADMIN' ? [
            { tag: 'Statistics', icon: faTachometerAlt, to: '/admin/statistics' },
            { tag: 'Manage Accounts', icon: faUserShield, to: '/admin/manage-accounts' },
            { tag: 'Media Settings', icon: faFolderOpen, to: '/admin/media-settings' },
        ] : []),
    ];

    return (
        <>
            <a href='#main-content' className='sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[60] focus:bg-white focus:p-3 focus:text-black'>Skip to content</a>
            <Header navItems={items} />
            <div className='md:grid md:grid-cols-[12rem_minmax(0,1fr)] lg:grid-cols-[14rem_minmax(0,1fr)]'>
                <aside className='hidden border-r border-gray-300 dark:border-gray-700 md:block'>
                    <NavigationBar items={items} label='Main navigation' className='sticky top-16 max-h-[calc(100dvh-4rem)] overflow-auto p-3' />
                </aside>
                <main id='main-content' tabIndex={-1} className='min-w-0'>
                    <Suspense fallback={<div className="p-4"><RequestFeedback loading="Loading page…" /></div>}>
                        {content}
                    </Suspense>
                </main>
            </div>
        </>
    );
}
