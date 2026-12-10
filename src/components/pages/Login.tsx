import { saveSession } from '../api/session';
import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Logo from '../../assets/logo.svg';
import InputSign from '../button/inputsign';
import CustomButton from '../button/custombutton';
import { faEnvelope } from '@fortawesome/free-regular-svg-icons';
import { faLock } from '@fortawesome/free-solid-svg-icons';
import { signin } from '../api/auth';
import { showSuccessAlert, showDeniedAlert, showDangerAlert } from '../../utils/alert';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const reason = params.get('reason');

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      const result = await signin(email, password);
      if (result.success) {
        saveSession(result);
        showSuccessAlert('Login Successful', 'You have successfully logged in.');
        navigate('/');
      } else if (result.message === 'Critical error') {
        showDangerAlert('Critical Error', 'A critical error occurred. Please try again later.');
      } else {
        showDeniedAlert('Login Failed', result.message);
      }
    } catch {
      showDangerAlert('Login Failed', 'Unable to sign in. Please try again.');
    }
  };

  return (
    <div className='min-h-screen text-[#a8b3cf] dark:text-[#d1d5db]'>
        <div className='px-[40px] py-[32px] rounded-md'>
            <a href="./"><img src={Logo} alt="error logo" className='h-[30px]' /></a>
        </div>
        <div className='flex flex-col items-center w-full max-w-lg mx-auto px-5 py-8 sm:p-12 gap-8'>
            <p className='text-[40px] text-black dark:text-white font-bold'>Log in</p>
            {reason === 'expired' && <p role="status">Your session expired. Please sign in again.</p>}
            {reason === 'password' && <p role="status">Password updated. Please sign in again.</p>}
            <form onSubmit={handleLogin} className='flex flex-col w-full gap-[25px]'>
                <InputSign Icon={faEnvelope} Text='Email' Type='email' value={email} onChange={(e) => setEmail(e.target.value)} />
                <InputSign Icon={faLock} Text='Password' Type='password' value={password} onChange={(e) => setPassword(e.target.value)} />
                <CustomButton white={true} width='w-[36.1%]' content={<span className='text-[16px] font-bold'>Log in</span>} />
            </form>
            <div className='flex flex-col items-center justify-center pt-[12px] border-t-[1px] w-full border-gray-700'>
                <span className='text-[14px] text-center'>Forgot your password? <a href="./forgot-password" className='text-blue-500 dark:text-blue-300 underline'> Reset it</a></span>
                <span className='text-[14px] text-center'>Not a member yet? <a href="./sign-up" className='text-blue-500 dark:text-blue-300 underline'> Sign up</a></span>
        </div>
      </div>
      <footer className='flex flex-wrap justify-center text-[12px] justify-center gap-[10px]'>
        <a href="./" className='text-black dark:text-white'>@ 2024 DevsNoob</a>
        <a href="./" className='text-black dark:text-white'>Guidelines</a>
        <a href="./" className='text-black dark:text-white'>Tags</a>
        <a href="./" className='text-black dark:text-white'>Explore</a>
        <a href="./" className='text-black dark:text-white'>Source</a>
        <a href="./" className='text-black dark:text-white'>Techology</a>
        <a href="./" className='text-black dark:text-white'>Leaderboard</a>
      </footer>
    </div>
  );
};

export default Login;
