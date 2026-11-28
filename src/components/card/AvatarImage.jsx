import defaultAvatar from '../../assets/avatar-default.svg';

export default function AvatarImage({ src, ...props }) {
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
