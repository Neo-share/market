#!/usr/bin/env node

import { execSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'

const DOMAIN_PREFIX = {
  web: ['apps/web/'],
  api: ['apps/api/'],
  worker: ['apps/worker/'],
  contract: ['packages/'],
}

const ALWAYS_ALLOWED_PREFIX = ['agents/', 'docs/', 'ops/', '.github/workflows/']
const ALWAYS_ALLOWED_FILES = new Set([
  'AGENTS.md',
  'ARCHITECTURE.md',
  'package.json',
  'pnpm-lock.yaml',
])

function parseArgs(argv) {
  const out = {
    base: 'origin/main',
    head: 'HEAD',
    githubOutput: false,
  }

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--github-output') out.githubOutput = true
    if (arg.startsWith('--base=')) out.base = arg.slice('--base='.length)
    if (arg.startsWith('--head=')) out.head = arg.slice('--head='.length)
    if (arg === '--base' && argv[i + 1]) out.base = argv[i + 1]
    if (arg === '--head' && argv[i + 1]) out.head = argv[i + 1]
  }

  return out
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
  let refCompareError = null

  try {
    refFiles = runFileListCommand(
      `git diff --name-only --diff-filter=ACMR "${base}...${head}" 2>/dev/null`,
    )
  } catch (error) {
    refCompareError = error
  }

  const stagedFiles = runFileListCommand('git diff --name-only --cached --diff-filter=ACMR')
  const unstagedFiles = runFileListCommand('git diff --name-only --diff-filter=ACMR')
  const untrackedFiles = runFileListCommand('git ls-files --others --exclude-standard')

  return {
    files: [...new Set([...refFiles, ...stagedFiles, ...unstagedFiles, ...untrackedFiles])],
    refCompareError,
  }
}

function classifyScope(files) {
  const domains = new Set()
  let hasUnknownFiles = false

  for (const file of files) {
    if (ALWAYS_ALLOWED_FILES.has(file)) continue
    if (ALWAYS_ALLOWED_PREFIX.some((prefix) => file.startsWith(prefix))) continue

    let matched = false
    for (const [domain, prefixes] of Object.entries(DOMAIN_PREFIX)) {
      if (prefixes.some((prefix) => file.startsWith(prefix))) {
        domains.add(domain)
        matched = true
      }
    }

    if (!matched) hasUnknownFiles = true
  }

  if (hasUnknownFiles) {
    return {
      scope: 'all',
      reason: '检测到未归属目录改动，回退为 all',
    }
  }

  if (domains.size === 0) {
    return {
      scope: 'all',
      reason: '仅元信息目录改动，使用 all',
    }
  }

  if (domains.size === 1) {
    const [scope] = [...domains]
    return {
      scope,
      reason: `单域改动，使用 ${scope}`,
    }
  }

  return {
    scope: 'all',
    reason: `跨域改动（${[...domains].join(', ')}），使用 all`,
  }
}

function writeGithubOutput(scope, reason) {
  const outputPath = process.env.GITHUB_OUTPUT
  if (!outputPath) return
  const safeReason = reason.replace(/\r?\n/g, ' ')
  appendFileSync(outputPath, `scope=${scope}\nreason=${safeReason}\n`)
}

function main() {
  const { base, head, githubOutput } = parseArgs(process.argv.slice(2))

  const { files, refCompareError } = getChangedFiles(base, head)
  const result = classifyScope(files)
  if (refCompareError) {
    result.reason = `${result.reason}（base/head 比较失败，已按本地工作区改动严格判定）`
  }
  if (githubOutput) writeGithubOutput(result.scope, result.reason)
  console.log(JSON.stringify(result))
}

main()
