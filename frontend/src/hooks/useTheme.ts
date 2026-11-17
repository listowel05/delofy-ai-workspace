import { useState, useEffect } from 'react';

type Theme = 'light' | 'dark' | 'system';

export function useTheme() {
  // Default to system preference, but allow manual overrides
  const [theme, setTheme] = useState<Theme>(
    (localStorage.getItem('theme') as Theme) || 'system'
  );

  useEffect(() => {
    const root = window.document.documentElement;
    
    // Helper function to swap classes cleanly
    const applyTheme = (isDark: boolean) => {
      root.classList.remove('light', 'dark');
      root.classList.add(isDark ? 'dark' : 'light');
    };

    if (theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      
      // 1. Apply the current system theme immediately
      applyTheme(mediaQuery.matches);

      // 2. Listen for OS-level theme changes in real-time (e.g., sunset auto-switch)
      const handleChange = (e: MediaQueryListEvent) => applyTheme(e.matches);
      mediaQuery.addEventListener('change', handleChange);

      localStorage.setItem('theme', 'system');

      // 3. Clean up the listener when unmounting or switching off 'system'
      return () => mediaQuery.removeEventListener('change', handleChange);
    } else {
      // User has manually clicked to force 'light' or 'dark'
      applyTheme(theme === 'dark');
      localStorage.setItem('theme', theme);
    }
  }, [theme]);

  return { theme, setTheme };
}