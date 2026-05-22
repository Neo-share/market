import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { type ReporterDescription, chromium, defineConfig, devices } from '@playwright/test'

/**
 * Agent / 沙箱可能未设置本机浏览器缓存；与 `ops/e2e-preflight.mjs` 对齐，避免 `playwright test`
 * 子进程仍指向空临时目录而重复下载 Chromium。
 */
function ensureUserPlaywrightBrowsersPath() {
  const p = process.env.PLAYWRIGHT_BROWSERS_PATH
  if (p?.includes('cursor-sandbox-cache')) {
    delete process.env.PLAYWRIGHT_BROWSERS_PATH
  }
  if (process.env.PLAYWRIGHT_BROWSERS_PATH) return
  const home = os.homedir()
  if (!home) return
  let root: string | null = null
  if (process.platform === 'darwin') {
    root = path.join(home, 'Library/Caches/ms-playwright')
  } else if (process.platform === 'win32') {
    const local = process.env.LOCALAPPDATA
    root = local ? path.join(local, 'ms-playwright') : null
  } else {
    root = path.join(home, '.cache', 'ms-playwright')
  }
  if (!root || !fs.existsSync(root)) return
  try {
    const hasChromium = fs.readdirSync(root).some((e) => e.startsWith('chromium-'))
    if (hasChromium) process.env.PLAYWRIGHT_BROWSERS_PATH = root
  } catch {
    /* ignore */
  }
}

ensureUserPlaywrightBrowsersPath()

function resolveChromiumExecutablePath() {
  const preferred = chromium.executablePath()
  if (fs.existsSync(preferred)) return preferred
  if (process.platform === 'darwin') {
    if (preferred.includes('chrome-mac-x64')) {
      const alt = preferred.replace('chrome-mac-x64', 'chrome-mac-arm64')
      if (fs.existsSync(alt)) return alt
    }
    if (preferred.includes('chrome-mac-arm64')) {
      const alt = preferred.replace('chrome-mac-arm64', 'chrome-mac-x64')
      if (fs.existsSync(alt)) return alt
    }
  }
  return preferred
}

const chromiumExecutablePath = resolveChromiumExecutablePath()

type RuntimeEnv = Record<string, string | undefined>
const runtimeEnv = (globalThis as { process?: { env?: RuntimeEnv } }).process?.env ?? {}

const baseURL = runtimeEnv.E2E_BASE_URL ?? 'http://127.0.0.1:3000'
const apiBaseURL = runtimeEnv.E2E_API_BASE_URL ?? 'http://127.0.0.1:3001'

const reporters: ReporterDescription[] = [['list'], ['html', { open: 'never' }]]
if (runtimeEnv.CI) {
  reporters.push(['junit', { outputFile: 'test-results/e2e-junit.xml' }])
}

export default defineConfig({
  testDir: './tests/e2e',
  snapshotDir: './__screenshots__',
  timeout: 30_000,
  expect: {
    timeout: 10_000,
    toHaveScreenshot: {
      // 视觉差异超 2% 自动报红
      maxDiffPixelRatio: 0.02,
    },
  },
  fullyParallel: true,
  retries: runtimeEnv.CI ? 2 : 0,
  reporter: reporters,
  metadata: {
    apiBaseURL,
  },
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    launchOptions: {
      executablePath: chromiumExecutablePath,
    },
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'tablet',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 768, height: 1024 },
      },
    },
    {
      name: 'mobile',
      use: {
        ...devices['Pixel 5'],
        viewport: { width: 375, height: 812 },
      },
    },
  ],
})
