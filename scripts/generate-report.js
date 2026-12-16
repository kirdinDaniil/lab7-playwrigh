// Builds the Allure Classic report from a results folder into an HTML report.
// Usage: node scripts/generate-report.js [results folder] [report folder]
// The Google Analytics script that Allure adds by default is switched off.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const projectRoot = path.join(__dirname, '..');
const [resultsFolder = 'allure-results', reportFolder = 'allure-report'] = process.argv.slice(2);
// Service labels of the reporter that would only clutter the test page.
const HIDDEN_LABELS = ['titlePath', '_fallbackTestCaseId', 'thread', 'host'];

function copyWithoutServiceLabels(from, to) {
  fs.cpSync(from, to, { recursive: true });
  for (const file of fs.readdirSync(to)) {
    if (!file.endsWith('-result.json')) {
      continue;
    }
    const resultPath = path.join(to, file);
    const result = JSON.parse(fs.readFileSync(resultPath, 'utf8'));
    result.labels = (result.labels ?? []).filter((label) => !HIDDEN_LABELS.includes(label.name));
    fs.writeFileSync(resultPath, JSON.stringify(result), 'utf8');
  }
}

const cleanResults = fs.mkdtempSync(path.join(os.tmpdir(), 'allure-results-'));
copyWithoutServiceLabels(path.join(projectRoot, resultsFolder), cleanResults);
fs.rmSync(path.join(projectRoot, reportFolder), { recursive: true, force: true });
process.env.ALLURE_NO_ANALYTICS = 'true';

try {
  execFileSync(
    `npx allure classic "${cleanResults}" --output "${reportFolder}" --name "Juice Shop UI tests" --report-language ru`,
    { cwd: projectRoot, stdio: 'inherit', shell: true }
  );
} finally {
  fs.rmSync(cleanResults, { recursive: true, force: true });
}
