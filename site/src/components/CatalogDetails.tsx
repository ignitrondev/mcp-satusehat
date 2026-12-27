import { useRef } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowRight, ArrowUpRight, X } from 'lucide-react';
import type { SatusehatResourceSpec, SatusehatWorkflowSpec, HttpMethod } from '../../../src/types/satusehat';
import { COPY, type Locale } from '../i18n/translations';
import type { TOOLS } from './tools';
import { button, CodePanel, IconButton } from './ui/Controls';

export type Entry = SatusehatResourceSpec | SatusehatWorkflowSpec | (typeof TOOLS)[number];
const methodColors = {
  GET: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  POST: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  PUT: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
  PATCH: 'bg-purple-500/10 text-purple-700 dark:text-purple-300',
};
export function Methods({ methods }: { methods: HttpMethod[] }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {methods.length
        ? methods.map((method) => (
            <span
              key={method}
              className={'rounded px-1.5 py-0.5 font-mono text-[11px] font-medium ' + methodColors[method]}
            >
              {method}
            </span>
          ))
        : '—'}
    </span>
  );
}

function ResourceDetails({
  res,
  locale,
  close,
}: {
  res: SatusehatResourceSpec;
  locale: Locale;
  close: () => void;
}) {
  const {
    explorer: { detail },
    controls,
  } = COPY[locale];
  const page = res.sources?.kemkes;
  const collections = res.sources?.postman ?? [];
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <code>{res.endpoint || res.category}</code>
        <Methods methods={res.allowedMethods} />
        <span>{res.format}</span>
      </div>
      <h3>
        {detail.mandatoryFields} ({res.mandatoryFields.length})
      </h3>
      <ul className="divide-y rounded-xl border px-4">
        {res.mandatoryFields.map((field) => (
          <li key={field.path} className="py-2">
            <code className="text-accent">{field.path}</code> {field.description}
          </li>
        ))}
      </ul>
      <h3>{detail.pitfalls}</h3>
      <ul className="list-disc pl-5">
        {res.commonPitfalls.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      {page && (
        <details>
          <summary>Kemenkes ({page.fieldPaths.length})</summary>
          <a className="text-accent" href={page.url} target="_blank" rel="noreferrer">
            {page.revision} ↗
          </a>
          <p className="font-mono text-xs leading-relaxed">
            {page.fieldPaths.map((f) => (page.markedPaths.includes(f) ? '*' : '') + f).join(' · ')}
          </p>
        </details>
      )}
      {!!collections.length && (
        <details>
          <summary>Postman ({collections.length})</summary>
          {collections.map((c) => (
            <a
              className="block py-1 hover:text-accent"
              key={c.key}
              href={c.url}
              target="_blank"
              rel="noreferrer"
            >
              {c.name} · {c.updatedAt.slice(0, 10)} ↗
            </a>
          ))}
        </details>
      )}
      <CodePanel
        label={detail.sampleJson}
        value={JSON.stringify(res.examplePayload, null, 2)}
        locale={locale}
      />
      <button
        className={button('primary', 'px-4 h-10')}
        onClick={() => {
          close();
          window.dispatchEvent(new CustomEvent('open-example', { detail: res.resourceType }));
        }}
      >
        {controls.openValidator}
        <ArrowRight size={16} />
      </button>
    </>
  );
}

export function CatalogDetails({
  entry,
  locale,
  close,
  restoreFocus,
}: {
  entry: Entry | null;
  locale: Locale;
  close: () => void;
  restoreFocus: () => void;
}) {
  const openingValidator = useRef(false);
  if (!entry) return null;
  const { controls, explorer } = COPY[locale];
  const [name, description] =
    'resourceType' in entry
      ? [entry.resourceType, entry.purpose]
      : 'steps' in entry
        ? [entry.title, entry.summary]
        : [entry.name, explorer.toolDescriptions[entry.name]];
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/35 backdrop-blur-xs" />
        <Dialog.Content
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (!openingValidator.current) restoreFocus();
            openingValidator.current = false;
          }}
          className="fixed top-1/2 left-1/2 z-50 max-h-[88dvh] w-[min(calc(100%-2rem),46rem)] -translate-1/2 overflow-auto rounded-2xl border bg-paper p-5 text-sm leading-relaxed wrap-anywhere text-subtle shadow-2xl sm:p-7 [&>h3]:font-semibold [&>h3]:text-ink [&>*+*]:mt-4"
        >
          <div className="flex items-start justify-between gap-4">
            <Dialog.Title className="text-2xl font-semibold tracking-tight text-ink">{name}</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton aria-label={controls.close}>
                <X size={18} />
              </IconButton>
            </Dialog.Close>
          </div>
          <Dialog.Description>{description}</Dialog.Description>
          {'resourceType' in entry ? (
            <ResourceDetails
              res={entry}
              locale={locale}
              close={() => {
                openingValidator.current = true;
                close();
              }}
            />
          ) : 'steps' in entry ? (
            <>
              <code>
                {entry.id} · {entry.playbookGroup}
              </code>
              {entry.collection && (
                <a className="block text-accent" href={entry.collection.url} target="_blank" rel="noreferrer">
                  Postman · {entry.collection.updatedAt.slice(0, 10)}{' '}
                  <ArrowUpRight className="inline" size={14} />
                </a>
              )}
              <p>{entry.resources?.join(' · ')}</p>
              <ol className="divide-y">
                {entry.steps.map((step) => (
                  <li key={step.stepNumber} className="py-3">
                    <div className="flex items-center gap-2">
                      <Methods methods={[step.method]} />
                      <code>{step.endpointPath}</code>
                    </div>
                    {step.stepNumber}. {step.stage} ({step.fhirResource})
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <CodePanel label={entry.transport + ' · ' + entry.mode} value={entry.name} locale={locale} />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
