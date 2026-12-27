import * as Tabs from '@radix-ui/react-tabs';
import { ArrowUpRight } from 'lucide-react';
import { COPY, type Locale } from '../i18n/translations';
import { CodePanel, TabStrip, button } from './ui/Controls';
import { remote } from './links';
import { agentSetupPrompt } from './agentSetup';

const json = (config: object) => JSON.stringify(config, null, 2);
const local = (command: 'bunx' | 'npx') =>
  json({
    mcpServers: {
      satusehat: {
        command,
        args: [...(command === 'npx' ? ['-y'] : []), '@ignitrondev/mcp-satusehat'],
        env: { SATUSEHAT_ENV: 'staging', SATUSEHAT_CLIENT_ID: '', SATUSEHAT_CLIENT_SECRET: '' },
      },
    },
  });
const clients = [
  { id: 'claude', label: 'Claude Code', logo: 'claude' as const, code: 'claude mcp add --transport http satusehat ' + remote },
  { id: 'cursor', label: 'Cursor', logo: 'cursor' as const, code: json({ mcpServers: { satusehat: { url: remote } } }) },
  { id: 'vscode', label: 'VS Code', code: json({ servers: { satusehat: { type: 'http', url: remote } } }) },
  { id: 'bun', label: 'Bun', code: local('bunx') },
  { id: 'npx', label: 'Node', code: local('npx') },
  { id: 'remote', label: 'Remote HTTP', code: remote },
] as const;

const cursor =
  'cursor://anysphere.cursor-deeplink/mcp/install?name=satusehat&config=' +
  encodeURIComponent(btoa(JSON.stringify({ url: remote })));

export default function InstallBox({ locale, compact = false }: { locale: Locale; compact?: boolean }) {
  const { install, hero } = COPY[locale];
  const options = [{ id: 'agent' as const, label: install.agentTab, code: agentSetupPrompt(locale) }, ...clients];
  return (
    <section
      id="install"
      className={compact ? 'grid gap-5' : 'mt-20 grid items-start gap-6 lg:grid-cols-[1fr_2fr] lg:gap-16'}
    >
      <div>
        <h2
          className={
            compact ? 'text-2xl font-semibold tracking-tight' : 'text-3xl font-semibold tracking-tight'
          }
        >
          {install.heading}
        </h2>
        <p className="mt-3 leading-relaxed text-subtle">{install.lead}</p>
        <a href={cursor} className={button('outline', 'mt-5 h-10 px-4')}>
          {hero.addToCursor}
          <ArrowUpRight size={16} />
        </a>
      </div>
      <Tabs.Root defaultValue="agent" className="min-w-0">
        <TabStrip label={install.heading} options={options} />
        {options.map((client) => (
          <Tabs.Content key={client.id} value={client.id}>
            <CodePanel value={client.code} label={client.label} locale={locale} wrap={client.id === 'agent'} />
            <p className="mt-3 text-sm text-subtle">{client.id === 'agent' ? install.agentHint : install.hints[client.id]}</p>
          </Tabs.Content>
        ))}
      </Tabs.Root>
    </section>
  );
}
