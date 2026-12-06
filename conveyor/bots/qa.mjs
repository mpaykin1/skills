import { createHash } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, webkit, devices } from '../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/node_modules/playwright-core/index.mjs';
import {prepareGameplayPlan} from './qa-contracts.mjs';

const gameURL = 'http://conveyor.test/';
const profiles = [
  { name: 'chromium-390x844', engine: chromium, options: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  { name: 'chromium-360x640', engine: chromium, options: { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true } },
  { name: 'chromium-1280x720', engine: chromium, options: { viewport: { width: 1280, height: 720 } } },
  { name: 'webkit-iphone', engine: webkit, options: devices['iPhone 13'] },
];

async function checkProfile(profile, html) {
  const errors = [];
  let browser;
  try {
    const isChromium = profile.engine === chromium;
    const executablePath = isChromium ? process.env.CONVEYOR_CHROMIUM : undefined;
    const args = isChromium ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [];
    browser = await profile.engine.launch({ executablePath, args, timeout: 15000 });
  } catch (error) {
    return { profile: profile.name, errors, blocked: error.message };
  }
  try {
    const page = await browser.newPage({ ...profile.options, serviceWorkers: 'block' });
    page.setDefaultTimeout(10000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.routeWebSocket('**/*', socket => {
      errors.push('Внешний WebSocket: ' + socket.url());
      socket.close();
    });
    await page.route('**/*', async route => {
      if (route.request().isNavigationRequest() && route.request().url() === gameURL) {
        await route.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
      } else {
        errors.push('Внешний запрос: ' + route.request().url());
        await route.abort();
      }
    });
    if (profile.engine === webkit) {
      await page.addInitScript(() => {
        for (const name of ['t', 'P', 'g', 'W', 'H']) {
          Object.defineProperty(window, name, { value: Symbol.for(name), writable: true });
        }
      });
    }
    await page.goto(gameURL, { waitUntil: 'domcontentloaded', timeout: 45000 });
    const screen = await page.waitForFunction(async () => {
      await new Promise(resolve => requestAnimationFrame(resolve));
      const doc = document.documentElement;
      const before = [scrollX, scrollY];
      scrollTo(100, 100);
      const after = [scrollX, scrollY];
      scrollTo(...before);
      return {
        documentOverflow: doc.scrollWidth > doc.clientWidth + 1 || doc.scrollHeight > doc.clientHeight + 1,
        moved: before.some((value, index) => value !== after[index]),
        overwrittenGlobals: ['t', 'P', 'g', 'W', 'H'].filter(name => window[name] !== Symbol.for(name)),
      };
    }, undefined, { polling: 100, timeout: 30000 });
    const scroll = await screen.jsonValue();
    if (scroll.documentOverflow || scroll.moved) errors.push('Игровая страница выходит за границы экрана или прокручивается');
    if (profile.engine === webkit && scroll.overwrittenGlobals.length) {
      errors.push('Игра перезаписала занятые имена: ' + scroll.overwrittenGlobals.join(', '));
    }
  } catch (error) {
    errors.push(error.message);
  } finally {
    await browser.close();
  }
  return { profile: profile.name, errors };
}

export async function preflight({ baseline, candidate, selectedProfiles = profiles, contracts }) {
  const [original, html] = await Promise.all([readFile(baseline), readFile(candidate)]);
  const checks = [];
  for (const profile of selectedProfiles) checks.push(await checkProfile(profile, html));
  const bytes = { baseline: original.length, candidate: html.length };
  const candidateSha256 = createHash('sha256').update(html).digest('hex');
  let gameplay;
  if (contracts !== undefined) {
    try { gameplay = {plan: await prepareGameplayPlan(contracts, candidateSha256)}; }
    catch (error) { gameplay = {blocked: error.message}; }
  }
  const errors = bytes.candidate > bytes.baseline ? ['HTML больше исходной версии'] : [];
  const failed = errors.length || checks.some(check => check.errors.length);
  const blocked = checks.some(check => check.blocked) || Boolean(gameplay?.blocked);
  return {
    schema: 'conveyor-qa/1',
    status: failed ? 'fail' : blocked ? 'blocked' : 'pending',
    baselineSha256: createHash('sha256').update(original).digest('hex'),
    candidateSha256,
    ...(gameplay ? {gameplay} : {}),
    bytes,
    errors,
    checks,
    pending: ['Игровые сценарии и доказательства META Game Precision Guard'],
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [baseline, candidate, output, mode] = process.argv.slice(2);
  if (!baseline || !candidate || !output || (mode && mode !== '--chromium-only')) {
    throw new Error('Usage: node qa.mjs BASELINE.html CANDIDATE.html OUTPUT.json [--chromium-only]');
  }
  const selectedProfiles = mode ? profiles.filter(profile => profile.engine === chromium) : profiles;
  const report = await preflight({ baseline, candidate, selectedProfiles });
  if (mode) report.pending.push('WebKit iPhone');
  const temporary = output + '.' + process.pid + '.tmp';
  await writeFile(temporary, JSON.stringify(report, null, 2) + '\n');
  await rename(temporary, output);
  process.exitCode = { fail: 1, blocked: 2, pending: 3 }[report.status];
}
