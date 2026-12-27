import { useEffect, useRef, useState } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import {
  Box,
  Workflow,
  Wrench,
  Search,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft,
  X,
  Hospital,
  Activity,
  Stethoscope,
  ClipboardList,
  Pill,
  Syringe,
  Contact,
  Microscope,
  Files,
  HeartPulse,
  Receipt,
  Package,
  BookOpen,
  Terminal,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { SATUSEHAT_WORKFLOWS } from '../../../src/knowledge/workflows';
import { SATUSEHAT_RESOURCES } from '../../../src/knowledge/resources';
import { COPY, type Locale } from '../i18n/translations';
import { TOOLS } from './tools';
import { ChoiceMenu, IconButton, button } from './ui/Controls';
import { CatalogDetails, Methods, type Entry } from './CatalogDetails';

const resources = Object.values(SATUSEHAT_RESOURCES);
const workflows = Object.values(SATUSEHAT_WORKFLOWS);
const pageSize = 8;
const icons: Record<string, LucideIcon> = {
  Encounter: Hospital,
  Condition: Stethoscope,
  Observation: Activity,
  Procedure: ClipboardList,
  Medication: Pill,
  MedicationRequest: Pill,
  MedicationDispense: Pill,
  Patient: UserRound,
  Immunization: Syringe,
  'Master & Identity': Contact,
  'Diagnostic & Imaging': Microscope,
  'Program & Document': Files,
  'Billing & Claims': Receipt,
  'Devices & Supply': Package,
};
const tints = [
  'bg-orange-50 text-orange-600 dark:bg-orange-950 dark:text-orange-300',
  'bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300',
  'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300',
  'bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-300',
];
const tabs = ['resources', 'playbooks', 'tools'] as const;
type View = (typeof tabs)[number];

export default function CatalogTabs({ locale }: { locale: Locale }) {
  const { explorer: ex, controls } = COPY[locale];
  const [view, setView] = useState<View>('resources');
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [selection, setSelection] = useState<Entry | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        event.key !== '/' ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        selection ||
        (event.target instanceof HTMLElement &&
          event.target.closest('input,textarea,select,[contenteditable]'))
      )
        return;
      event.preventDefault();
      search.current?.focus();
      root.current?.scrollIntoView({ block: 'start' });
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, [selection]);
  const r = ex.colsResource,
    w = ex.colsPlaybook,
    t = ex.colsTool;
  const config = {
    resources: {
      label: ex.tabResources,
      Icon: Box,
      count: resources.length,
      headers: [r.name, r.endpoint, r.category, r.methods, r.fields],
    },
    playbooks: {
      label: ex.tabPlaybooks,
      Icon: Workflow,
      count: workflows.length,
      headers: [w.name, w.id, w.domain, w.entry, w.steps],
    },
    tools: {
      label: ex.tabTools,
      Icon: Wrench,
      count: TOOLS.length,
      headers: [t.name, t.desc, t.transport, t.mode],
    },
  };
  const rows =
    view === 'resources'
      ? resources.map((res, index) => ({
          name: res.resourceType,
          group: res.category,
          Icon: icons[res.resourceType] ?? icons[res.category] ?? HeartPulse,
          tint: tints[index % 4],
          entry: res,
          keyword: [res.indonesianName, res.endpoint, res.format, res.allowedMethods.join(' '), res.purpose],
          cells: [
            <code>{res.endpoint || '—'}</code>,
            res.category,
            <Methods methods={res.allowedMethods} />,
            res.mandatoryFields.length,
          ],
        }))
      : view === 'playbooks'
        ? workflows.map((wf) => ({
            name: wf.title,
            group: wf.playbookGroup,
            Icon: BookOpen,
            tint: tints[1],
            entry: wf,
            keyword: [wf.id, wf.summary, wf.resources?.join(' ')],
            cells: [<code>{wf.id}</code>, wf.playbookGroup, wf.steps[0]?.fhirResource, wf.steps.length],
          }))
        : TOOLS.map((tool) => ({
            name: tool.name,
            group: tool.mode,
            Icon: Terminal,
            tint: tints[3],
            entry: tool,
            keyword: [tool.transport, ex.toolDescriptions[tool.name]],
            cells: [ex.toolDescriptions[tool.name], tool.transport, tool.mode],
          }));
  const filtered = rows.filter(
    (row) =>
      (!category || row.group === category) &&
      [row.name, row.group, ...row.keyword].join(' ').toLowerCase().includes(query.toLowerCase().trim()),
  );
  const start = page * pageSize;
  const info = config[view];
  const placeholder = ex.searchPlaceholder + ' ' + info.label.toLowerCase() + '...';
  const cols =
    view === 'tools'
      ? 'md:grid-cols-[2fr_3fr_1fr_1fr_16px]'
      : 'md:grid-cols-[1.4fr_1.6fr_1.1fr_16px] lg:grid-cols-[1.32fr_1.5fr_1.15fr_1.15fr_0.34fr_16px]';
  const grid = 'grid grid-cols-[minmax(0,1fr)_16px] items-center gap-3 px-4 sm:px-5 ' + cols;
  const cellStyle = (i: number) =>
    view !== 'tools' && (i === 2 || i === 4) ? 'hidden lg:block' : 'hidden md:block';
  function go(next: number) {
    setPage(next);
    root.current?.scrollIntoView({ block: 'start' });
  }
  return (
    <section id="directory" ref={root} aria-label={ex.heading}>
      <Tabs.Root
        value={view}
        onValueChange={(id) => {
          setView(id as View);
          setPage(0);
          setCategory('');
          setQuery('');
        }}
      >
        <div className="flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-center lg:justify-between lg:pb-0">
          <Tabs.List className="flex justify-between gap-1 sm:justify-start sm:gap-8" aria-label={ex.heading}>
            {tabs.map((id) => {
              const { label, Icon, count } = config[id];
              return (
                <Tabs.Trigger
                  key={id}
                  value={id}
                  className="group -mb-px flex items-center gap-1.5 border-b-2 border-transparent py-4 text-sm font-medium text-subtle transition-colors hover:text-ink data-[state=active]:border-brand data-[state=active]:text-accent sm:gap-2 sm:py-5 sm:text-[15px]"
                >
                  <Icon className="hidden sm:block" size={18} />
                  {label}
                  <span className="rounded-md bg-panel px-1.5 py-0.5 font-mono text-[11px] text-subtle group-data-[state=active]:bg-brand/10 group-data-[state=active]:text-accent">
                    {count}
                  </span>
                </Tabs.Trigger>
              );
            })}
          </Tabs.List>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border bg-paper px-3 text-sm text-subtle shadow-xs focus-within:border-brand lg:w-68">
              <Search size={17} className="shrink-0" />
              <input
                id="dirSearch"
                ref={search}
                aria-label={placeholder}
                placeholder={placeholder}
                value={query}
                className="min-w-0 flex-1 text-ink outline-none placeholder:text-subtle"
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setQuery('');
                    setPage(0);
                  }
                }}
              />
              {query ? (
                <button
                  aria-label={controls.clear}
                  onClick={() => {
                    setQuery('');
                    setPage(0);
                    search.current?.focus();
                  }}
                >
                  <X size={16} />
                </button>
              ) : (
                <kbd className="hidden rounded border bg-panel px-1.5 text-xs sm:block">/</kbd>
              )}
            </div>
            <ChoiceMenu
              label={controls.filter}
              value={category}
              items={['', ...new Set(rows.map((row) => row.group))].map((value) => ({
                value,
                label: value || controls.all,
              }))}
              trigger={
                <button className={button('outline', 'h-10 px-3 ' + (category ? 'text-accent' : ''))}>
                  <SlidersHorizontal size={16} />
                  <span className="max-w-24 truncate sm:max-w-46">{category || controls.filter}</span>
                </button>
              }
              onChange={(value) => {
                setCategory(value);
                setPage(0);
              }}
            />
          </div>
        </div>
        <Tabs.Content key={view} value={view} className="mt-5 overflow-hidden rounded-xl border">
          <div
            className={grid + ' hidden border-b bg-panel py-3 text-[13px] font-medium text-subtle md:grid'}
          >
            {info.headers.map((label, i) => (
              <span className={cellStyle(i)} key={label}>
                {label}
              </span>
            ))}
          </div>
          {filtered.slice(start, start + pageSize).map(({ name, Icon, tint, cells, entry }) => (
            <button
              key={name}
              onClick={(event) => {
                opener.current = event.currentTarget;
                setSelection(entry);
              }}
              aria-haspopup="dialog"
              className={
                grid +
                ' group w-full border-b py-3.5 text-left text-sm text-subtle hover:bg-panel focus-visible:-outline-offset-2'
              }
            >
              <span className="flex min-w-0 items-center gap-3 font-medium text-ink">
                <span className={'grid size-8 shrink-0 place-items-center rounded-lg ' + tint}>
                  <Icon size={17} />
                </span>
                <span className="min-w-0 wrap-anywhere">
                  {name}
                  <span className="mt-1 block text-xs font-normal text-subtle md:hidden">{cells[0]}</span>
                </span>
              </span>
              {cells.map((cell, i) => (
                <span
                  key={i}
                  className={
                    cellStyle(i + 1) +
                    ' wrap-anywhere text-[13px] [&_code]:text-[12px] lg:[&_code]:text-[13px]'
                  }
                >
                  {cell}
                </span>
              ))}
              <ChevronRight size={16} className="group-hover:text-accent" />
            </button>
          ))}
          {filtered.length === 0 && <p className="border-b p-10 text-center text-subtle">{ex.emptyText}</p>}
          <div className="flex items-center justify-between px-4 py-2 text-sm text-subtle">
            <span aria-live="polite">
              {filtered.length ? start + 1 : 0}–{Math.min(filtered.length, start + pageSize)} /{' '}
              {filtered.length}
            </span>
            <div className="flex gap-2">
              <IconButton aria-label={controls.previous} disabled={!page} onClick={() => go(page - 1)}>
                <ChevronLeft size={17} />
              </IconButton>
              <IconButton
                aria-label={controls.next}
                disabled={start + pageSize >= filtered.length}
                onClick={() => go(page + 1)}
              >
                <ChevronRight size={17} />
              </IconButton>
            </div>
          </div>
        </Tabs.Content>
      </Tabs.Root>
      <CatalogDetails
        entry={selection}
        locale={locale}
        close={() => setSelection(null)}
        restoreFocus={() => opener.current?.focus({ preventScroll: true })}
      />
    </section>
  );
}
