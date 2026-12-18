/**
 * Lint ratchet for the library — keeps a CI lint gate viable on a red baseline.
 *
 * The library carries a documented baseline of pre-existing lint problems
 * (judgment rules such as no-explicit-any / no-prototype-builtins, plus the
 * deliberate OnPush-bridge `Eager` markers). This script lints the SAME scope
 * as `npm run lint-lib` (projects/angular-mydatepicker/src) and fails ONLY when
 * a problem is NEWER than the committed baseline (scripts/lint-baseline.json):
 *
 *   - a (file, rule) pair that is not present in the baseline, or
 *   - a (file, rule) count that increased versus the baseline.
 *
 * Existing debt is grandfathered; reducing debt is always allowed (counts may
 * drop). To intentionally re-baseline — e.g. after the Phase 3a OnPush cycle
 * clears the `prefer-on-push-component-change-detection` markers — run:
 *
 *   npm run lint-ratchet:update    (then commit the updated lint-baseline.json)
 *
 * Phase 0 of ~/.opencode/plan/phase-0-ci-lint-gates.md
 */
const fs = require('fs');
const path = require('path');
const { ESLint } = require('eslint');

const REPO_ROOT = path.resolve(__dirname, '..');

// Matches the `lint-lib` (ng lint AngularMyDatePicker) lintFilePatterns:
//   projects/angular-mydatepicker/src/**/*.ts  +  **/*.html
// Linting the directory expands to exactly that set (verified: 63 files).
const LINT_SCOPE = ['projects/angular-mydatepicker/src'];

const BASELINE_PATH = path.join(__dirname, 'lint-baseline.json');

function total(problems) {
  return Object.values(problems).reduce(
    (sum, rules) => sum + Object.values(rules).reduce((s, c) => s + c, 0), 0);
}

// Deterministic key order so the committed baseline diffs cleanly.
function sortProblems(problems) {
  const sorted = {};
  for (const file of Object.keys(problems).sort()) {
    sorted[file] = {};
    for (const rule of Object.keys(problems[file]).sort()) {
      sorted[file][rule] = problems[file][rule];
    }
  }
  return sorted;
}

async function collectProblems() {
  const eslint = new ESLint({ cwd: REPO_ROOT });
  const results = await eslint.lintFiles(LINT_SCOPE);
  const problems = {};
  for (const result of results) {
    const rel = path.relative(REPO_ROOT, result.filePath);
    for (const message of result.messages) {
      const rule = message.ruleId || '<fatal>';
      if (!problems[rel]) {
        problems[rel] = {};
      }
      problems[rel][rule] = (problems[rel][rule] || 0) + 1;
    }
  }
  return problems;
}

// A violation is any current (file, rule) count exceeding its baseline count
// (a missing baseline entry counts as 0, so new pairs are caught).
function compare(current, baseline) {
  const violations = [];
  for (const file of Object.keys(current)) {
    for (const rule of Object.keys(current[file])) {
      const count = current[file][rule];
      const base = (baseline[file] && baseline[file][rule]) || 0;
      if (count > base) {
        violations.push({ file, rule, base, count, delta: count - base });
      }
    }
  }
  return violations;
}

function writeBaseline(problems) {
  const doc = {
    generated: new Date().toISOString().slice(0, 10),
    scope: LINT_SCOPE.join(', '),
    total: total(problems),
    problems: sortProblems(problems)
  };
  fs.writeFileSync(BASELINE_PATH, JSON.stringify(doc, null, 2) + '\n');
}

async function main() {
  const update = process.argv.includes('--update');

  let current;
  try {
    current = await collectProblems();
  } catch (err) {
    console.error('lint-ratchet: eslint failed to run:');
    console.error(err && err.message ? err.message : err);
    process.exit(2);
  }

  if (update) {
    writeBaseline(current);
    console.log(`lint-ratchet: baseline written — ${total(current)} problems across ${Object.keys(current).length} files.`);
    console.log('Commit scripts/lint-baseline.json.');
    return;
  }

  if (!fs.existsSync(BASELINE_PATH)) {
    console.error('lint-ratchet: baseline not found at scripts/lint-baseline.json.');
    console.error('Create it with `npm run lint-ratchet:update`, then commit the file.');
    process.exit(2);
  }

  const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8')).problems || {};
  const violations = compare(current, baseline);

  if (violations.length === 0) {
    console.log(`lint-ratchet: OK — ${total(current)} problems, none new versus baseline (${total(baseline)}).`);
    return;
  }

  console.error(`lint-ratchet: FAILED — ${violations.length} new/increased problem(s) versus baseline:`);
  const byFile = {};
  for (const v of violations) {
    if (!byFile[v.file]) {
      byFile[v.file] = [];
    }
    byFile[v.file].push(v);
  }
  for (const file of Object.keys(byFile).sort()) {
    console.error(`  ${file}`);
    for (const v of byFile[file]) {
      console.error(`      ${v.rule}: ${v.base} -> ${v.count} (+${v.delta})`);
    }
  }
  console.error('');
  console.error('Fix the new lint problems, or — if this is an intentional debt change —');
  console.error('run `npm run lint-ratchet:update` and commit the updated baseline.');
  process.exit(1);
}

main();