import React from 'react';
import UserDetailCard from '../card/user_detailcard';
import ListContentCard from '../body/listcontentcard';
// #a8b3cf
const User = () => {
    return (
        <main className='flex flex-col px-[40px] py-[20px] gap-[40px] w-full'>
            <UserDetailCard />
            <div className='flex flex-col gap-[20px]'>
                <span className=' text-[18px] dark:text-white text-black font-bold'>All post</span>
                <ListContentCard width = 'w-[100%]'/>
            </div>
        </main>
            
    );
};

export default User;