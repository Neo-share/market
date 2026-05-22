import { Callout, Divider, H1, H2, Row, Stack, Text, useHostTheme } from 'cursor/canvas'

/* ── 泳道定义 ── */
const LANE_DEFS = [
  { label: 'Overseer', sub: '人类编排者' },
  { label: '主窗口 Agent', sub: 'shared + db' },
  { label: '后端 Agent', sub: 'api + worker' },
  { label: '前端 Agent', sub: 'web' },
]

/* ── 步骤数据 ── */
type Step = {
  type: 'phase' | 'msg' | 'self'
  label: string
  sub?: string
  from?: number
  to?: number
  lane?: number
  dashed?: boolean
}

const STEPS: Step[] = [
  // ① 准备阶段
  { type: 'phase', label: '① 准备阶段' },
  {
    type: 'msg',
    from: 0,
    to: 1,
    label: '填写类型 2 · 窗口分工登记表',
    sub: '确认 worktree 路径与分支命名规则',
  },
  {
    type: 'self',
    lane: 0,
    label: 'git worktree add 创建后端/前端 worktree\ngit worktree list 确认',
  },

  // ② 主窗口阶段
  { type: 'phase', label: '② 主窗口（packages/shared + packages/db）' },
  { type: 'msg', from: 0, to: 1, label: '粘贴主窗口开场白 + 需求摘要' },
  { type: 'self', lane: 1, label: '阅读 AGENTS.md\n实现 packages/shared Zod schema / 常量' },
  { type: 'self', lane: 1, label: '实现 packages/db Prisma schema\n执行 pnpm db:push / migrate' },
  { type: 'self', lane: 1, label: 'pnpm typecheck 通过' },
  {
    type: 'msg',
    from: 1,
    to: 0,
    label: '输出交接块（附录 A）',
    sub: '分支 · 改动路径 · 依赖类型 / 路由 · 风险',
    dashed: true,
  },

  // ③ 后端阶段
  { type: 'phase', label: '③ 后端窗口（apps/api + apps/worker）' },
  { type: 'msg', from: 0, to: 2, label: '解锁后端窗口：粘贴开场白 + 交接块' },
  { type: 'self', lane: 2, label: '阅读 AGENTS.md + backend.mdc\nimport @repo/shared 最新类型' },
  { type: 'self', lane: 2, label: '实现 apps/api tRPC router\n实现 apps/worker 队列消费逻辑' },
  { type: 'self', lane: 2, label: 'pnpm typecheck 通过' },
  { type: 'msg', from: 2, to: 0, label: '输出交接块（附录 A）', dashed: true },

  // ④ 前端阶段
  { type: 'phase', label: '④ 前端窗口（apps/web）' },
  { type: 'msg', from: 0, to: 3, label: '解锁前端窗口：粘贴开场白 + 交接块' },
  {
    type: 'self',
    lane: 3,
    label: '阅读 AGENTS.md + frontend.mdc\n通过 @/lib/trpc 调用 tRPC（禁止裸 fetch）',
  },
  { type: 'self', lane: 3, label: '实现 apps/web 页面与组件\n对照验收条件自测' },
  { type: 'msg', from: 3, to: 0, label: '完成确认', dashed: true },

  // ⑤ 合并回收
  { type: 'phase', label: '⑤ 合并回收（类型 2 · worktree）' },
  { type: 'self', lane: 0, label: 'git merge feature/*-api → pnpm typecheck' },
  { type: 'self', lane: 0, label: 'git merge feature/*-web → pnpm typecheck' },
  { type: 'self', lane: 0, label: 'git worktree remove 清理 worktree\npnpm test → 合并到 main' },
]

/* ── 布局常量 ── */
const LANE_X = [80, 280, 490, 700]
/** 右泳道 self 文案从 x≈782 起，须预留宽度；过窄会 clip 且 Flex 子项默认 min-width:auto 会导致无法横滚 */
const SVG_W = 1160
const HDR_H = 72
const MSG_H = 50
const SELF_H = 46
const PHASE_H = 28
const GAP = 4

/* ── 布局计算 ── */
type LayoutStep = Step & { y: number; phaseIdx: number }

function buildLayout(): LayoutStep[] {
  let y = HDR_H + 16
  let phaseIdx = -1
  return STEPS.map((s) => {
    if (s.type === 'phase') phaseIdx++
    const item: LayoutStep = { ...s, y, phaseIdx }
    y += (s.type === 'phase' ? PHASE_H : s.type === 'self' ? SELF_H : MSG_H) + GAP
    return item
  })
}

