import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { CommerceAnalysisPanel, CommerceDetailPanel, CommerceHeroPanel, CommerceReviewPanel, confidenceLabels } from './CommerceResultPanels'
import type { CommerceResultContext } from './commerceRunMachine'
import type { CommercePlatform, CommerceResult as CommerceResultData, HeroDirection } from './types'

type CopyState = { key: string; kind: 'success' | 'error'; message: string } | null

export type CommerceResultProps = {
  result: CommerceResultData
  project?: CommerceResultContext | null
  notice?: string
  onBack?: () => void
  onRerunDirection?: (direction: HeroDirection, index: number) => void
  rerunDisabled?: boolean
  rerunDisabledReason?: string
  onPrint?: () => void
}

const platformLabels: Record<CommercePlatform, string> = {
  ozon: 'Ozon',
  wildberries: 'Wildberries',
  douyin: '抖音',
  'taobao-tmall': '淘宝 / 天猫',
}

const tabs = [
  { id: 'hero', label: '主图' },
  { id: 'detail', label: '详情' },
  { id: 'analysis', label: '分析' },
  { id: 'review', label: '核对' },
] as const
type ResultTab = typeof tabs[number]['id']

const lines = (values: string[], empty = '无') => values.length > 0 ? values.map((value) => `- ${value}`).join('\n') : `- ${empty}`

const hiddenResource = '[已隐藏可能包含内部资源地址的内容]'
const sensitiveResourcePattern = /(?:https?:\/\/[^\s/]+\/storage\/v1\/object\/(?:sign|authenticated)\/[^\s]+|https?:\/\/[^\s]+[?&](?:token|signature|x-amz-signature|secret|apikey)=[^\s&]+|(?:^|[\s/])commerce-assets(?:[/\\]|$)|\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}[/\\][0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}[/\\][^\s/\\]+\.(?:png|jpe?g|webp)\b)/i
const publicText = (value: string) => sensitiveResourcePattern.test(value) ? hiddenResource : value
const publicStrings = (values: string[]) => values.map(publicText)

const sanitizeResultForCopy = (result: CommerceResultData): CommerceResultData => ({
  productSummary: publicText(result.productSummary),
  facts: result.facts.map((fact) => ({ ...fact, label: publicText(fact.label), value: publicText(fact.value) })),
  audiences: result.audiences.map((audience) => ({ segment: publicText(audience.segment), motivation: publicText(audience.motivation) })),
  sellingPoints: result.sellingPoints.map((item) => ({ ...item, point: publicText(item.point), reason: publicText(item.reason) })),
  platformStrategy: {
    overview: publicText(result.platformStrategy.overview), contentDensity: publicText(result.platformStrategy.contentDensity),
    tone: publicText(result.platformStrategy.tone), complianceNotes: publicStrings(result.platformStrategy.complianceNotes),
  },
  heroDirections: result.heroDirections.map((direction) => ({
    ...direction, title: publicText(direction.title), rationale: publicText(direction.rationale), composition: publicText(direction.composition),
    background: publicText(direction.background), palette: publicStrings(direction.palette), lighting: publicText(direction.lighting),
    props: publicStrings(direction.props), copyPlacement: publicText(direction.copyPlacement), visualFocus: publicText(direction.visualFocus),
    imagePrompt: publicText(direction.imagePrompt), negativePrompt: publicText(direction.negativePrompt),
  })) as CommerceResultData['heroDirections'],
  detailFrames: result.detailFrames.map((frame) => ({
    ...frame, purpose: publicText(frame.purpose), visual: publicText(frame.visual), copy: publicText(frame.copy),
    copyTranslation: frame.copyTranslation === null ? null : publicText(frame.copyTranslation), transition: publicText(frame.transition),
  })),
  recommendedCanvas: result.recommendedCanvas.map((canvas) => ({
    usage: publicText(canvas.usage), ratio: publicText(canvas.ratio), pixels: publicText(canvas.pixels), safeZone: publicText(canvas.safeZone),
  })),
  fidelityRules: publicStrings(result.fidelityRules),
  pendingConfirmations: publicStrings(result.pendingConfirmations),
})

