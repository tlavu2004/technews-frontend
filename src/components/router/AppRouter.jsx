import { getSessionUser } from '../api/session';
import React from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import Home from '../pages/Home.jsx';
import Profile from '../pages/Profile.jsx';
import Settings from '../pages/Settings.jsx';
import Signup from '../pages/Signup.jsx';
import Login from '../pages/Login.jsx';
import Body from '../body/body.jsx';
import Post from '../pages/Post.jsx';
import User from '../pages/User.jsx';
import Header from '../header/header.jsx';
import NavigantionBar from '../navigation/navigation_bar.jsx';
import ListContentCard from '../body/listcontentcard.jsx';
import CreatePost from '../pages/CreatePost.jsx'; 
import EditProfile from '../pages/EditProfile.jsx';
import ForgotPassword from '../pages/ForgotPassword.jsx';
import Dashboard from '../pages/Dashboard.jsx';
import ReviewPosts from '../pages/ReviewPosts.jsx';
import ManageCategories from '../pages/ManageCategories.jsx';
import ManageAccounts from '../pages/ManageAccounts.jsx';
import MyPost from '../pages/MyPost.jsx';
import EditPost from '../pages/EditPost.jsx';
import AccountDetails from '../pages/AccountDetails.jsx';
import Statistics from '../pages/Statistics.jsx';
import TagPage from '../pages/TagPage';
import CategoryPage from '../pages/CategoryPage';
import Notifications from '../pages/Notifications.jsx';
import Welcome from '../pages/Welcome.jsx';


const AppRouter = () => {
    const ProtectedRoute = ({ children, roles }) => {
        const user = getSessionUser();
        if (!user) return <Navigate to="/login" replace />;
        if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
        return children;
    };

    return (
        <Router>
            <Routes>
                <Route path="/" element={<Body content={<ListContentCard />} />} />
                <Route path="/welcome" element={<Welcome />} />
                <Route path="/create" element={<ProtectedRoute><Body content={<CreatePost />} /></ProtectedRoute>} />
                <Route path="/customfeed" element={<Body content={<div>Custom Feed Content</div>} />} />
                <Route path="/mypost" element={<ProtectedRoute><Body content={<MyPost />} /></ProtectedRoute>} />
                <Route path="/publicpost" element={<Body content={<div>Public Post Content</div>} />} />
                <Route path="/explore" element={<Body content={<div>Explore Content</div>} />} />
                <Route path="/discussion" element={<Body content={<div>Discussion Content</div>} />} />
                <Route path="/categories" element={<Body content={<CategoryPage />}/>} />
                <Route path="/tags" element={<Body content={<TagPage />}/>} />
                <Route path="/bookmarks" element={<Body content={<ListContentCard isBookmarked={true} />} />} />
                <Route path="/history" element={<Body content={<div>History Content</div>} />} />
                <Route path="/docs" element={<Body content={<div>Docs Content</div>} />} />
                <Route path="/changelog" element={<Body content={<div>Changelog Content</div>} />} />
                <Route path="/feedback" element={<Body content={<div>Feedback Content</div>} />} />
                <Route path="/post/:id" element={<Body content={<Post />} />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/user" element={<Body content={<User />} />} />
                <Route path="/profile" element={<Body content={<Profile />} />} />
                <Route path="/edit-profile" element={<ProtectedRoute><Body content={<EditProfile />} /></ProtectedRoute>} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/admin/dashboard" element={<ProtectedRoute roles={['ADMIN', 'MANAGER']}><Body content={<Dashboard />} /></ProtectedRoute>} />
                <Route path="/admin/review-posts" element={<ProtectedRoute roles={['ADMIN', 'MANAGER']}><Body content={<ReviewPosts />} /></ProtectedRoute>} />
                <Route path="/admin/manage-categories" element={<ProtectedRoute roles={['ADMIN', 'MANAGER']}><Body content={<ManageCategories />} /></ProtectedRoute>} />
                <Route path="/admin/manage-accounts" element={<ProtectedRoute roles={['ADMIN']}><Body content={<ManageAccounts />} /></ProtectedRoute>} />
                <Route path="/admin/statistics" element={<ProtectedRoute roles={['ADMIN']}><Body content={<Statistics />} /></ProtectedRoute>} />
                <Route path="/admin/accounts/:userId" element={<ProtectedRoute roles={['ADMIN']}><Body content={<AccountDetails />} /></ProtectedRoute>} />
                <Route path="/edit/:id" element={<ProtectedRoute><Body content={<EditPost />} /></ProtectedRoute>} /> {/* Add route for editing posts */}
                <Route path="/user/:id" element={<User />} />
                <Route path="/notifications" element={<ProtectedRoute><Body content={<Notifications />} /></ProtectedRoute>}/>
            </Routes>
        </Router>
    );
};

export default AppRouter;
