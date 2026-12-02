import { getSessionUser } from '../api/session';
import { apiFetch } from '../api/client';
import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowDown } from '@fortawesome/free-solid-svg-icons';
import { API_ENDPOINTS } from '../../config';
import { fetchUpdatedUser } from '../api/user';

const DownVoteButton = ({ size, gap, px, py, postId }: { size?: string; gap?: string; px?: string; py?: string; postId?: string }) => {
  const [isDownvoted, setIsDownvoted] = useState(false);
  const [, setDownvoteCount] = useState(0); // Initialize downvote count
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const user = getSessionUser();
    if (user && postId && user.downvotedPosts.includes(postId)) {
      setIsDownvoted(true);
    }
  }, [postId]);

  const handleDownvote = async () => {
    if (!postId) return;
    const userId = getSessionUser()?._id;
    if (!userId) {
      window.location.assign('/login');
      return;
    } // Assuming user ID is stored in local storage
    try {
      const response = await apiFetch(API_ENDPOINTS.DOWNVOTE.replace(':id', postId), {
        method: 'PATCH',
        session: true,
        headers: {
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        setIsDownvoted(!isDownvoted);
        setDownvoteCount(prevCount => {
          const newCount = isDownvoted ? prevCount - 1 : prevCount + 1;
          setAnimate(true);
          setTimeout(() => setAnimate(false), 300); // Duration of the animation
          return newCount;
        });
        // Fetch and update user data in local storage
        const result = await fetchUpdatedUser(userId);
        if (!result.success) {
          console.error('Error fetching updated user data:', result.message);
        }
      } else {
        console.error('Error downvoting the post:', response.statusText);
      }
    } catch (error) {
      console.error('Error downvoting the post:', error);
    }
  };

  return (
    <button type="button" aria-label="Downvote"
      className={`flex flex-row items-center justify-center ${size} gap-${gap} px-${px} py-${py} rounded-[12px] transition ease-in-out ${
        isDownvoted ? 'bg-red-700 text-red-200' : 'hover:bg-red-700 hover:opacity-90 hover:text-red-200'
      }`}
      onClick={handleDownvote}
    >
      <FontAwesomeIcon icon={faArrowDown} />
      <p className={`text-[15px] font-bold transition-transform duration-300 ${animate ? 'transform scale-125' : ''}`}>
      </p>
    </button>
  );
};

export default DownVoteButton;