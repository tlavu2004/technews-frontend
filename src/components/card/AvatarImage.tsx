import type { ComponentPropsWithoutRef } from 'react';
import defaultAvatar from '../../assets/avatar-default.svg';

export default function AvatarImage({ src, ...props }: ComponentPropsWithoutRef<'img'>) {
    return (
        <img
            {...props}
            src={src || defaultAvatar}
            onError={({ currentTarget }) => {
                if (currentTarget.getAttribute('src') !== defaultAvatar) {
                    currentTarget.src = defaultAvatar;
                }
            }}
        />
    );
}
