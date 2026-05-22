#!/usr/bin/env node

import { execSync } from 'node:child_process'

function parseArgs(argv) {
  const out = {
    scope: 'all',
    base: 'origin/main',
    head: 'HEAD',
  }
  for (const arg of argv) {
    if (arg.startsWith('--scope=')) out.scope = arg.slice('--scope='.length)
    if (arg.startsWith('--base=')) out.base = arg.slice('--base='.length)
    if (arg.startsWith('--head=')) out.head = arg.slice('--head='.length)
  }
  return out
}

const SCOPE_PREFIX = {
  web: ['apps/web/'],
  api: ['apps/api/'],
  worker: ['apps/worker/'],
  backend: ['apps/api/', 'apps/worker/'],
  contract: ['packages/'],
  all: ['/'],
}

const ALWAYS_ALLOWED_PREFIX = ['agents/', 'docs/', 'ops/', '.github/workflows/']
const ALWAYS_ALLOWED_FILES = new Set([
  'AGENTS.md',
  'ARCHITECTURE.md',
  'package.json',
  'pnpm-lock.yaml',
])

function isAllowedFile(file, prefixes) {
  if (ALWAYS_ALLOWED_FILES.has(file)) return true
  if (ALWAYS_ALLOWED_PREFIX.some((prefix) => file.startsWith(prefix))) return true
  if (prefixes.includes('/')) return true
  return prefixes.some((prefix) => file.startsWith(prefix))
}

function runFileListCommand(command) {
  const raw = execSync(command, { encoding: 'utf8' }).trim()
  if (!raw) return []
  return raw
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
}

function getChangedFiles(base, head) {
  let refFiles = []
  try {
    refFiles = runFileListCommand(
      `git diff --name-only --diff-filter=ACMR "${base}...${head}" 2>/dev/null`,
    )
  } catch {
    // 无 origin/main 或尚无提交时，仅依赖工作区改动
  }
  const stagedFiles = runFileListCommand('git diff --name-only --cached --diff-filter=ACMR')
  const unstagedFiles = runFileListCommand('git diff --name-only --diff-filter=ACMR')
  const untrackedFiles = runFileListCommand('git ls-files --others --exclude-standard')
  return [...new Set([...refFiles, ...stagedFiles, ...unstagedFiles, ...untrackedFiles])]
}

function main() {
  const { scope, base, head } = parseArgs(process.argv.slice(2))
  const prefixes = SCOPE_PREFIX[scope]
  if (!prefixes) {
    console.error(`[agent-scope-check] 不支持的 scope: ${scope}`)
    console.error(`[agent-scope-check] 可选值: ${Object.keys(SCOPE_PREFIX).join(', ')}`)
    process.exit(2)
  }

  let files
  try {
    files = getChangedFiles(base, head)
  } catch (error) {
    console.error('[agent-scope-check] 获取改动文件失败，请确认 base/head 可比较。')
    if (error instanceof Error) console.error(error.message)
    process.exit(2)
  }

  if (files.length === 0) {
    console.log('[agent-scope-check] 未检测到改动文件，范围检查通过。')
    return
  }

  const violations = files.filter((file) => !isAllowedFile(file, prefixes))
  if (violations.length === 0) {
    console.log(
      `[agent-scope-check] 范围检查通过，scope=${scope}，文件数=${files.length}（base=${base}, head=${head}）`,
    )
    return
  }

  console.error(
    `[agent-scope-check] 检测到越界改动，scope=${scope}（base=${base}, head=${head}）：`,
  )
  for (const file of violations) console.error(` - ${file}`)
  process.exit(1)
}

main()
