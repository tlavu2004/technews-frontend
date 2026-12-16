import { ThemeContext, useThemePreference } from './theme';
import AppRouter from './components/router/AppRouter';
function App() {
  const preference = useThemePreference();
  return (
    <div className='mx-auto min-h-screen max-w-[1580px] bg-white text-[#333] dark:bg-[#0e1217] dark:text-white'>
      <ThemeContext.Provider value={preference}>
        <AppRouter />
      </ThemeContext.Provider>
    </div>
  ) 

}

export default App
