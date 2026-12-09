import { decodeUser } from '../../domain';
import { dataPayload, errorMessage, readApi, readMessage } from '../api/response';
import { avatarMaxBytes, avatarTypes, uploadAvatar, type AvatarConfirmation } from '../api/media';
import AvatarLibrary from '../body/AvatarLibrary';
import Modal from '../body/Modal';
import AvatarImage from '../card/AvatarImage';
import { getSessionUser, requireSignIn, updateSessionUser } from '../api/session';
import { apiFetch } from '../api/client';
import { API_BASE_URL } from '../../config';
import React, { useState, useEffect, useRef } from 'react';

const EditProfile = () => {
  const [user, setUser] = useState({
    name: '',
    username: '',
    email: '',
    bio: '',
    avatar: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarError, setAvatarError] = useState('');
  const uploadConfirmation = useRef<AvatarConfirmation | null>(null);
  const saveLock = useRef(false);
  const [uploading, setUploading] = useState(false);
  const [libraryRevision, setLibraryRevision] = useState(0);
  const avatarInput = useRef<HTMLInputElement>(null);
  const [isChangePasswordModalVisible, setChangePasswordModalVisible] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [currentUser] = useState(getSessionUser);

  useEffect(() => {
    const fetchUserData = async () => {
      if (!currentUser) { setLoading(false); return; }
      try {
        const response = await apiFetch(`${API_BASE_URL}/users/${currentUser._id}`);
        const result = await readApi(response, dataPayload(decodeUser));
        if (result.success) {
          const userData = result.data;
          setUser({
            name: userData.profile.name,
            username: userData.username,
            email: userData.email,
            bio: userData.profile.bio,
            avatar: userData.profile.avatar
          });
        } else {
          console.error('Error fetching user data:', result.message);
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchUserData();
  }, [currentUser]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setSaveFeedback(null);
    const { name, value } = e.target;
    setUser(prevState => ({
      ...prevState,
      [name]: value
    }));
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    setSaveFeedback(null);
    uploadConfirmation.current = null;
    const selectionError = file.size > avatarMaxBytes
      ? `This image is ${(file.size / (1024 * 1024)).toFixed(2)} MiB. Choose an image up to 5 MiB.`
      : file.size === 0 ? 'This image file is empty.' :
        !avatarTypes.includes(file.type) ? 'Choose a JPEG, PNG or WebP image.' : '';
    setAvatarError(selectionError);
    if (selectionError) {
      setAvatarFile(null);
      return;
    }
    setAvatarFile(file);
  };

  const [preview, setPreview] = useState('');
  useEffect(() => {
    if (!avatarFile) return;
    const url = URL.createObjectURL(avatarFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saveLock.current || !currentUser) return;
    saveLock.current = true;
    setSaving(true);
    setSaveFeedback(null);

    try {
      let avatarUpload;
      if (avatarFile) {
        if (!uploadConfirmation.current || uploadConfirmation.current.expiresAt <= Date.now()) {
          setUploading(true);
          uploadConfirmation.current = await uploadAvatar(avatarFile);
          setUploading(false);
        }
        const { publicId, version } = uploadConfirmation.current;
        avatarUpload = { publicId, version };
      }
      const response = await apiFetch(API_BASE_URL + '/users/' + currentUser._id, {
        method: 'PUT',
        session: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: user.username, email: user.email,
          profile: { name: user.name, bio: user.bio }, avatarUpload,
        }),
      });
      const result = await readApi(response, dataPayload(decodeUser));
      if (result.success) {
        setUser(previous => ({ ...previous, avatar: result.data.profile.avatar }));
        setAvatarFile(null);
        uploadConfirmation.current = null;
        setLibraryRevision(value => value + 1);
        setSaveFeedback({ kind: 'success', message: avatarUpload ? 'Profile and new picture saved.' : 'Profile changes saved.' });
        updateSessionUser(result.data);
      } else {
        if ([400, 409].includes(response.status)) uploadConfirmation.current = null;
        setSaveFeedback({ kind: 'error', message: result.message || 'Could not save your profile. Try again.' });
      }
    } catch (error) {
      setSaveFeedback({ kind: 'error', message: errorMessage(error, 'Could not save your profile. Try again.') });
    } finally {
      saveLock.current = false;
      setUploading(false);
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (passwordBusy || !currentUser) return;
    setPasswordError('');
    if (newPassword !== confirmNewPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    if ([...newPassword].length < 8 || new TextEncoder().encode(newPassword).length > 72) {
      setPasswordError('Use at least 8 characters and at most 72 UTF-8 bytes.');
      return;
    }

    setPasswordBusy(true);
    try {
      const response = await apiFetch(`${API_BASE_URL}/users/change-password`, {
        method: 'POST',
        session: true,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          currentPassword,
          newPassword
        })
      });
      const result = await readMessage(response);
      if (result.success) {
        requireSignIn('password');
      } else {
        setPasswordError(result.message);
      }
    } catch {
      setPasswordError('Unable to change your password. Please try again.');
    } finally {
      setPasswordBusy(false);
    }
  };

  return (
    <>
      {loading ? (
        <p className='flex justify-center w-[100%] text-[26px]'>Loading...</p>
      ) : (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 p-4">
          <h1 className="text-2xl font-bold mt-4">Edit Profile</h1>
          <form id="editProfileForm" onSubmit={handleSubmit} aria-busy={saving}>
            <fieldset disabled={saving}>
            <div className="mb-5 space-y-3">
              <p className="text-sm font-medium">Profile picture</p>
              <div className="flex flex-wrap items-center gap-4">
                <AvatarImage src={(avatarFile && preview) || user.avatar} alt="Profile picture preview" className="size-24 rounded-full object-cover" />
                <div className="min-w-0 space-y-2">
                  <input ref={avatarInput} type="file" name="avatar" accept="image/jpeg,image/png,image/webp"
                    aria-label="Choose a profile picture" className="hidden" onChange={handleAvatarChange} />
                  <button type="button" className="rounded-md border border-current px-3 py-2 text-sm font-semibold hover:bg-gray-100 dark:hover:bg-gray-800"
                    aria-describedby={avatarError ? 'avatar-selection-error' : 'avatar-selection-hint'}
                    onClick={() => avatarInput.current?.click()}>Change profile picture</button>
                  {avatarError && <p id="avatar-selection-error" role="alert"
                    className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
                    {avatarError}
                  </p>}
                  <p id="avatar-selection-hint" className="break-words text-sm text-gray-600 dark:text-gray-300" role="status">
                    {avatarFile ? `${avatarFile.name} selected. Select Save Changes to apply.` : 'JPEG, PNG or WebP, up to 5 MiB.'}
                  </p>
                </div>
              </div>
            </div>
            <div className="mb-4">
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
              <input type="text" name="name" id="name" value={user.name} onChange={handleInputChange} className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" />
            </div>
            <div className="mb-4">
              <label htmlFor="username" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Username</label>
              <input type="text" name="username" id="username" value={user.username} onChange={handleInputChange} className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" />
            </div>
            <div className="mb-4">
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
              <input type="email" name="email" id="email" value={user.email} onChange={handleInputChange} className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" />
            </div>
            <div className="mb-4">
              <label htmlFor="bio" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Bio</label>
              <textarea name="bio" id="bio" value={user.bio} onChange={handleInputChange} className="mt-1 block w-full h-[100px] border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"></textarea>
            </div>
            <div className="flex flex-row gap-[10px]">
              <button type="submit" className="px-4 py-2 bg-blue-500 dark:bg-blue-700 text-white rounded-md hover:bg-blue-600 dark:hover:bg-blue-800 transition ease-in-out duration-150">{uploading ? 'Uploading image…' : saving ? 'Saving profile…' : 'Save Changes'}</button>
              <button type="button" className="px-4 py-2 bg-red-500 dark:bg-red-700 text-white rounded-md hover:bg-red-600 dark:hover:bg-red-800 transition ease-in-out duration-150" onClick={() => setChangePasswordModalVisible(true)}>Change Password</button>
            </div>
            </fieldset>
          </form>
          {saving && <p role="status" className="rounded-md border border-blue-300 bg-blue-50 px-3 py-2 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-200">
            {uploading ? 'Uploading your profile picture…' : 'Saving your profile changes…'}
          </p>}
          {saveFeedback && <p role={saveFeedback.kind === 'error' ? 'alert' : 'status'}
            className={`flex items-start gap-2 rounded-md border px-3 py-2 text-sm ${saveFeedback.kind === 'error'
              ? 'border-red-300 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-200'
              : 'border-green-300 bg-green-50 text-green-900 dark:border-green-900 dark:bg-green-950 dark:text-green-200'}`}>
            <span aria-hidden="true">{saveFeedback.kind === 'error' ? '!' : '✓'}</span>
            {saveFeedback.message}
          </p>}
          {currentUser && <AvatarLibrary key={libraryRevision} disabled={saving} usesDefaultAvatar={!user.avatar} onProfileChange={avatar => {
            setUser(previous => ({ ...previous, avatar }));
            setAvatarFile(null);
            setAvatarError('');
            setSaveFeedback(null);
            uploadConfirmation.current = null;
          }} />}
        </div>
      )}

      {isChangePasswordModalVisible && (
        <Modal titleId="change-password-title" onDismiss={() => { if (!passwordBusy) setChangePasswordModalVisible(false); }}>
            <h3 id="change-password-title" className="mb-4 text-xl font-semibold">Change Password</h3>
            <form onSubmit={handleChangePassword}>
              {passwordError && <p role="alert">{passwordError}</p>}
              <div className="mb-4">
                <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Current Password</label>
                <input type="password" name="currentPassword" id="currentPassword" autoFocus value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" />
              </div>
              <div className="mb-4">
                <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300">New Password</label>
                <input type="password" name="newPassword" id="newPassword" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" />
              </div>
              <div className="mb-4">
                <label htmlFor="confirmNewPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Confirm New Password</label>
                <input type="password" name="confirmNewPassword" id="confirmNewPassword" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" />
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" disabled={passwordBusy} onClick={() => setChangePasswordModalVisible(false)} className="px-4 py-2 text-gray-600 bg-gray-100 rounded-lg">Cancel</button>
                <button type="submit" disabled={passwordBusy} className="px-4 py-2 bg-blue-700 text-white rounded-lg">{passwordBusy ? 'Changing password…' : 'Change Password'}</button>
              </div>
            </form>
        </Modal>
      )}
    </>
  );
};

export default EditProfile;
