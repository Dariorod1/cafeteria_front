import React from 'react';
import { IconMoon, IconSun } from './Icons';
import { useTheme } from '../context/ThemeContext';
import '../styles/ThemeToggle.css';

function ThemeToggle({ compact = false }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      className={`theme-toggle ${compact ? 'theme-toggle--compact' : ''}`}
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'}
      title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
    >
      {theme === 'dark' ? <IconSun size={compact ? 18 : 20} /> : <IconMoon size={compact ? 18 : 20} />}
      {!compact && <span>{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>}
    </button>
  );
}

export default ThemeToggle;
