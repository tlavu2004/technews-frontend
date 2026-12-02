import React from "react";
import UpVoteButton from "../button/upvote_button";
import DownVoteButton from "../button/downvote_button";
import CommentButton from "../button/comment_button";
import BookmarkButton from "../button/bookmark_button";
import ShareButton from "../button/share_button";
const ControlCardComment = ({vote}: { vote?: number }) => {
    return (

        <div className='flex rounded-[16px] flex-row gap-[12px] items-center text-[16px] text-gray-500 dark:text-[#A8B3CF]'>
            <div className='flex flex-row items-center rounded-[16px] h-[100%]'>
                <UpVoteButton upvote={vote} size = 'size-8'/>
                <DownVoteButton size = 'size-8'/>
            </div>
            <CommentButton size='size-8'/>
            <BookmarkButton size='size-8'/>
            <ShareButton size='size-8'/>
        </div>

    );
}

export default ControlCardComment;