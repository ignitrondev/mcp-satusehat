import { useEffect, useState } from 'react';
import { CircleCheck, CircleX, Play } from 'lucide-react';
import { validateSatusehatPayload } from '../../../src/services/payloadValidator';
import { SATUSEHAT_RESOURCES } from '../../../src/knowledge/resources';
import { COPY, type Locale } from '../i18n/translations';
import { SAMPLES } from './samples';
import { button, ChoiceMenu } from './ui/Controls';

const json = (value: unknown) => JSON.stringify(value, null, 2);
function validate(value: string, type: string) {
  let payload: unknown;
  try {
    payload = JSON.parse(value);
  } catch (error) {
    return {
      resourceType: null,
      valid: false,
      warnings: [],
      errors: [{ path: '$', severity: 'error', message: String(error) }],
    };
  }
  return validateSatusehatPayload(payload, type || undefined);
}

export default function ValidatorBox({ locale }: { locale: Locale }) {
  const copy = COPY[locale].validatorSection;
  const [value, setValue] = useState(json(SAMPLES.immunization));
  const [type, setType] = useState('');
  const [result, setResult] = useState<ReturnType<typeof validate> | null>(() => validate(value, type));
  const [raw, setRaw] = useState(false);
  const samples = [
    { value: 'dispense', label: copy.sampleDispense },
    { value: 'encounter', label: copy.sampleEncounter },
    { value: 'immunization', label: copy.sampleImmunization },
  ];
  function load(payload: unknown, hint = '') {
    const next = json(payload);
    setType(hint);
    setValue(next);
    setRaw(false);
    setResult(validate(next, hint));
  }
  useEffect(() => {
    function open(event: Event) {
      const key = (event as CustomEvent<string>).detail;
      if (!Object.hasOwn(SATUSEHAT_RESOURCES, key)) return;
      const res = SATUSEHAT_RESOURCES[key];
      load(res.examplePayload, res.format === 'FHIR' ? '' : key);
      requestAnimationFrame(() => {
        location.hash = 'validator';
        document.getElementById('validator')?.scrollIntoView();
        document.getElementById('valInput')?.focus({ preventScroll: true });
      });
    }
    window.addEventListener('open-example', open);
    return () => window.removeEventListener('open-example', open);
  }, []);
  const examples = locale === 'en' ? 'Load example' : 'Muat contoh';
  return (
    <section id="validator" className="mt-20 border-t pt-12">
      <h2 className="text-3xl font-semibold tracking-tight">{copy.heading}</h2>
      <p className="mt-3 mb-6 text-subtle">{copy.lead}</p>
      <div className="overflow-hidden rounded-xl border">
        <div className="flex flex-wrap items-center gap-2 border-b bg-panel p-3">
          <ChoiceMenu
            trigger={<button className={button('outline', 'h-9 px-3')}>{examples}</button>}
            label={examples}
            value=""
            items={samples}
            onChange={(key) => load(SAMPLES[key])}
          />
          <select
            id="valType"
            aria-label={locale === 'en' ? 'Payload type' : 'Jenis payload'}
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setResult(null);
            }}
            className="h-9 rounded-lg border bg-paper px-2 text-sm"
          >
            <option value="">FHIR (resourceType)</option>
            <option>BillingStatus</option>
            <option>ChargeItemResponse</option>
          </select>
          <button className={button('outline', 'h-9 px-3 sm:ml-auto')} onClick={() => setRaw(!raw)}>
            {raw ? copy.structuredToggle : copy.rawToggle}
          </button>
          <button
            id="valRun"
            className={button('primary', 'h-9 px-4')}
            onClick={() => setResult(validate(value, type))}
          >
            <Play size={14} />
            {copy.validateBtn}
          </button>
        </div>
        <div className="grid md:grid-cols-2">
          <textarea
            id="valInput"
            className="h-80 w-full resize-none border-b p-5 font-mono text-[13px] leading-relaxed focus-visible:-outline-offset-2 md:border-r md:border-b-0"
            value={value}
            spellCheck={false}
            aria-label="JSON"
            onChange={(e) => {
              setValue(e.target.value);
              setResult(null);
            }}
          />
          <div className="max-h-80 overflow-auto p-5 text-sm" aria-live="polite">
            {!result ? (
              <p className="text-subtle">
                {locale === 'en'
                  ? 'Run validation to check your changes.'
                  : 'Jalankan validasi untuk memeriksa perubahan.'}
              </p>
            ) : raw ? (
              <pre id="valRaw" className="text-xs">
                {json(result)}
              </pre>
            ) : (
              <>
                <div
                  className={
                    'flex items-center gap-2 font-medium ' +
                    (result.valid
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-red-700 dark:text-red-300')
                  }
                >
                  {result.valid ? <CircleCheck size={17} /> : <CircleX size={17} />}
                  {result.valid ? copy.validBadge : copy.invalidBadge}
                </div>
                {!result.errors.length && !result.warnings.length && (
                  <p className="mt-4 text-subtle">{copy.noIssues}</p>
                )}
                {(['errors', 'warnings'] as const).map(
                  (kind) =>
                    result[kind].length > 0 && (
                      <div className="mt-4" key={kind}>
                        <h3 className="font-medium">
                          {kind === 'errors' ? copy.errorsHeading : copy.warningsHeading} (
                          {result[kind].length})
                        </h3>
                        {result[kind].map((issue, i) => (
                          <div className="my-2 rounded-lg bg-panel p-3 wrap-anywhere" key={i}>
                            <code>{issue.path}</code>
                            <p className="mt-1 text-subtle">{issue.message}</p>
                          </div>
                        ))}
                      </div>
                    ),
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
