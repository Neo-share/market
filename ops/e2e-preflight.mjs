#!/usr/bin/env node
/**
 * E2E 跑前环境自检：Node 版本、Playwright Chromium 是否已下载。
 * 带 --ensure-browsers 时仅在缺失浏览器时执行 install（已就绪则跳过，避免每次全量安装）。
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')

function readRootEnginesNode() {
  const pkgPath = path.join(root, 'package.json')
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
  const spec = pkg.engines?.node
  if (!spec || typeof spec !== 'string') return 20
  const m = spec.match(/>=\s*(\d+)/)
  if (m) return Number.parseInt(m[1], 10)
  const n = Number.parseInt(spec.split('.')[0], 10)
  return Number.isFinite(n) ? n : 20
}

function checkNode() {
  const needMajor = readRootEnginesNode()
  const major = Number.parseInt(process.versions.node.split('.')[0], 10)
  if (major < needMajor) {
    console.error(`[e2e-preflight] Node 版本过低：当前 ${process.version}，需要 >= ${needMajor}`)
    process.exit(1)
  }
}

function loadPlaywrightChromium() {
  const hoisted = path.join(root, 'node_modules/@playwright/test/index.js')
  if (!fs.existsSync(hoisted)) {
    throw new Error('未找到 @playwright/test，请先在仓库根目录执行 pnpm install')
  }
  const real = fs.realpathSync(hoisted)
  const req = createRequire(real)
  return req('playwright').chromium
}

function chromiumExecutablePath() {
  return loadPlaywrightChromium().executablePath()
}

/**
 * 在沙箱/Rosetta 等上下文下，Playwright 可能将本机识别为 x64，
 * 但缓存中仅存在 arm64（或反之），这里做一次同版本目录的架构兜底。
 */
function resolveDarwinAlternativeExecutable(exePath) {
  if (process.platform !== 'darwin') return null
  if (exePath.includes('chrome-mac-x64')) {
    const alt = exePath.replace('chrome-mac-x64', 'chrome-mac-arm64')
    return fs.existsSync(alt) ? alt : null
  }
  if (exePath.includes('chrome-mac-arm64')) {
    const alt = exePath.replace('chrome-mac-arm64', 'chrome-mac-x64')
    return fs.existsSync(alt) ? alt : null
  }
  return null
}

/** Cursor / 沙箱可能把浏览器目录指到临时路径；若当前路径不存在，尝试本机默认缓存（与 `playwright install` 一致） */
function userDefaultMsPlaywrightRoot() {
  const home = os.homedir()
  if (!home) return null
  if (process.platform === 'darwin') {
    return path.join(home, 'Library/Caches/ms-playwright')
  }
  if (process.platform === 'win32') {
    const local = process.env.LOCALAPPDATA
    return local ? path.join(local, 'ms-playwright') : null
  }
  return path.join(home, '.cache', 'ms-playwright')
}

function tryUseUserPlaywrightBrowsersCache() {
  const root = userDefaultMsPlaywrightRoot()
  if (!root || !fs.existsSync(root)) return false
  const entries = fs.readdirSync(root)
  if (!entries.some((e) => e.startsWith('chromium-'))) return false
  process.env.PLAYWRIGHT_BROWSERS_PATH = root
  return true
}

function runInstallChromium() {
  const result = spawnSync('pnpm', ['exec', 'playwright', 'install', 'chromium'], {
    cwd: root,
    stdio: 'inherit',
    env: process.env,
    shell: process.platform === 'win32',
  })
  if (result.error) {
    console.error('[e2e-preflight] 执行 playwright install 失败:', result.error.message)
    process.exit(1)
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

/** 沙箱可能注入指向空目录的 PLAYWRIGHT_BROWSERS_PATH，需在首次加载 playwright 前清理 */
function sanitizePlaywrightBrowsersPath() {
  const p = process.env.PLAYWRIGHT_BROWSERS_PATH
  if (p && p.includes('cursor-sandbox-cache')) {
    delete process.env.PLAYWRIGHT_BROWSERS_PATH
  }
}

function main() {
  const ensure = process.argv.includes('--ensure-browsers')

  checkNode()
  sanitizePlaywrightBrowsersPath()
  if (!process.env.PLAYWRIGHT_BROWSERS_PATH) {
    if (tryUseUserPlaywrightBrowsersCache()) {
      console.log(
        `[e2e-preflight] 使用本机 Playwright 缓存：${process.env.PLAYWRIGHT_BROWSERS_PATH}`,
      )
    }
  }

  let exePath
  try {
    exePath = chromiumExecutablePath()
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error(`[e2e-preflight] ${msg}`)
    process.exit(1)
  }

  if (!fs.existsSync(exePath)) {
    const alt = resolveDarwinAlternativeExecutable(exePath)
    if (alt) {
      exePath = alt
      console.warn(
        `[e2e-preflight] 检测到 Chromium 架构目录不一致，改用已安装可执行文件：\n  ${exePath}`,
      )
    }
  }

  if (!fs.existsSync(exePath)) {
    console.error(`[e2e-preflight] 未检测到 Playwright Chromium：\n  ${exePath}`)
    if (!ensure) {
      console.error('[e2e-preflight] 可执行：pnpm test:e2e:install')
      console.error('或执行：pnpm test:e2e:preflight --ensure-browsers')
      process.exit(1)
    }
    console.error('[e2e-preflight] 正在安装 Chromium（仅缺失时下载）…')
    runInstallChromium()
    let again = chromiumExecutablePath()
    if (!fs.existsSync(again)) {
      const altAgain = resolveDarwinAlternativeExecutable(again)
      if (altAgain) {
        again = altAgain
      }
    }
    if (!fs.existsSync(again)) {
      console.error(
        '[e2e-preflight] 安装后仍未找到 Chromium，请检查磁盘权限与 PLAYWRIGHT_BROWSERS_PATH',
      )
      process.exit(1)
    }
    exePath = again
  }

  if (process.env.CI || process.argv.includes('--verbose')) {
    console.log(`[e2e-preflight] OK  Node ${process.version}  Chromium: ${exePath}`)
  } else {
    console.log(`[e2e-preflight] OK  Node ${process.version}  Chromium 已就绪`)
  }
}

main()
