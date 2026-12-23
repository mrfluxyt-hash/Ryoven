import React, { createContext, useContext, useEffect, useState, useLayoutEffect } from 'react';

export type Theme = 'dark-orange' | 'light-orange';

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({ 
  theme: 'dark-orange', 
  isDark: true,
  setTheme: () => {}, 
  toggleTheme: () => {} 
});

export const useTheme = () => useContext(ThemeContext);

const applyThemeToDOM = (themeName: Theme) => {
  const isDark = themeName === 'dark-orange';
  const root = document.documentElement;
  const body = document.body;
  
  root.setAttribute('data-theme', themeName);
  
  if (isDark) {
    root.classList.add('dark');
    root.classList.remove('light');
    root.style.colorScheme = 'dark';
    if (body) {
      body.classList.add('dark');
      body.classList.remove('light');
    }
  } else {
    root.classList.remove('dark');
    root.classList.add('light');
    root.style.colorScheme = 'light';
    if (body) {
      body.classList.remove('dark');
      body.classList.add('light');
    }
  }
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      const savedTheme = localStorage.getItem('piecely_theme') as Theme;
      if (savedTheme === 'light-orange' || savedTheme === 'dark-orange') {
        applyThemeToDOM(savedTheme);
        return savedTheme;
      }
      const oldTheme = localStorage.getItem('theme');
      if (oldTheme === 'light') {
        applyThemeToDOM('light-orange');
        return 'light-orange';
      }
    } catch (e) {
      console.warn('Storage error:', e);
    }
    applyThemeToDOM('dark-orange');
    return 'dark-orange';
  });

  const isDark = theme === 'dark-orange';

  useLayoutEffect(() => {
    applyThemeToDOM(theme);
    try {
      localStorage.setItem('piecely_theme', theme);
      localStorage.setItem('theme', isDark ? 'dark' : 'light');
    } catch (e) {
      console.warn('Storage write error:', e);
    }
  }, [theme, isDark]);

  const setTheme = (newTheme: Theme) => {
    applyThemeToDOM(newTheme);
    setThemeState(newTheme);
  };

  const toggleTheme = () => {
    const nextTheme: Theme = theme === 'dark-orange' ? 'light-orange' : 'dark-orange';
    applyThemeToDOM(nextTheme);
    setThemeState(nextTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, isDark, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
