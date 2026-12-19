#!/usr/bin/env node
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const usage = 'Usage: node scaffold-service.mjs <target-dir> --name <service> --port <port> [--db <database>]';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    name: { type: 'string' },
    port: { type: 'string' },
    db: { type: 'string' },
  },
});

const [target] = positionals;
const { name, port } = values;

if (!target || !name || !port) {
  console.error(usage);
  process.exit(1);
}

if (!/^[a-z][a-z0-9-]*$/.test(name)) {
  console.error(`Service name "${name}" must be lowercase letters, digits and hyphens.`);
  process.exit(1);
}

if (!/^\d+$/.test(port)) {
  console.error(`Port "${port}" must be a number.`);
  process.exit(1);
}

if (existsSync(target) && readdirSync(target).length > 0) {
  console.error(`${target} already exists and is not empty.`);
  process.exit(1);
}

const template = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'service-template');

cpSync(template, target, { recursive: true });

for (const dir of ['src/controllers', 'src/models', 'src/routes/APIs'])
  rmSync(path.join(target, dir, '.gitkeep'), { force: true });

const replacements = {
  __SERVICE_NAME__: name,
  __PORT__: port,
  __DB_NAME__: values.db ?? name,
};

for (const file of ['package.json', 'Dockerfile', '.env.example']) {
  const filePath = path.join(target, file);
  let text = readFileSync(filePath, 'utf8');
  for (const [placeholder, value] of Object.entries(replacements))
    text = text.replaceAll(placeholder, value);
  writeFileSync(filePath, text);
}

console.log(`Created the ${name} service in ${target} (port ${port}, database ${replacements.__DB_NAME__}).`);
console.log('Next: npm install, add its resources, add it to docker-compose.yml, then npm run lint:fix.');
