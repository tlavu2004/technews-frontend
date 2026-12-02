import type { NavigationItem } from './navigation_bar';
import React from 'react';
import NavTag from './nav_tag';
//array have 2 properties: Icon and Tag
const ListNavTag = ({ Name, Array }: { Name: string; Array: readonly NavigationItem[] }) => {
    return (
        <ul className='flex flex-col'>
            <li className='flex items-center px-[12px] text-[12px] font-bold h-[28px]'>{Name}</li>
            {Array.map((item) => (
                <NavTag key={item.tag} Icon={item.icon} Tag={item.tag} to={item.to} />
            ))}
        </ul>
    );
};

export default ListNavTag;
