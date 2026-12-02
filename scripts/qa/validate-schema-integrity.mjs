#!/usr/bin/env node
/**
 * BUILD 22: static Prisma schema and migration integrity audit.
 * Does not connect to PostgreSQL and does not apply migrations.
 * Optional: --baseline <path-to-generated-migration.sql>
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const schemaPath = path.join(root, 'prisma/schema.prisma');
const migrationsPath = path.join(root, 'prisma/migrations');
const args = process.argv.slice(2);
const baselineArg = args.indexOf('--baseline');
const baselinePath = baselineArg >= 0 ? path.resolve(args[baselineArg + 1] || '') : null;
const errors = [];
const warnings = [];
const ok = (message) => console.log(`PASS ${message}`);
const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);

if (!fs.existsSync(schemaPath) || !fs.existsSync(migrationsPath)) {
  console.error('SCHEMA_AUDIT_FAIL: prisma/schema.prisma or prisma/migrations is missing.');
  process.exit(2);
}
const schema = fs.readFileSync(schemaPath, 'utf8');
const blockNames = (kind) => [...schema.matchAll(new RegExp(`^${kind}\\s+([A-Za-z_][A-Za-z0-9_]*)\\s*\\{([\\s\\S]*?)^\\}`, 'gm'))]
  .map((m) => ({ name: m[1], body: m[2] }));
const models = blockNames('model');
const enums = blockNames('enum');
const modelNames = new Set(models.map((x) => x.name));
const enumNames = new Set(enums.map((x) => x.name));
const scalarTypes = new Set(['String','Boolean','Int','BigInt','Float','Decimal','DateTime','Json','Bytes']);
const allTypeNames = new Set([...scalarTypes, ...modelNames, ...enumNames]);

if (!models.length || !enums.length) fail('Prisma schema must contain model and enum declarations.');
if (modelNames.size !== models.length) fail('Duplicate model declaration detected.');
if (enumNames.size !== enums.length) fail('Duplicate enum declaration detected.');
for (const model of models) {
  const fields = model.body.split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith('//') && !line.startsWith('@@'));
  const fieldNames = new Set();
  let hasId = false;
  for (const line of fields) {
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s+([A-Za-z_][A-Za-z0-9_]*)(\[\])?(\?)?/);
    if (!m) continue;
    const [, fieldName, rawType] = m;
    if (fieldNames.has(fieldName)) fail(`${model.name}.${fieldName}: duplicate field.`);
    fieldNames.add(fieldName);
    if (fieldName === 'id' && /@id\b/.test(line)) hasId = true;
    if (!allTypeNames.has(rawType)) fail(`${model.name}.${fieldName}: unknown field type ${rawType}.`);
  }
  if (!hasId) warn(`${model.name}: no scalar id field with @id found; verify composite primary key intent.`);
}
for (const e of enums) {
  const values = e.body.split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith('//')).map((line) => line.split(/\s+/)[0]);
  if (!values.length) fail(`${e.name}: enum has no values.`);
  if (new Set(values).size !== values.length) fail(`${e.name}: duplicate enum value.`);
}
ok(`Parsed ${models.length} models and ${enums.length} enums from schema.prisma`);
ok('Model field types and enum declarations checked');

const lockPath = path.join(migrationsPath, 'migration_lock.toml');
const lock = fs.existsSync(lockPath) ? fs.readFileSync(lockPath, 'utf8') : '';
if (!/provider\s*=\s*"postgresql"/.test(lock)) fail('migration_lock.toml must declare provider = "postgresql".');
else ok('Migration provider lock is PostgreSQL');

const migrationDirs = fs.readdirSync(migrationsPath, { withFileTypes: true }).filter((x) => x.isDirectory()).map((x) => x.name).sort();
if (!migrationDirs.length) fail('No active migration directories found.');
const seenPrefixes = new Map();
for (const dir of migrationDirs) {
  if (!/^\d{14}_[a-z0-9_]+$/.test(dir)) fail(`Invalid migration directory name: ${dir}`);
  const prefix = dir.slice(0, 14);
  if (seenPrefixes.has(prefix)) warn(`Duplicate migration timestamp ${prefix}: ${seenPrefixes.get(prefix)} and ${dir}; confirm lexical ordering is intentional.`);
  else seenPrefixes.set(prefix, dir);
  const sqlPath = path.join(migrationsPath, dir, 'migration.sql');
  if (!fs.existsSync(sqlPath)) fail(`${dir}: migration.sql is missing.`);
  else if (!fs.readFileSync(sqlPath, 'utf8').trim()) fail(`${dir}: migration.sql is empty.`);
}
ok(`Checked ${migrationDirs.length} active migration directories`);

if (baselinePath) {
  if (!fs.existsSync(baselinePath)) fail(`Baseline SQL not found: ${baselinePath}`);
  else {
    const sql = fs.readFileSync(baselinePath, 'utf8');
    const createdTables = new Set([...sql.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?"([^"]+)"/gi)].map((m) => m[1]));
    const createdEnums = new Set([...sql.matchAll(/CREATE\s+TYPE\s+"([^"]+)"\s+AS\s+ENUM/gi)].map((m) => m[1]));
    for (const model of models) if (!createdTables.has(model.name)) fail(`Baseline SQL does not create model table "${model.name}".`);
    for (const e of enums) if (!createdEnums.has(e.name)) fail(`Baseline SQL does not create enum type "${e.name}".`);
    for (const table of createdTables) if (!modelNames.has(table)) warn(`Baseline SQL creates table "${table}" not declared as a Prisma model (possible implicit relation table).`);
    for (const type of createdEnums) if (!enumNames.has(type)) fail(`Baseline SQL creates enum "${type}" absent from schema.prisma.`);
    if (!/CREATE\s+TABLE/i.test(sql) || !/CREATE\s+TYPE/i.test(sql)) fail('Baseline SQL appears incomplete: CREATE TABLE or CREATE TYPE is absent.');
    if (!errors.length) ok(`Baseline SQL covers ${models.length} model tables and ${enums.length} enum types`);
  }
}

for (const message of warnings) console.warn(`WARN ${message}`);
for (const message of errors) console.error(`FAIL ${message}`);
console.log(`\nSchema integrity: ${errors.length ? 'FAIL' : 'PASS'} | ${warnings.length} warning(s)`);
process.exit(errors.length ? 1 : 0);
