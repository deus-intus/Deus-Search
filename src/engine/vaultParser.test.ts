import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractInlineTags,
  isSupportedVaultFile,
  parseMarkdownFrontmatter,
  parseVaultFileToDocument,
} from './vaultParser';

test('parseMarkdownFrontmatter extracts title, YAML list tags, ISO date, and body', () => {
  const md = `---
title: Deus MCP Architecture
date: 2026-11-29
source: my_notes
tags:
  - mcp
  - bluedot_agents
---
# Bluedot Pipeline Overview

This note documents the six-agent retrieval pipeline with #semantic_search support.
`;

  const parsed = parseMarkdownFrontmatter(md);
  assert.equal(parsed.title, 'Deus MCP Architecture');
  assert.equal(parsed.date, '2026-11-29');
  assert.equal(parsed.source, 'my_notes');
  assert.deepEqual(parsed.tags, ['mcp', 'bluedot_agents']);
  assert.ok(parsed.body.includes('Bluedot Pipeline Overview'));
});

test('extractInlineTags ignores code blocks and extracts valid hashtags', () => {
  const body = `
# Heading
Tracking #climate_crisis and #carbon_emissions today.
\`\`\`js
const color = "#not_a_tag";
\`\`\`
`;
  const tags = extractInlineTags(body);
  assert.deepEqual(tags.sort(), ['carbon_emissions', 'climate_crisis']);
});

test('parseVaultFileToDocument builds KnowledgeDocument with block anchor, stripped excerpt, and merged tags', () => {
  const doc = parseVaultFileToDocument({
    relativePath: '00-Design/MCP-Search-Engine-Architecture.md',
    content: `---
tags: [mcp, knowledge_vault]
date: 2026-12-05
---
# MCP Search Engine Architecture

Connecting [[Deus Vault|the local vault]] to **deus-search-mcp** enables instant hybrid search across #bluedot_agents.
`,
    lastModifiedMs: Date.parse('2026-12-05T00:00:00Z'),
  });

  assert.equal(doc.note_path, '00-Design/MCP-Search-Engine-Architecture.md');
  assert.equal(doc.title, 'MCP Search Engine Architecture');
  assert.equal(doc.block_anchor, 'mcp-search-engine-architecture');
  assert.equal(doc.source, 'my_notes');
  assert.equal(doc.last_modified, '2026-12-05');
  assert.ok(doc.tags.includes('mcp'));
  assert.ok(doc.tags.includes('knowledge_vault'));
  assert.ok(doc.tags.includes('bluedot_agents'));
  assert.ok(doc.excerpt.includes('the local vault'));
  assert.ok(!doc.excerpt.includes('[['));
});

test('isSupportedVaultFile filters hidden obsidian/git folders and keeps markdown/txt', () => {
  assert.equal(isSupportedVaultFile('00-Design/Spec.md'), true);
  assert.equal(isSupportedVaultFile('notes/readme.txt'), true);
  assert.equal(isSupportedVaultFile('vault/.obsidian/workspace.json'), false);
  assert.equal(isSupportedVaultFile('vault/.git/HEAD'), false);
  assert.equal(isSupportedVaultFile('vault/image.png'), false);
});
