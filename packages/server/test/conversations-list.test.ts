import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AirysChatClient, RequestOptions } from '../src/client.js';
import type { Config } from '../src/config.js';
import { coreTools } from '../src/tools/core.js';
import type { AnyToolDefinition, ToolContext } from '../src/toolsets.js';

function createMockContext(): { context: ToolContext; calls: { path: string; options?: RequestOptions }[] } {
  const calls: { path: string; options?: RequestOptions }[] = [];
  const client = {
    request: async (path: string, options?: RequestOptions) => {
      calls.push({ path, options });
      return { data: { meta: {}, payload: [] } };
    },
  } as unknown as AirysChatClient;
  const config: Config = {
    baseUrl: 'https://staging.airys.app',
    apiKey: 'test-token',
    accountId: 6,
    toolsets: new Set(['core']),
    features: 'stable',
    readOnly: true,
    timeoutMs: 5_000,
    maxAccess: 'read',
  };
  return { context: { client, config }, calls };
}

const tool = coreTools.find((definition) => definition.name === 'conversations_list') as AnyToolDefinition;

describe('conversations_list sort_by', () => {
  it('passes the order to the API, so "who waited longest" is one call', async () => {
    const { context, calls } = createMockContext();
    const args = tool.inputSchema.parse({ status: 'open', assignee_type: 'me', sort_by: 'waiting_since_asc' });

    await tool.handler(args, context);

    assert.equal(calls[0]?.path, '/conversations');
    assert.deepEqual(calls[0]?.options?.query, { status: 'open', assignee_type: 'me', sort_by: 'waiting_since_asc' });
  });

  it('accepts only the orders the API knows', () => {
    assert.ok(tool.inputSchema.safeParse({ sort_by: 'priority_desc' }).success);
    assert.equal(tool.inputSchema.safeParse({ sort_by: 'oldest' }).success, false);
  });
});
