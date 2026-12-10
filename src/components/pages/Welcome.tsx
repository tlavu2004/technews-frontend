import { Link } from 'react-router-dom';
import logo from '../../assets/logo.svg';
import { getSessionUser } from '../api/session';

export default function Welcome() {
    const user = getSessionUser();

    return (
        <main className='flex min-h-screen flex-col bg-slate-50 text-slate-950 dark:bg-[#0e1217] dark:text-white'>
            <nav aria-label='Welcome' className='mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6'>
                <Link to='/' aria-label='TechNews feed'><img src={logo} alt='TechNews' className='h-8 w-auto' /></Link>
                {!user && <Link to='/login' className='font-medium underline'>Log in</Link>}
            </nav>
            <section className='mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 pb-24 pt-12'>
                <h1 className='max-w-3xl text-5xl font-bold tracking-tight sm:text-7xl'>Discover and discuss tech news</h1>
                <p className='mt-5 max-w-xl text-lg text-slate-600 dark:text-slate-300'>
                    Browse published articles, join the discussion, or submit a post for review.
                </p>
                <div className='mt-8 flex flex-wrap gap-3'>
                    <Link to='/' className='rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800'>Browse the feed</Link>
                    <Link to={user ? '/create' : '/sign-up'} className='rounded-lg border border-slate-400 px-5 py-3 font-semibold hover:bg-slate-200 dark:hover:bg-slate-800'>
                        {user ? 'Create a post' : 'Create an account'}
                    </Link>
                </div>
            </section>
        </main>
    );
}
