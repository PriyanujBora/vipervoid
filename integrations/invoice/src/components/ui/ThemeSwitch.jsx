import { Monitor, Moon, Sun } from 'lucide-react';
import useTheme from '../../hooks/useTheme';
import Tooltip from './Tooltip';

const OPTIONS = [
  { value: 'system', label: 'System', hint: 'Follow your device setting', icon: Monitor },
  { value: 'light', label: 'Light', hint: 'Always use the light theme', icon: Sun },
  { value: 'dark', label: 'Dark', hint: 'Always use the dark theme', icon: Moon },
];

// The three-way appearance control. `compact` is the icon pill used in top bars; the full version
// is the labelled segmented control in Settings.
export default function ThemeSwitch({ compact = false, className = '' }) {
  const { mode, setMode } = useTheme();

  return (
    <div
      className={`theme-switch ${compact ? 'theme-switch--compact' : 'theme-switch--full'}${className ? ` ${className}` : ''}`}
      role="group"
      aria-label="Appearance"
    >
      {OPTIONS.map(({ value, label, hint, icon: Icon }) => {
        const button = (
          <button
            key={value}
            type="button"
            className={`theme-switch__option${mode === value ? ' is-active' : ''}`}
            aria-label={`${label} theme`}
            aria-pressed={mode === value}
            title={compact ? undefined : hint}
            onClick={() => setMode(value)}
          >
            <Icon size={compact ? 16 : 18} aria-hidden="true" />
            {!compact && <span>{label}</span>}
          </button>
        );

        if (!compact) return button;

        return (
          <Tooltip key={value} side="bottom" content={`${label} — ${hint}`}>
            {button}
          </Tooltip>
        );
      })}
    </div>
  );
}
