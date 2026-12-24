import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/ui/panel';
import { FIELD, TABLE_CELL, TABLE_HEAD } from '@/components/ui/styles';
import { TypeTag } from '@/components/ui/type-tag';
import { cn } from '@/lib/class-names';
import { useBridgeImport } from './use-bridge-import';

const ANSWER_ROWS = 8;

export function AnswerPanel() {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const bridge = useBridgeImport();
  const blocks = bridge.data?.blocks ?? [];
  const saved = bridge.data?.saved;
  const change = (value: string) => {
    setText(value);
    bridge.reset();
  };

  return (
    <Panel title={t('bridge.answerTitle')} aside={t('bridge.answerHint')}>
      <div className="flex h-full flex-col gap-2.5 p-3.5">
        <textarea
          value={text}
          onChange={(event) => change(event.target.value)}
          rows={ANSWER_ROWS}
          placeholder={t('bridge.answerPlaceholder')}
          className={cn(FIELD, 'resize-y font-mono text-[13px] leading-normal')}
        />
        <div className="flex items-center gap-2">
          <Button variant="secondary" disabled={text.trim().length === 0 || bridge.isPending} onClick={() => bridge.mutate({ step: 'preview', text })}>
            {t('bridge.find')}
          </Button>
          <Button disabled={blocks.length === 0 || bridge.isPending} onClick={() => bridge.mutate({ step: 'import', text })}>
            {t('bridge.send', { number: blocks.length })}
          </Button>
          {bridge.error ? <span className="text-[13px] text-fail">{bridge.error.message}</span> : null}
          {saved === undefined ? null : (
            <span className="text-[13px] text-ok">
              {t('bridge.sent', { number: saved })}{' '}
              <Link to="/" className="text-accent">
                {t('bridge.toQueue')}
              </Link>
            </span>
          )}
        </div>
        {bridge.data?.blocks && blocks.length === 0 ? <p className="m-0 text-[13px] text-muted">{t('bridge.noBlocks')}</p> : null}
        {blocks.length > 0 ? (
          <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-line-soft">
            <table className="w-full table-fixed border-separate border-spacing-0">
              <thead>
                <tr>
                  <th scope="col" className={cn(TABLE_HEAD, 'w-24')}>
                    {t('capture.type')}
                  </th>
                  <th scope="col" className={cn(TABLE_HEAD, 'w-[35%]')}>
                    {t('capture.titleColumn')}
                  </th>
                  <th scope="col" className={TABLE_HEAD}>
                    {t('editor.body')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {blocks.map((block) => (
                  <tr key={`${block.type}-${block.title}`}>
                    <td className={TABLE_CELL}>
                      <TypeTag type={block.type} />
                    </td>
                    <td className={cn(TABLE_CELL, 'truncate font-medium')}>{block.title}</td>
                    <td className={cn(TABLE_CELL, 'truncate text-ink-soft')}>{block.body}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </Panel>
  );
}
