#!/usr/bin/env node
// Finds Codex's answer to round N for one project and saves it as <dir>/CODEX-ROUND<N>-ANSWER.md.
// Usage: node codex-answer.mjs <N> [dir]   (dir = the folder Codex was launched from; default: current folder)
// Only Codex sessions started in <dir> count, so round numbers from other projects never match.
// The brief must start with "# Codex round <N>:". Works even when the companion still says "running".

import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

const round = process.argv[2];
if (!round) {
  console.error("Usage: node codex-answer.mjs <round number, e.g. 7 or 41b> [dir]");
  process.exit(1);
}

const projectDir = resolve(process.argv[3] ?? process.cwd());
const sessionsDir = join(homedir(), ".codex", "sessions");
const answerFile = join(projectDir, `CODEX-ROUND${round}-ANSWER.md`);
const heading = `# Codex round ${round}:`;

function rolloutFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...rolloutFiles(path));
    else if (entry.name.endsWith(".jsonl")) files.push(path);
  }
  return files;
}

function sessionDir(text) {
  const firstLine = text.slice(0, text.indexOf("\n"));
  const meta = JSON.parse(firstLine);
  return meta.payload?.cwd;
}

function lastAnswer(text) {
  const lines = text.split("\n");
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!lines[i].includes('"task_complete"')) continue;
    const event = JSON.parse(lines[i]);
    const message = event.payload?.last_agent_message;
    if (message) return message;
  }
  return null;
}

const files = rolloutFiles(sessionsDir).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
const recent = files.slice(0, 200);

let foundBrief = false;
for (const file of recent) {
  const text = readFileSync(file, "utf8");
  if (!text.includes(heading)) continue;
  if (sessionDir(text) !== projectDir) continue;

  foundBrief = true;
  const answer = lastAnswer(text);
  if (!answer) continue;

  writeFileSync(answerFile, answer + "\n");
  console.log(answer);
  console.error(`\nSaved ${answerFile} (from ${file})`);
  process.exit(0);
}

if (foundBrief) {
  console.log(`Round ${round} is in Codex's logs but has no finished answer yet: Codex is still working.`);
} else {
  console.log(`No Codex session started in ${projectDir} has "${heading}". Check the brief's first line, the folder, and that the round was launched.`);
}
process.exit(2);
