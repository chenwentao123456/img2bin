import { useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';

interface DropZoneProps {
  accept: string;
  multiple?: boolean;
  title: string;
  subtitle: string;
  compact?: boolean;
  onFiles: (files: File[]) => void;
}

export function DropZone({
  accept,
  multiple = false,
  title,
  subtitle,
  compact = false,
  onFiles,
}: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    onFiles(Array.from(fileList));
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`group flex cursor-pointer select-none flex-col items-center justify-center rounded-gh border border-dashed transition-colors duration-[80ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        dragging
          ? 'border-accent bg-canvas'
          : 'border-line bg-surface hover:border-accent hover:bg-canvas'
      } ${compact ? 'px-3 py-3 text-center' : 'px-6 py-12 text-center'}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div
        className={`flex items-center justify-center rounded-gh border border-line bg-canvas text-muted transition-colors duration-[80ms] group-hover:text-accent ${
          compact ? 'mb-1.5 h-7 w-7' : 'mb-3 h-10 w-10'
        }`}
      >
        <UploadCloud className={compact ? 'h-4 w-4' : 'h-5 w-5'} />
      </div>
      <p
        className={`font-semibold text-ink ${
          compact ? 'text-[13px]' : 'text-[14px]'
        }`}
      >
        {title}
      </p>
      <p
        className={`mt-1 text-muted ${
          compact ? 'text-[12px]' : 'text-[13px]'
        }`}
      >
        {subtitle}
      </p>
    </div>
  );
}
