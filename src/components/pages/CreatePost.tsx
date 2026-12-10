import React from 'react';
import { useNavigate } from 'react-router-dom';
import PostForm from './PostForm';

const CreatePost = () => {
    const navigate = useNavigate();

    const handlePostSubmit = () => {
        navigate('/my-post');
    };

    return (
        <PostForm onSubmit={handlePostSubmit} />
    );
};

export default CreatePost;