import { Binary, Image as ImageIcon, Moon, Sun } from 'lucide-react';

export type ActiveTab = 'convert' | 'inspect';

interface HeaderBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export function HeaderBar({
  activeTab,
  onTabChange,
  darkMode,
  onToggleDarkMode,
}: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-surface/90 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white shadow-sm">
          <Binary className="h-4 w-4" />
        </div>
        <div className="flex items-baseline gap-2">
          <h1 className="text-base font-semibold tracking-tight text-ink">
            img2bin
          </h1>
          <span className="hidden rounded border border-line bg-subtle px-1.5 py-0.5 font-mono text-[11px] text-muted sm:inline-block">
            BGRA · 8B Header
          </span>
        </div>
      </div>

      <nav className="flex items-center gap-1 rounded-lg border border-line bg-subtle p-1">
        <button
          type="button"
          onClick={() => onTabChange('convert')}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
            activeTab === 'convert'
              ? 'bg-surface text-ink shadow-sm'
              : 'text-muted hover:text-ink'
          }`}
        >
          <ImageIcon className="h-3.5 w-3.5" />
          图片转 BIN
        </button>
        <button
          type="button"
          onClick={() => onTabChange('inspect')}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
            activeTab === 'inspect'
              ? 'bg-surface text-ink shadow-sm'
              : 'text-muted hover:text-ink'
          }`}
        >
          <Binary className="h-3.5 w-3.5" />
          BIN 预览校验
        </button>
      </nav>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? '切换到浅色模式' : '切换到深色模式'}
          title={darkMode ? '切换到浅色模式' : '切换到深色模式'}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-muted transition hover:bg-subtle hover:text-ink"
        >
          {darkMode ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>
      </div>
    </header>
  );
}
