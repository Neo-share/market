#!/usr/bin/env node
/**
 * S4 机械修验闭环：每轮先跑 Biome 可自动修复项，再跑 agent:gate。
 * 无法修复类型/测试失败时，须由 Agent 根据 gate 输出改代码后再次执行本脚本或 pnpm agent:gate。
 */
import { execSync } from 'node:child_process'

function parseArgs(argv) {
  let maxRounds = 3
  for (const arg of argv) {
    if (arg.startsWith('--max-rounds=')) {
      const n = Number.parseInt(arg.slice('--max-rounds='.length), 10)
      if (Number.isFinite(n) && n >= 1) maxRounds = n
    }
  }
  return { maxRounds }
}

function runStep(label, command) {
  console.error(`\n[agent-s4-mechanical-loop] ${label}`)
  execSync(command, { stdio: 'inherit' })
}

const { maxRounds } = parseArgs(process.argv.slice(2))

for (let round = 1; round <= maxRounds; round++) {
  console.error(`\n[agent-s4-mechanical-loop] round ${round}/${maxRounds}`)
  try {
    runStep('pnpm check (mechanical fix)', 'pnpm check')
  } catch {
    // Biome 在仍有不可自动修复问题时可能非 0；继续跑 gate 以收集完整信号
  }
  try {
    runStep('pnpm agent:gate', 'pnpm agent:gate')
    process.exit(0)
  } catch {
    if (round === maxRounds) {
      console.error('[agent-s4-mechanical-loop] gate 仍未通过，请由 Agent 按报错修复后重试。')
      process.exit(1)
    }
  }
}
