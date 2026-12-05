import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(scriptDir, '..');
const dbmlPath = path.join(backendRoot, '..', 'docs', 'database', 'SafeHer_Complete_Database_Schema.dbml');
const dbml = fs.readFileSync(dbmlPath, 'utf8');

const tables = new Map();
const tableRegex = /Table\s+([a-zA-Z0-9_]+)\s*\{([\s\S]*?)\n\}/g;
let match;
while ((match = tableRegex.exec(dbml))) {
  const [, tableName, body] = match;
  const columns = new Set();
  const primaryKeys = new Set();
  let inIndexes = false;
  for (const rawLine of body.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === 'indexes {' || line === 'indexes{') { inIndexes = true; continue; }
    if (inIndexes && line === '}') { inIndexes = false; continue; }
    if (inIndexes || !line || line.startsWith('//')) continue;
    const columnMatch = line.match(/^([a-zA-Z0-9_]+)\s+([a-zA-Z]+(?:\([^)]*\))?)(?:\s+\[([^\]]*)\])?/);
    if (!columnMatch) continue;
    const [, columnName, , attributes = ''] = columnMatch;
    columns.add(columnName);
    if (/(\bpk\b)/.test(attributes)) primaryKeys.add(columnName);
  }
  tables.set(tableName, { columns, primaryKeys });
}

const refs = [];
const refRegex = /^Ref:\s*([a-zA-Z0-9_]+)\.([a-zA-Z0-9_]+)\s+(-|>|<)\s+([a-zA-Z0-9_]+)\.([a-zA-Z0-9_]+)/gm;
while ((match = refRegex.exec(dbml))) {
  refs.push({ sourceTable: match[1], sourceColumn: match[2], targetTable: match[4], targetColumn: match[5] });
}

const modelRoot = path.join(backendRoot, 'src', 'database', 'models');
const modelFiles = [];
function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(fullPath);
    else if (entry.name.endsWith('.model.js')) modelFiles.push(fullPath);
  }
}
if (fs.existsSync(modelRoot)) walk(modelRoot);

const modelTableNames = new Map();
for (const filePath of modelFiles) {
  const content = fs.readFileSync(filePath, 'utf8');
  const tableMatch = content.match(/tableName:\s*'([^']+)'/);
  if (tableMatch) modelTableNames.set(tableMatch[1], filePath);
}

const registry = fs.readFileSync(path.join(backendRoot, 'src', 'database', 'model-registry.js'), 'utf8');
const associationRegistry = fs.readFileSync(path.join(backendRoot, 'src', 'database', 'association-registry.js'), 'utf8');
const issues = [];

for (const [tableName, table] of tables) {
  const modelPath = modelTableNames.get(tableName);
  if (!modelPath) {
    issues.push(`Missing model for table '${tableName}'`);
    continue;
  }
  if (!registry.includes(`init${tableName.split('_').map((part) => part[0].toUpperCase() + part.slice(1)).join('')}(`)) {
    issues.push(`Model '${tableName}' is not initialized in model-registry`);
  }
  const content = fs.readFileSync(modelPath, 'utf8');
  for (const columnName of table.columns) {
    if (!content.includes(`${columnName}: {`)) issues.push(`Table '${tableName}' missing model column '${columnName}'`);
  }
  for (const primaryKey of table.primaryKeys) {
    if (!content.includes(`${primaryKey}: {`)) issues.push(`Table '${tableName}' missing primary key '${primaryKey}'`);
  }
}

for (const ref of refs) {
  if (!tables.has(ref.sourceTable)) issues.push(`Relationship source table missing: ${ref.sourceTable}`);
  if (!tables.has(ref.targetTable)) issues.push(`Relationship target table missing: ${ref.targetTable}`);
  if (tables.get(ref.sourceTable)?.columns && !tables.get(ref.sourceTable).columns.has(ref.sourceColumn)) {
    issues.push(`Relationship source column missing: ${ref.sourceTable}.${ref.sourceColumn}`);
  }
  if (tables.get(ref.targetTable)?.columns && !tables.get(ref.targetTable).columns.has(ref.targetColumn)) {
    issues.push(`Relationship target column missing: ${ref.targetTable}.${ref.targetColumn}`);
  }
  if (!associationRegistry.includes(`foreignKey: '${ref.sourceColumn}'`)) {
    issues.push(`Association missing source foreign key: ${ref.sourceTable}.${ref.sourceColumn}`);
  }
}

for (const [tableName] of modelTableNames) {
  if (!tables.has(tableName)) issues.push(`Model '${tableName}' has no DBML table`);
}

const duplicateRegistrations = [...registry.matchAll(/init([A-Z][A-Za-z0-9]*)\(sequelize\)/g)];
const uniqueRegistrations = new Set(duplicateRegistrations.map((item) => item[1]));
if (uniqueRegistrations.size !== duplicateRegistrations.length) issues.push('Duplicate model registration detected');

console.log('SafeHer DBML Coverage Report');
console.log(`- DBML tables: ${tables.size}`);
console.log(`- DBML relationships: ${refs.length}`);
console.log(`- Sequelize model files: ${modelFiles.length}`);
console.log(`- Registered model initializers: ${uniqueRegistrations.size}`);
console.log(`- Association declarations: ${(associationRegistry.match(/\.belongsTo(?:Many)?\(/g) || []).length + (associationRegistry.match(/\.has(?:One|Many)\(/g) || []).length}`);

if (issues.length) {
  console.log(`- Issues: ${issues.length}`);
  for (const issue of issues.slice(0, 100)) console.log(`  ! ${issue}`);
  if (issues.length > 100) console.log(`  ! ... ${issues.length - 100} more issues`);
  process.exit(1);
}
console.log('- Status: PASS');
