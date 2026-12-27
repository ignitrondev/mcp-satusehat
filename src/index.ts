#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import manifest from '../package.json' with { type: 'json' };
import { loadSatusehatConfig } from './config/env.js';
import { SatusehatClient } from './services/satusehatClient.js';
import { registerSatusehatToolsAndResources } from './tools/registerTools.js';

async function main(): Promise<void> {
  const config = loadSatusehatConfig(process.env);
  const client = new SatusehatClient(config);

  const server = new McpServer({
    name: 'mcp-satusehat',
    version: manifest.version,
  });

  registerSatusehatToolsAndResources(server, client);

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error: unknown) => {
  const detail = error instanceof Error ? error.stack ?? error.message : String(error);
  process.stderr.write(`[mcp-satusehat] Fatal startup error: ${detail}\n`);
  process.exit(1);
});