/** Serializes only the public result contract. Unknown object keys can never leak into clipboard output. */
export const commerceResultToMarkdown = (source: CommerceResultData): string => {
  const result = sanitizeResultForCopy(source)
  const sections = [
    '# AI 电商视觉方案',
    '',
    result.productSummary,
    '',
    '## 信息可信度',
    ...result.facts.map((fact) => `- **${fact.label}**：${fact.value}（${confidenceLabels[fact.confidence]}）`),
    '',
    '## 用户与动机',
    ...result.audiences.map((audience) => `- **${audience.segment}**：${audience.motivation}`),
    '',
    '## 卖点优先级',
    ...result.sellingPoints.map((item) => `${item.rank}. **${item.point}**：${item.reason}（${confidenceLabels[item.confidence]}）`),
    '',
    '## 平台策略',
    `- 策略：${result.platformStrategy.overview}`,
    `- 信息密度：${result.platformStrategy.contentDensity}`,
    `- 语气：${result.platformStrategy.tone}`,
    `- 合规注意：\n${lines(result.platformStrategy.complianceNotes)}`,
    '',
    '## 三套主图方向',
    ...result.heroDirections.flatMap((direction, index) => [
      `### ${index + 1}. ${direction.title}`,
      `- 策略依据：${direction.rationale}`,
      `- 构图：${direction.composition}`,
      `- 背景：${direction.background}`,
      `- 色彩：${direction.palette.join(' / ')}`,
      `- 光线：${direction.lighting}`,
      `- 道具：${direction.props.join(' / ') || '无'}`,
      `- 文案位置：${direction.copyPlacement}`,
      `- 视觉焦点：${direction.visualFocus}`,
      `- 图片提示词：${direction.imagePrompt}`,
      `- 负面提示词：${direction.negativePrompt}`,
      '',
    ]),
    '## 详情分镜',
    ...result.detailFrames.flatMap((frame) => [
      `### ${frame.order}. ${frame.purpose}`,
      `- 画面：${frame.visual}`,
      `- 画面文案：${frame.copy}`,
      ...(frame.copyTranslation ? [`- 中文解释：${frame.copyTranslation}`] : []),
      `- 转场：${frame.transition}`,
      '',
    ]),
    '## 尺寸与安全区',
    ...result.recommendedCanvas.map((canvas) => `- **${canvas.usage}**：${canvas.ratio} / ${canvas.pixels} / 安全区 ${canvas.safeZone}`),
    '',
    '## 保真规则',
    lines(result.fidelityRules),
    '',
    '## 待确认项',
    lines(result.pendingConfirmations),
  ]
  return sections.join('\n').trim()
}

export function CommerceResult(props: CommerceResultProps) {
  return <CommerceResultView key={props.project?.key ?? 'visual-result'} {...props} />
}

