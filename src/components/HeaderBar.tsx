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
    <header className="sticky top-0 z-20 border-b border-line bg-surface">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2 px-4 pt-3">
        <div className="flex items-center gap-2 pb-3">
          <div className="flex h-7 w-7 items-center justify-center rounded-gh border border-line bg-canvas text-ink">
            <Binary className="h-4 w-4" />
          </div>
          <h1 className="text-[16px] font-semibold leading-[1.4] tracking-tight text-accent">
            img2bin
          </h1>
          <span className="gh-label-info hidden px-[10px] py-[2px] font-mono text-[12px] font-medium leading-[1.4] tracking-[0.02em] sm:inline-flex">
            BGRA · 8B Header
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? '切换到浅色模式' : '切换到深色模式'}
          title={darkMode ? '切换到浅色模式' : '切换到深色模式'}
          className="gh-btn-secondary mb-3 flex h-8 items-center gap-1.5 px-2.5 text-[12px] font-medium text-muted hover:text-ink"
        >
          {darkMode ? (
            <>
              <Sun className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">浅色</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">深色</span>
            </>
          )}
        </button>
      </div>

      <div className="mx-auto max-w-[1280px] px-4">
        <nav className="flex items-center gap-1" aria-label="视图切换">
          <button
            type="button"
            onClick={() => onTabChange('convert')}
            className={`relative flex h-9 items-center gap-1.5 rounded-t-gh px-3 text-[14px] transition-colors duration-[80ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent ${
              activeTab === 'convert'
                ? 'font-semibold text-ink'
                : 'font-normal text-muted hover:bg-canvas hover:text-ink'
            }`}
          >
            <ImageIcon className="h-4 w-4" />
            <span>图片转 BIN</span>
            {activeTab === 'convert' && (
              <span className="absolute inset-x-0 bottom-0 h-[2px] bg-accent" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onTabChange('inspect')}
            className={`relative flex h-9 items-center gap-1.5 rounded-t-gh px-3 text-[14px] transition-colors duration-[80ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent ${
              activeTab === 'inspect'
                ? 'font-semibold text-ink'
                : 'font-normal text-muted hover:bg-canvas hover:text-ink'
            }`}
          >
            <Binary className="h-4 w-4" />
            <span>BIN 预览校验</span>
            {activeTab === 'inspect' && (
              <span className="absolute inset-x-0 bottom-0 h-[2px] bg-accent" />
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
