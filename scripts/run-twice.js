// Runs the full suite twice in a row and saves the evidence of both runs into the runs folder.
// The application state is not touched between the runs.
const { execSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const projectRoot = path.join(__dirname, '..');
const resultsDir = path.join(projectRoot, 'allure-results');
const runsDir = path.join(projectRoot, 'runs');

function removeDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  fs.cpSync(from, to, { recursive: true });
}

function runSuite(runDir) {
  removeDir(resultsDir);
  fs.mkdirSync(runDir, { recursive: true });
  const startedAt = new Date();
  console.log(`Run started at ${startedAt.toISOString()}`);

  let consoleOutput = '';
  let exitCode = 0;
  try {
    consoleOutput = execSync('npx playwright test', {
      cwd: projectRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, FORCE_COLOR: '0' }
    });
  } catch (error) {
    consoleOutput = `${error.stdout ?? ''}${error.stderr ?? ''}`;
    exitCode = error.status ?? 1;
  }

  const finishedAt = new Date();
  fs.writeFileSync(path.join(runDir, 'console.log'), consoleOutput, 'utf8');
  copyDir(resultsDir, path.join(runDir, 'allure-results'));
  fs.writeFileSync(
    path.join(runDir, 'run.json'),
    JSON.stringify({ command: 'npx playwright test', startedAt: startedAt.toISOString(), finishedAt: finishedAt.toISOString(), exitCode }, null, 2),
    'utf8'
  );
  console.log(`Run finished at ${finishedAt.toISOString()} with exit code ${exitCode}`);
  console.log(consoleOutput.split('\n').filter((line) => /passed|failed|skipped|flaky/.test(line)).join('\n'));
  return exitCode;
}

removeDir(runsDir);
const exitCodes = [runSuite(path.join(runsDir, 'run-1')), runSuite(path.join(runsDir, 'run-2'))];
process.exit(exitCodes.every((code) => code === 0) ? 0 : 1);
