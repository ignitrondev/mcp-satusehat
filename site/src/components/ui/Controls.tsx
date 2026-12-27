import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import * as Menu from '@radix-ui/react-dropdown-menu';
import * as Tabs from '@radix-ui/react-tabs';
import { Check, Copy, X } from 'lucide-react';
import type { Locale } from '../../i18n/translations';
import { AgentLogo, type AgentLogoId } from '../AgentLogo';

const variants = {
  primary: 'bg-[#d84206] text-white border border-[#d93e04] hover:bg-[#cd3c05] shadow-xs',
  outline: 'border bg-paper hover:bg-panel shadow-xs',
  ghost: 'hover:bg-panel text-subtle hover:text-ink',
};
export function button(variant: keyof typeof variants, classes = '') {
  return (
    'inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors ' +
    variants[variant] +
    ' ' +
    classes
  );
}

export function IconButton({ className, ...props }: ComponentProps<'button'>) {
  return (
    <button type="button" className={button('ghost', 'size-9 shrink-0 ' + (className ?? ''))} {...props} />
  );
}

export function CopyButton({ value, locale }: { value: string; locale: Locale }) {
  const [status, setStatus] = useState<'ready' | 'done' | 'failed'>('ready');
  useEffect(() => {
    setStatus('ready');
  }, [value]);
  useEffect(() => {
    if (status === 'ready') return;
    const timer = window.setTimeout(() => setStatus('ready'), 2500);
    return () => clearTimeout(timer);
  }, [status]);
  const messages =
    locale === 'en'
      ? { ready: 'Copy', done: 'Copied', failed: 'Copy failed' }
      : { ready: 'Salin', done: 'Tersalin', failed: 'Gagal menyalin' };
  const Icon = status === 'done' ? Check : status === 'failed' ? X : Copy;
  return (
    <button
      className={button('outline', 'px-3 h-8')}
      aria-live="polite"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setStatus('done');
        } catch {
          setStatus('failed');
        }
      }}
    >
      <Icon size={14} />
      {messages[status]}
    </button>
  );
}

export function CodePanel({ label, value, locale, wrap = false }: { label: string; value: string; locale: Locale; wrap?: boolean }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-panel">
      <div className="flex items-center justify-between border-b px-4 py-2 text-sm text-subtle">
        {label}
        <CopyButton value={value} locale={locale} />
      </div>
      <pre className={"max-h-96 overflow-auto p-5 text-[13px] leading-relaxed" + (wrap ? " whitespace-pre-wrap wrap-anywhere" : "")} tabIndex={0}>
        {value}
      </pre>
    </div>
  );
}

export function ChoiceMenu({
  trigger,
  label,
  value,
  items,
  onChange,
}: {
  trigger: ReactNode;
  label: string;
  value: string;
  items: { label: string; value: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger asChild>{trigger}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          aria-label={label}
          className="z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-36 overflow-y-auto rounded-xl border bg-paper p-1.5 shadow-lg"
        >
          <Menu.RadioGroup value={value} onValueChange={onChange}>
            {items.map((item) => (
              <Menu.RadioItem
                key={item.value}
                value={item.value}
                className="flex cursor-pointer items-center justify-between gap-5 rounded-md px-3 py-2 text-sm outline-none data-highlighted:bg-panel data-[state=checked]:text-accent"
              >
                {item.label}
                <Menu.ItemIndicator>
                  <Check size={15} />
                </Menu.ItemIndicator>
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

export function TabStrip({ label, options }: { label: string; options: { id: string; label: string; logo?: AgentLogoId }[] }) {
  return (
    <Tabs.List aria-label={label} className="mb-4 flex flex-wrap gap-1">
      {options.map((option) => (
        <Tabs.Trigger
          key={option.id}
          value={option.id}
          className="inline-flex items-center gap-2 rounded-lg border border-transparent px-3 py-2 text-sm font-medium text-subtle hover:text-ink data-[state=active]:border-line data-[state=active]:bg-panel data-[state=active]:text-ink"
        >
          {option.logo && <AgentLogo id={option.logo} size={15} />}
          {option.label}
        </Tabs.Trigger>
      ))}
    </Tabs.List>
  );
}
