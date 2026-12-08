#!/usr/bin/env node
// Codex's current usage, read from the newest Codex session log.
// Usage: node codex-usage.mjs
// Prints the 5-hour and weekly windows and a verdict: OK, NEAR (>= 90%: no large round) or LIMIT (stop all work).

import { readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const sessionsDir = join(homedir(), ".codex", "sessions");

function rolloutFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...rolloutFiles(path));
    else if (entry.name.endsWith(".jsonl")) files.push(path);
  }
  return files;
}

function lastRateLimits(file) {
  const lines = readFileSync(file, "utf8").split("\n");
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!lines[i].includes('"rate_limits"')) continue;
    const event = JSON.parse(lines[i]);
    const limits = event.payload?.rate_limits;
    if (limits?.primary) return limits;
  }
  return null;
}

function describe(name, window, now) {
  const resetsAt = new Date(window.resets_at * 1000);
  const hasReset = resetsAt < now;
  const used = hasReset ? 0 : window.used_percent;
  const note = hasReset ? " (window has reset since; real usage unknown, likely low)" : "";
  console.log(`${name}: ${window.used_percent}% used, resets ${resetsAt.toLocaleString()}${note}`);
  return { used, resetsAt };
}

const files = rolloutFiles(sessionsDir).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
const newest = files.slice(0, 20);

let limits = null;
for (const file of newest) {
  limits = lastRateLimits(file);
  if (limits) break;
}

if (!limits) {
  console.log("No rate_limits found in the newest Codex session logs. Run a small Codex task, then check again.");
  process.exit(0);
}

const now = new Date();
const fiveHour = describe("5-hour window", limits.primary, now);
const weekly = limits.secondary ? describe("weekly window", limits.secondary, now) : { used: 0 };

const highest = Math.max(fiveHour.used, weekly.used);
const reached = limits.rate_limit_reached_type != null || highest >= 100;

if (reached) {
  console.log("VERDICT: LIMIT. Stop all work, tell the user the reset time, schedule the resume.");
} else if (highest >= 90) {
  console.log("VERDICT: NEAR. Only a short confirmation round; queue anything large for after the reset.");
} else {
  console.log("VERDICT: OK.");
}
