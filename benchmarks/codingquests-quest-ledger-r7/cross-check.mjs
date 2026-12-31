import fs from 'node:fs';import assert from 'node:assert/strict';import {QuestLedger} from './quest-ledger.mjs';
const f=JSON.parse(fs.readFileSync('fixtures.json'));const n=JSON.parse(fs.readFileSync('native-receipt.json'));const l=QuestLedger.restore(f.scope,f.defs,n.traces.at(-1));assert.deepEqual(l.snapshot(),n.traces.at(-1));console.log('Native -> JS journal replay exact');
