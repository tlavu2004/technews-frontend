import { getSessionUser } from '../api/session';
import { apiFetch } from '../api/client';
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PostForm from './PostForm.jsx';
import { API_ENDPOINTS } from '../../config';

const EditPost = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [unavailable, setUnavailable] = useState(false);
    const [initialData, setInitialData] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        setUnavailable(false);
        setInitialData(null);
        const fetchPost = async () => {
            try {
                const response = await apiFetch(`${API_ENDPOINTS.POSTS}/${id}`, { session: true, signal: controller.signal });
                const result = await response.json();
                if (controller.signal.aborted) return;
                const user = getSessionUser();
                const author = result.data?.authorId;
                const canEdit = user && (['ADMIN', 'MANAGER'].includes(user.role) || (author?._id ?? author) === user._id);
                if (result.success && canEdit) {
                    setInitialData(result.data);
                } else {
                    setUnavailable(true);
                }
            } catch (error) {
                if (!controller.signal.aborted) setUnavailable(true);
            }
        };

        fetchPost();
        return () => controller.abort();
    }, [id]);

    const handlePostSubmit = () => {
        navigate('/mypost');
    };

    if (unavailable) return <p>This post is unavailable for editing.</p>;

    if (!initialData || initialData._id !== id) {
        return <div>Loading...</div>;
    }

    return (
        <PostForm key={id} postId={id} initialData={initialData} onSubmit={handlePostSubmit} />
    );
};

export default EditPost;
