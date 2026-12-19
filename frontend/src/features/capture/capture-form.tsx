import { useState, type DragEvent, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { FIELD } from '@/components/ui/styles';
import { cn } from '@/lib/class-names';

type CaptureFormProps = {
  projects: string[];
  isBusy: boolean;
  onCapture: (input: string, project: string) => void;
  onUpload: (file: File, project: string) => void;
};

export function CaptureForm({ projects, isBusy, onCapture, onUpload }: CaptureFormProps) {
  const { t } = useTranslation();
  const [input, setInput] = useState('');
  const [project, setProject] = useState('');
  const [isOver, setIsOver] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (input.trim().length === 0) return;
    onCapture(input.trim(), project);
    setInput('');
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setIsOver(false);
    for (const file of event.dataTransfer.files) onUpload(file, project);
  };

  return (
    <div className="mx-3.5 mt-3 flex flex-col gap-1.5">
      <form onSubmit={submit} className="flex items-stretch gap-2.5 rounded-[10px] border border-line bg-panel p-3">
        <label className="flex flex-1 flex-col gap-1.5">
          <span className="text-[11px] text-muted">{t('capture.inputLabel')}</span>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t('capture.placeholder')}
            className={cn(FIELD, 'px-3 py-2.5 text-[15px]')}
          />
        </label>
        <label className="flex w-52 flex-col gap-1.5">
          <span className="text-[11px] text-muted">{t('capture.project')}</span>
          <select value={project} onChange={(event) => setProject(event.target.value)} className={cn(FIELD, 'py-2.5')}>
            <option value="">{t('capture.projectAuto')}</option>
            {projects.map((title) => (
              <option key={title} value={title}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" disabled={isBusy} className="self-end px-5 py-2.5 text-[13px] font-semibold">
          {t('capture.submit')}
        </Button>
        <label
          onDragOver={(event) => {
            event.preventDefault();
            setIsOver(true);
          }}
          onDragLeave={() => setIsOver(false)}
          onDrop={drop}
          className={cn(
            'flex w-44 cursor-pointer items-center justify-center self-end rounded-md border border-dashed px-2 py-2.5 text-center text-xs text-muted',
            isOver ? 'border-ink bg-subtle' : 'border-control',
          )}
        >
          {t('capture.drop')}
          <input type="file" multiple className="sr-only" onChange={(event) => [...(event.target.files ?? [])].forEach((file) => onUpload(file, project))} />
        </label>
      </form>
      <div className="px-0.5 text-[11px] text-muted">
        {t('capture.terminal')} <span className="font-mono">nyx capture &lt;{t('capture.terminalArgs')}&gt;</span>
      </div>
    </div>
  );
}
