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
      className={`group flex cursor-pointer select-none flex-col items-center justify-center rounded-xl border-2 border-dashed transition ${
        dragging
          ? 'border-accent bg-accent/5'
          : 'border-line bg-surface hover:border-accent/60 hover:bg-subtle/50'
      } ${compact ? 'px-3 py-3 text-center' : 'px-6 py-14 text-center'}`}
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
        className={`flex items-center justify-center rounded-full bg-subtle text-muted transition group-hover:bg-accent/10 group-hover:text-accent ${
          compact ? 'mb-1.5 h-8 w-8' : 'mb-4 h-12 w-12'
        }`}
      >
        <UploadCloud className={compact ? 'h-4 w-4' : 'h-6 w-6'} />
      </div>
      <p
        className={`font-medium text-ink ${compact ? 'text-xs' : 'text-sm'}`}
      >
        {title}
      </p>
      <p className={`mt-1 text-muted ${compact ? 'text-[11px]' : 'text-xs'}`}>
        {subtitle}
      </p>
    </div>
  );
}
