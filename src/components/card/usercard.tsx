import AvatarImage from './AvatarImage';
import { getSessionUser } from '../api/session';
import { errorMessage } from '../api/response';
import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchUpdatedUser, toggleFollow } from '../api/user';

const UserCard = ({ Image, Name, Username, userId }: { Image?: string; Name?: string; Username?: string; userId?: string }) => {
    const user = getSessionUser();
    const navigate = useNavigate();
    const [isFollowing, setIsFollowing] = useState(() => Boolean(userId && user?.following.includes(userId)));
    const [saving, setSaving] = useState(false);
    const [followError, setFollowError] = useState('');
    const followLock = useRef(false);

    const handleNavigate = () => {
        if (userId) navigate(`/user/${userId}`);
    };

    const handleFollow = async () => {
        if (!userId || followLock.current) return;
        if (!user) { navigate('/login'); return; }

        followLock.current = true;
        setSaving(true);
        setFollowError('');
        try {
            const result = await toggleFollow(userId);
            if (!result.success) {
                setFollowError(result.message);
                return;
            }

            const refreshed = await fetchUpdatedUser(user._id);
            if (refreshed.success && refreshed.user) {
                setIsFollowing(refreshed.user.following.includes(userId));
            } else {
                setIsFollowing(previous => !previous);
            }
        } catch (error) {
            setFollowError(errorMessage(error, 'Could not update follow status.'));
        } finally {
            followLock.current = false;
            setSaving(false);
        }
    };

    return (
        <div
            className='flex flex-row px-3 py-2 justify-between items-center gap-3 text-[16px] text-gray-500 dark:text-white rounded-lg border border-gray-300 dark:border-gray-700 w-full md:w-auto'
        >
            <button type='button' className='flex flex-row justify-center items-center gap-[10px]'
                onClick={handleNavigate}>
                <span className='w-[50px] h-[50px] md:w-[40px] md:h-[40px] rounded-full flex justify-center items-center'>
                    <AvatarImage className='rounded-full w-full h-full object-cover' src={Image} alt='User Avatar' />
                </span>
                <div className='flex flex-col items-center md:items-start'>
                    <span className='text-black dark:text-white font-bold'>{Name}</span>
                    <span className='text-[12px] text-left'>@{Username}</span>
                </div>
            </button>
            <div>
                <button type="button"
                    className={`mt-2 md:mt-0 h-[32px] transition ease-in-out px-[12px] flex items-center border-[1px] font-bold border-black dark:border-white text-black dark:text-white hover:bg-slate-200 dark:hover:bg-slate-900 rounded-[8px] ${isFollowing ? 'bg-blue-700 text-blue-200' : ''}`}
                    onClick={handleFollow}
                    disabled={saving || !userId || user?._id === userId}
                >
                    {user && user._id === userId ? 'Your Profile' : saving ? 'Updating…' : isFollowing ? 'Following' : 'Follow'}
                </button>
                {followError && <p role='alert' className='text-sm'>{followError}</p>}
            </div>
        </div>
    );
};

export default UserCard;
