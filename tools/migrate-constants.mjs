#!/usr/bin/env node
/** Static inventory helper for incremental legacy migrations. */
import { readFileSync, writeFileSync } from 'node:fs';
const input = process.argv[2] || "app.js";
const output = process.argv[3] || "docs/legacy-symbol-inventory.json";
const source = readFileSync(input, 'utf8');
const names = [...source.matchAll(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/gm)].map((match) => match[1]);
const inventory = { source: input, topLevelFunctionCount: names.length, functions: names };
writeFileSync(output, JSON.stringify(inventory, null, 2) + '\n');
process.stdout.write(`Wrote ${names.length} function names to ${output}\n`);