function CommerceResultView({ result, project, notice, onBack, onRerunDirection, rerunDisabled = false, rerunDisabledReason = '', onPrint }: CommerceResultProps) {
  const [activeTab, setActiveTab] = useState<ResultTab>('hero')
  const [heroIndex, setHeroIndex] = useState(0)
  const [frameIndex, setFrameIndex] = useState(0)
  const scopeId = useId()
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const safeResult = useMemo(() => sanitizeResultForCopy(result), [result])
  const fullDocument = useMemo(() => commerceResultToMarkdown(result), [result])
  const [copyState, setCopyState] = useState<CopyState>(null)
  const feedbackTimer = useRef<number | null>(null)
  const copyRequest = useRef(0)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      copyRequest.current += 1
      if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current)
    }
  }, [])

  const copy = async (key: string, value: string) => {
    const request = ++copyRequest.current
    if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current)
    setCopyState(null)
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(value)
      if (!mounted.current || request !== copyRequest.current) return
      setCopyState({ key, kind: 'success', message: '已复制' })
      feedbackTimer.current = window.setTimeout(() => setCopyState((current) => current?.key === key ? null : current), 2200)
    } catch {
      if (!mounted.current || request !== copyRequest.current) return
      setCopyState({ key, kind: 'error', message: key === 'whole' ? '复制失败，可从下方手动复制。' : '复制失败，请手动选择并复制内容。' })
    }
  }

  const displayName = project?.name.trim() ? publicText(project.name) : '视觉方案'
  const tabId = (id: ResultTab) => `${scopeId}-tab-${id}`
  const panelId = (id: ResultTab) => `${scopeId}-panel-${id}`
  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length
      : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length
        : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : null
    if (next === null) return
    event.preventDefault()
    setActiveTab(tabs[next].id)
    tabRefs.current[next]?.focus()
  }

  const copyControl = (key: string, label: string, value: string, primary = false) => {
    const feedback = copyState?.key === key ? copyState : null
    const copied = feedback?.kind === 'success'
    return <div className="commerce-console-copy">
      <button type="button" className="commerce-console-copy-button" aria-label={label}
        data-primary={primary || undefined} data-copied={copied || undefined} onClick={() => void copy(key, value)}>
        <span aria-hidden="true" className="commerce-copy-label">{label}</span>
        <span aria-hidden="true" className="commerce-copy-success">✓ 已复制</span>
      </button>
      <span className="sr-only" role="status">{copied ? feedback.message : ''}</span>
      {feedback?.kind === 'error' && <span className="commerce-copy-feedback" role="alert">{feedback.message}</span>}
    </div>
  }

  const tabMarkerStyle = { '--console-active-tab': tabs.findIndex(({ id }) => id === activeTab) } as CSSProperties
  const counts: Partial<Record<ResultTab, number>> = { hero: safeResult.heroDirections.length, detail: safeResult.detailFrames.length, review: safeResult.pendingConfirmations.length }
  const selectedFrame = Math.min(frameIndex, Math.max(0, safeResult.detailFrames.length - 1))
  return <article className="commerce-result commerce-result-printable" aria-label="AI 电商视觉方案">
    <div className="commerce-console-screen commerce-print-hidden">
      <header className="commerce-console-heading">
        <div className="commerce-console-identity">
          <div className="commerce-console-meta">
            {project && <span className="commerce-console-platform">{platformLabels[project.platform]}</span>}
            <span className="commerce-console-status" role="status">{notice || '视觉方案'}</span>
          </div>
          <h2 data-commerce-result-title tabIndex={-1} title={displayName}>{displayName}</h2>
        </div>
        <div className="commerce-result-actions commerce-print-hidden">
          {onBack && <button type="button" onClick={onBack}>返回编辑</button>}
          {copyControl('whole', '复制整套方案', fullDocument)}
          <button type="button" onClick={onPrint ?? (() => window.print())}>打印方案</button>
        </div>
      </header>
      {copyState?.key === 'whole' && copyState.kind === 'error' &&
        <label className="commerce-console-export-fallback">整套方案文本
          <textarea readOnly rows={7} value={fullDocument} />
        </label>}

      <div className="commerce-console-workspace">
        <div className="commerce-console-tabs" role="tablist" aria-label="方案内容" style={tabMarkerStyle}>
          {tabs.map(({ id, label }, index) => <button
            key={id}
            ref={(node) => { tabRefs.current[index] = node }}
            id={tabId(id)}
            type="button"
            role="tab"
            aria-controls={panelId(id)}
            aria-selected={activeTab === id}
            tabIndex={activeTab === id ? 0 : -1}
            onClick={() => setActiveTab(id)}
            onKeyDown={(event) => onTabKeyDown(event, index)}
          >{label}{counts[id] !== undefined && <span className="commerce-console-count">{counts[id]}</span>}</button>)}
        </div>
        {tabs.map(({ id }) => <div
          key={id}
          className="commerce-console-panel"
          id={panelId(id)}
          role="tabpanel"
          aria-labelledby={tabId(id)}
          hidden={activeTab !== id}
          tabIndex={0}
        >
          {activeTab === id && (
            id === 'hero' ? <CommerceHeroPanel directions={safeResult.heroDirections} index={heroIndex} onSelect={setHeroIndex}
              copy={copyControl} onRerun={onRerunDirection ? () => onRerunDirection(safeResult.heroDirections[heroIndex], heroIndex) : undefined}
              rerunDisabled={rerunDisabled} rerunDisabledReason={rerunDisabledReason} />
              : id === 'detail' ? <CommerceDetailPanel frames={safeResult.detailFrames} index={selectedFrame} onSelect={setFrameIndex} copy={copyControl} />
                : id === 'analysis' ? <CommerceAnalysisPanel result={safeResult} /> : <CommerceReviewPanel result={safeResult} />
          )}
        </div>)}
      </div>
    </div>
    <div className="commerce-print-document" hidden>
      <h2>{displayName}</h2>
      {fullDocument.split('\n').slice(1).filter(Boolean).map((line, index) => {
        const clean = line.replace(/\*\*([^*]+)\*\*/g, '$1')
        if (clean.startsWith('### ')) return <h4 key={index}>{clean.slice(4)}</h4>
        if (clean.startsWith('## ')) return <h3 key={index}>{clean.slice(3)}</h3>
        return <p key={index}>{clean}</p>
      })}
    </div>
  </article>
}
