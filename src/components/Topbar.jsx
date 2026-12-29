import React from 'react';
import { Menu, Moon, Sun } from 'lucide-react';
import EmoLearnLogo from './EmoLearnLogo';

export default function Topbar({
  title,
  subtitle,
  dateLabel,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
  userInitial,
  onOpenSettings,
}) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>
        <EmoLearnLogo size={32} variant="lavender" className="topbar-mark" />
        <div className="topbar-title">
          <strong>
            <span className="topbar-brand-mobile">EmoLearn · </span>
            {title}
          </strong>
          {subtitle && <span>{subtitle}</span>}
        </div>
      </div>

      <div className="topbar-right">
        <span className="topbar-date">{dateLabel}</span>
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          title="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>
        <button
          type="button"
          className="topbar-avatar"
          onClick={onOpenSettings}
          aria-label="Open settings"
          title="Settings"
        >
          {userInitial}
        </button>
      </div>
    </header>
  );
}