/* ── 箭头 ── */
function Arrow({
  x1,
  y1,
  x2,
  y2,
  dashed,
  color,
}: {
  x1: number
  y1: number
  x2: number
  y2: number
  dashed?: boolean
  color: string
}) {
  const goRight = x2 > x1
  const a = 6
  const pts = goRight
    ? `${x2},${y2} ${x2 - a},${y2 - a / 2} ${x2 - a},${y2 + a / 2}`
    : `${x2},${y2} ${x2 + a},${y2 - a / 2} ${x2 + a},${y2 + a / 2}`
  return (
    <g>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth={dashed ? 1.2 : 1.5}
        strokeDasharray={dashed ? '5 3' : undefined}
      />
      <polygon points={pts} fill={color} />
    </g>
  )
}

/* ── 主 SVG ── */
function SwimlaneSequenceSVG() {
  const t = useHostTheme()
  const steps = buildLayout()
  const totalH = (steps[steps.length - 1]?.y ?? 0) + 60

  const phaseAlpha = ['0.05', '0.03', '0.05', '0.03', '0.05']

  /* minWidth:0 — 在 Stack/Flex 父级里允许本容器窄于子 SVG，overflow-x 才能生效 */
  return (
    <div
      style={{
        width: '100%',
        minWidth: 0,
        overflowX: 'auto',
        overflowY: 'visible',
        WebkitOverflowScrolling: 'touch',
      }}
    >
      <svg
        viewBox={`0 0 ${SVG_W} ${totalH}`}
        preserveAspectRatio="xMinYMin meet"
        style={{ minWidth: SVG_W, width: SVG_W, height: 'auto', display: 'block' }}
      >
        {/* 底层背景 */}
        <rect x={0} y={0} width={SVG_W} height={totalH} fill={t.bg.editor} />

        {/* 阶段背景带 */}
        {(() => {
          const bands: { y: number; h: number; idx: number }[] = []
          let cur: { y: number; idx: number } | null = null
          steps.forEach((s, i) => {
            if (s.type === 'phase') {
              if (cur) bands.push({ y: cur.y, h: s.y - cur.y, idx: cur.idx })
              cur = { y: s.y, idx: s.phaseIdx }
            }
            if (i === steps.length - 1 && cur) {
              bands.push({ y: cur.y, h: totalH - cur.y, idx: cur.idx })
            }
          })
          return bands.map((pb, i) => (
            <rect
              key={i}
              x={0}
              y={pb.y}
              width={SVG_W}
              height={pb.h}
              fill={t.fill.primary}
              fillOpacity={Number(phaseAlpha[pb.idx % phaseAlpha.length])}
            />
          ))
        })()}

        {/* 泳道分隔虚线 */}
        {[0, 1, 2].map((i) => {
          const bx = Math.round((LANE_X[i] + LANE_X[i + 1]) / 2)
          return (
            <line
              key={i}
              x1={bx}
              y1={0}
              x2={bx}
              y2={totalH}
              stroke={t.stroke.tertiary}
              strokeWidth={0.5}
              strokeDasharray="4 4"
            />
          )
        })}

        {/* 生命线 */}
        {LANE_X.map((lx, i) => (
          <line
            key={i}
            x1={lx}
            y1={HDR_H}
            x2={lx}
            y2={totalH - 16}
            stroke={t.stroke.secondary}
            strokeWidth={1}
            strokeDasharray="5 4"
          />
        ))}

        {/* 头部背景 */}
        <rect x={0} y={0} width={SVG_W} height={HDR_H} fill={t.fill.secondary} />
        <line x1={0} y1={HDR_H} x2={SVG_W} y2={HDR_H} stroke={t.stroke.primary} strokeWidth={1} />

        {/* 泳道头部标签 */}
        {LANE_DEFS.map((d, i) => {
          const lx = LANE_X[i]
          const isOverseer = i === 0
          return (
            <g key={i}>
              <rect
                x={lx - 58}
                y={10}
                width={116}
                height={HDR_H - 22}
                rx={4}
                fill={isOverseer ? t.accent.primary : t.bg.elevated}
              />
              <text
                x={lx}
                y={31}
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="700"
                fill={isOverseer ? t.text.onAccent : t.text.primary}
              >
                {d.label}
              </text>
              {d.sub && (
                <text
                  x={lx}
                  y={46}
                  textAnchor="middle"
                  fontSize="9"
                  fill={isOverseer ? t.text.onAccent : t.text.secondary}
                >
                  {d.sub}
                </text>
              )}
            </g>
          )
        })}

        {/* 步骤渲染 */}
        {(() => {
          const els: React.ReactNode[] = []
          steps.forEach((s, idx) => {
            const cy = s.y

            if (s.type === 'phase') {
              els.push(
                <g key={idx}>
                  <rect x={0} y={cy} width={SVG_W} height={PHASE_H} fill={t.fill.secondary} />
                  <line
                    x1={0}
                    y1={cy}
                    x2={SVG_W}
                    y2={cy}
                    stroke={t.stroke.secondary}
                    strokeWidth={0.5}
                  />
                  <text
                    x={14}
                    y={cy + PHASE_H / 2 + 4}
                    fontSize="10.5"
                    fontWeight="700"
                    fill={t.accent.primary}
                  >
                    {s.label}
                  </text>
                </g>,
              )
              return
            }

            if (s.type === 'self') {
              const lx = LANE_X[s.lane!]
              const bW = 54
              const bH = 24
              const top = cy + 8
              const bot = top + bH
              const lines = String(s.label).split('\n')
              els.push(
                <g key={idx}>
                  <polyline
                    points={`${lx},${top} ${lx + bW + 8},${top} ${lx + bW + 8},${bot} ${lx},${bot}`}
                    fill="none"
                    stroke={String(t.text.tertiary)}
                    strokeWidth="1.2"
                    strokeDasharray="3 2"
                  />
                  <polygon
                    points={`${lx},${bot} ${lx + 5},${bot - 4} ${lx + 5},${bot + 4}`}
                    fill={String(t.text.tertiary)}
                  />
                  {lines.map((ln, li) => (
                    <text
                      key={li}
                      x={lx + bW + 18}
                      y={cy + 16 + li * 13}
                      fontSize="8.5"
                      fill={String(t.text.secondary)}
                    >
                      {ln}
                    </text>
                  ))}
                </g>,
              )
              return
            }

            if (s.type === 'msg') {
              const fx = LANE_X[s.from!]
              const tx = LANE_X[s.to!]
              const goRight = tx > fx
              const ay = cy + MSG_H * 0.52
              const midX = Math.round((fx + tx) / 2)
              const lc = s.dashed ? String(t.text.tertiary) : String(t.text.primary)
              els.push(
                <g key={idx}>
                  <Arrow
                    x1={goRight ? fx + 6 : fx - 6}
                    y1={ay}
                    x2={goRight ? tx - 6 : tx + 6}
                    y2={ay}
                    dashed={s.dashed}
                    color={lc}
                  />
                  <text
                    x={midX}
                    y={cy + 14}
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight={s.dashed ? '400' : '600'}
                    fill={s.dashed ? String(t.text.secondary) : String(t.text.primary)}
                  >
                    {s.label}
                  </text>
                  {s.sub && (
                    <text
                      x={midX}
                      y={cy + 27}
                      textAnchor="middle"
                      fontSize="7.5"
                      fill={String(t.text.tertiary)}
                    >
                      {s.sub}
                    </text>
                  )}
                </g>,
              )
            }
          })
          return els
        })()}

        {/* 生命线终止符 X */}
        {LANE_X.map((lx, i) => {
          const ey = totalH - 16
          return (
            <g key={i}>
              <line
                x1={lx - 7}
                y1={ey - 6}
                x2={lx + 7}
                y2={ey + 6}
                stroke={String(t.stroke.secondary)}
                strokeWidth="1.5"
              />
              <line
                x1={lx + 7}
                y1={ey - 6}
                x2={lx - 7}
                y2={ey + 6}
                stroke={String(t.stroke.secondary)}
                strokeWidth="1.5"
              />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

/* ── 冲突高发区表格 ── */
function RiskTable() {
  const t = useHostTheme()
  const rows = [
    { file: 'packages/shared/schemas/*', owner: '主窗口', tip: '只有主窗口有写权限，其他窗口只读' },
    {
      file: 'apps/api/src/routers/index.ts',
      owner: '后端→主窗口',
      tip: '后端只写新增 router 文件，主窗口合并注册',
    },
    { file: 'packages/db/prisma/schema.prisma', owner: '主窗口', tip: '只有主窗口有写权限' },
    {
      file: 'pnpm-lock.yaml',
      owner: '主窗口',
      tip: '避免在 worktree 里 pnpm add；合并后主仓库重跑 install',
    },
  ]
  return (
    <div style={{ fontSize: 11 }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.6fr 0.8fr 2fr',
          gap: '4px 16px',
          fontWeight: 600,
          fontSize: 10.5,
          color: t.text.primary,
          paddingBottom: 5,
          borderBottom: `1px solid ${t.stroke.primary}`,
          marginBottom: 4,
        }}
      >
        <span>高风险文件</span>
        <span>写锁归属</span>
        <span>预防措施</span>
      </div>
      {rows.map((r, i) => (
        <div
          key={i}
          style={{
            display: 'grid',
            gridTemplateColumns: '1.6fr 0.8fr 2fr',
            gap: '4px 16px',
            padding: '4px 0',
            borderBottom: `1px solid ${t.stroke.tertiary}`,
          }}
        >
          <span style={{ fontFamily: 'monospace', fontSize: 10, color: t.text.primary }}>
            {r.file}
          </span>
          <span style={{ color: t.accent.primary, fontWeight: 600 }}>{r.owner}</span>
          <span style={{ color: t.text.tertiary }}>{r.tip}</span>
        </div>
      ))}
    </div>
  )
}

/* ── 根组件 ── */
export default function MultiAgentWorkflowDiagram() {
  const t = useHostTheme()
  return (
    <Stack gap={20}>
      <Stack gap={4}>
        <H1>多 Agent 分工与交接 — 泳道时序图</H1>
        <Text tone="secondary" size="small">
          来源：MULTI_AGENT_WORKFLOW.md · 类型 2（多 Agent 串行 · worktree）— shared+db → api+worker
          → web
        </Text>
      </Stack>

      <Callout tone="info" title="图上看起来是串行的，对吗？">
        <Text size="small" tone="secondary">
          对。本图对应文档中的「类型 2 · 多 Agent 串行」：依赖自下而上锁定接口（web 依赖已合并的
          tRPC / shared），Overseer 按阶段依次「解锁」主窗口 → 后端窗口 → 前端窗口。 文档另有「类型
          3 · 多 Agent 并行」：shared 冻结后前后端同时推进（前端 mock），与下图节奏不同。
        </Text>
      </Callout>

      {/* 图例 */}
      <Row gap={24} wrap>
        {[
          { dash: false, label: '指令 / 解锁（实线）' },
          { dash: true, label: '交接块 / 完成确认（虚线）' },
        ].map((it, i) => (
          <Row key={i} gap={8} align="center">
            <svg width="38" height="12" style={{ display: 'block' }}>
              <line
                x1="2"
                y1="6"
                x2="32"
                y2="6"
                stroke={String(it.dash ? t.text.tertiary : t.text.primary)}
                strokeWidth={it.dash ? 1.2 : 1.5}
                strokeDasharray={it.dash ? '4 2' : undefined}
              />
              <polygon
                points="32,6 26,3 26,9"
                fill={String(it.dash ? t.text.tertiary : t.text.primary)}
              />
            </svg>
            <Text size="small" tone="secondary">
              {it.label}
            </Text>
          </Row>
        ))}
      </Row>

      <SwimlaneSequenceSVG />

      <Divider />

      <Stack gap={8}>
        <H2>冲突高发区（类型 2 · worktree）</H2>
        <div style={{ width: '100%', minWidth: 0, overflowX: 'auto' }}>
          <RiskTable />
        </div>
      </Stack>

      <Stack gap={6}>
        <H2>Overseer 节奏速查（类型 2）</H2>
        <div style={{ fontSize: 10.5, color: t.text.secondary, lineHeight: 1.8 }}>
          {[
            '1. 填写类型 2 · 分工表，创建 worktree',
            '2. 主窗口：实现 shared + db → 输出交接块',
            '3. 解锁后端窗口：粘贴开场白 + 交接块 → 等待',
            '4. 后端完成 → 输出交接块',
            '5. 解锁前端窗口：粘贴开场白 + 交接块 → 等待',
            '6. 前端完成 → 执行类型 2 · 合并回收命令流程',
            '7. pnpm typecheck + pnpm test → 合并到 main',
          ].map((step, i) => (
            <div
              key={i}
              style={{
                padding: '3px 0',
                borderBottom: `1px solid ${t.stroke.tertiary}`,
                color: i === 0 ? t.text.primary : t.text.secondary,
              }}
            >
              {step}
            </div>
          ))}
        </div>
      </Stack>
    </Stack>
  )
}
