import type { Role } from '../../domain';
import { getSessionUser } from '../api/session';
import { lazy, Suspense } from 'react';
import RequestFeedback from '../body/RequestFeedback';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import Body from '../body/body';
import Home from '../pages/Home';
import ListContentCard from '../body/listcontentcard';

const Profile = lazy(() => import('../pages/Profile'));
const Settings = lazy(() => import('../pages/Settings'));
const Signup = lazy(() => import('../pages/Signup'));
const Login = lazy(() => import('../pages/Login'));
const Post = lazy(() => import('../pages/Post'));
const User = lazy(() => import('../pages/User'));
const CreatePost = lazy(() => import('../pages/CreatePost'));
const EditProfile = lazy(() => import('../pages/EditProfile'));
const ForgotPassword = lazy(() => import('../pages/ForgotPassword'));
const Dashboard = lazy(() => import('../pages/Dashboard'));
const ReviewPosts = lazy(() => import('../pages/ReviewPosts'));
const ManageCategories = lazy(() => import('../pages/ManageCategories'));
const ManageAccounts = lazy(() => import('../pages/ManageAccounts'));
const MediaSettings = lazy(() => import('../pages/MediaSettings'));
const MyPost = lazy(() => import('../pages/MyPost'));
const EditPost = lazy(() => import('../pages/EditPost'));
const AccountDetails = lazy(() => import('../pages/AccountDetails'));
const Statistics = lazy(() => import('../pages/Statistics'));
const TagPage = lazy(() => import('../pages/TagPage'));
const CategoryPage = lazy(() => import('../pages/CategoryPage'));
const Notifications = lazy(() => import('../pages/Notifications'));
const Welcome = lazy(() => import('../pages/Welcome'));

const AppRouter = () => {
    const ProtectedRoute = ({ children, roles }: { children: React.ReactNode; roles?: readonly Role[] }) => {
        const user = getSessionUser();
        if (!user) return <Navigate to="/login" replace />;
        if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
        return children;
    };

    return (
        <Router>
            <Suspense fallback={<div className="mx-auto max-w-4xl p-4"><RequestFeedback loading="Loading page…" /></div>}>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/welcome" element={<Welcome />} />
                    <Route path="/create" element={<ProtectedRoute><Body content={<CreatePost />} /></ProtectedRoute>} />
                    <Route path="/custom-feed" element={<Body content={<div>Custom Feed Content</div>} />} />
                    <Route path="/my-post" element={<ProtectedRoute><Body content={<MyPost />} /></ProtectedRoute>} />
                    <Route path="/public-post" element={<Body content={<div>Public Post Content</div>} />} />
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
                    <Route path="/sign-up" element={<Signup />} />
                    <Route path="/user" element={<Body content={<User />} />} />
                    <Route path="/profile" element={<Body content={<Profile />} />} />
                    <Route path="/edit-profile" element={<ProtectedRoute><Body content={<EditProfile />} /></ProtectedRoute>} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/admin/dashboard" element={<ProtectedRoute roles={['ADMIN', 'MANAGER']}><Body content={<Dashboard />} /></ProtectedRoute>} />
                    <Route path="/admin/review-posts" element={<ProtectedRoute roles={['ADMIN', 'MANAGER']}><Body content={<ReviewPosts />} /></ProtectedRoute>} />
                    <Route path="/admin/manage-categories" element={<ProtectedRoute roles={['ADMIN', 'MANAGER']}><Body content={<ManageCategories />} /></ProtectedRoute>} />
                    <Route path="/admin/manage-accounts" element={<ProtectedRoute roles={['ADMIN']}><Body content={<ManageAccounts />} /></ProtectedRoute>} />
                    <Route path="/admin/media-settings" element={<ProtectedRoute roles={['ADMIN']}><Body content={<MediaSettings />} /></ProtectedRoute>} />
                    <Route path="/admin/statistics" element={<ProtectedRoute roles={['ADMIN']}><Body content={<Statistics />} /></ProtectedRoute>} />
                    <Route path="/admin/accounts/:userId" element={<ProtectedRoute roles={['ADMIN']}><Body content={<AccountDetails />} /></ProtectedRoute>} />
                    <Route path="/edit/:id" element={<ProtectedRoute><Body content={<EditPost />} /></ProtectedRoute>} /> {/* Add route for editing posts */}
                    <Route path="/user/:id" element={<Body content={<User />} />} />
                    <Route path="/notifications" element={<ProtectedRoute><Body content={<Notifications />} /></ProtectedRoute>}/>
                </Routes>
            </Suspense>
        </Router>
    );
};

export default AppRouter;
