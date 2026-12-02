import { useEffect } from 'react';
import AppRouter from './components/router/AppRouter.jsx';
function App() {
  useEffect(() => {
    const darkMode = localStorage.getItem('darkMode');
    if (darkMode === 'enabled') {
        document.body.classList.add('dark');
    } else {
        document.body.classList.remove('dark');
    }
  }, []);
  return (
    <div className='mx-auto min-h-screen max-w-[1580px] bg-white text-[#333] dark:bg-[#0e1217] dark:text-white'>
      <AppRouter />
    </div>
  ) 

}

export default App
