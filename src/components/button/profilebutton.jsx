import { getSessionUser } from '../api/session';
import AvatarImage from '../card/AvatarImage.jsx';
import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleDot } from '@fortawesome/free-solid-svg-icons';
import ProfileCard from '../card/profilecard.jsx';

const ProfileButton = () => {
    const [isProfileCardVisible, setProfileCardVisible] = useState(false);
    const [user, setUser] = useState(null);

    useEffect(() => {
        const userData = getSessionUser();
        setUser(userData);
    }, []);

    const handleClick = () => {
        setProfileCardVisible(!isProfileCardVisible);
    };

    return (
        <>
            <div className='flex flex-row px-[4px] rounded-xl bg-gray-200 text-gray-700 dark:bg-[#1c1f26] dark:text-white justify-center items-center gap-[10px]'>
                <button 
                    className='flex flex-row text-[#fc538d] rounded-[12px] h-[100%] min-w-[50px] justify-center items-center gap-[4px] hover:bg-gray-300 dark:hover:bg-[#2e333e]'
                    onClick={handleClick}
                >
                    <FontAwesomeIcon icon={faCircleDot} />
                    <span className='font-bold'>0</span>
                </button>
                <button 
                    className='flex flex-row justify-center items-center gap-[4px]' 
                    onClick={handleClick}
                >
                    <FontAwesomeIcon icon={faCircleDot} className='text-[#7147ed]' />
                    <span className='font-bold'>0</span>
                    {user && <div><AvatarImage src={user.profile.avatar} alt='User Avatar' className='w-[30px] h-[30px] rounded-full' /></div>}
                </button>
            </div>
            {isProfileCardVisible && (
                <div id='profile-card-container' className='absolute right-3 top-14 z-50'>
                    <ProfileCard />
                </div>
            )}
        </>
    );
};

export default ProfileButton;