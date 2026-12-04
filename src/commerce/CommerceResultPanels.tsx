import type { ReactNode } from 'react'
import type { CommerceResult, Confidence, DetailFrame, HeroDirection } from './types'

export const confidenceLabels: Record<Confidence, string> = {
  confirmed: '已确认',
  inferred: 'AI 推测',
  'needs-confirmation': '待确认',
}

type CopyControl = (key: string, label: string, value: string, primary?: boolean) => ReactNode
const orderLabel = (index: number) => String(index).padStart(2, '0')

function TextList({ entries }: { entries: string[] }) {
  return entries.length
    ? <ul className="commerce-console-list">{entries.map((entry, index) => <li key={index}>{entry}</li>)}</ul>
    : <p className="commerce-console-muted">无</p>
}

function Fields({ entries }: { entries: Array<[string, string]> }) {
  return <dl className="commerce-console-fields">{entries.map(([label, value], index) => <div key={index}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
}

export function CommerceHeroPanel({ directions, index, onSelect, copy, onRerun, rerunDisabled, rerunDisabledReason }: {
  directions: CommerceResult['heroDirections']
  index: number
  onSelect(index: number): void
  copy: CopyControl
  onRerun?: () => void
  rerunDisabled: boolean
  rerunDisabledReason: string
}) {
  const direction: HeroDirection = directions[index]
  return <>
    <div className="commerce-hero-directions" role="group" aria-label="选择主图方向">
      {directions.map((item, position) => <button key={position} type="button" aria-pressed={position === index} onClick={() => onSelect(position)}>
        <span>{orderLabel(position + 1)}</span><strong>{item.title}</strong>
      </button>)}
    </div>
    <article className="commerce-hero-active" aria-label={`主图方向 ${index + 1}`}>
      <div className="commerce-console-panel-heading">
        <div key={index} className="commerce-console-fresh-text"><h3>{direction.title}</h3><p>{direction.rationale}</p></div>
        {onRerun && <div className="commerce-console-rerun">
          <button type="button" disabled={rerunDisabled} onClick={onRerun}>基于此方向重做</button>
          {rerunDisabled && <small>{rerunDisabledReason}</small>}
        </div>}
      </div>
      <div className="commerce-console-prompt-grid">
        <section className="commerce-console-card commerce-console-prompt">
          <header><h4>正向提示词</h4>{copy(`hero-${index}-prompt`, '复制提示词', direction.imagePrompt, true)}</header>
          <p key={index} className="commerce-console-fresh-text">{direction.imagePrompt}</p>
        </section>
        <section className="commerce-console-card commerce-console-prompt">
          <header><h4>负面提示词</h4>{copy(`hero-${index}-negative`, '复制负面提示词', direction.negativePrompt)}</header>
          <p key={index} className="commerce-console-fresh-text">{direction.negativePrompt}</p>
        </section>
      </div>
      <details className="commerce-console-disclosure">
        <summary>构图与执行细节</summary>
        <Fields entries={[
          ['策略依据', direction.rationale], ['构图', direction.composition], ['背景', direction.background], ['光线', direction.lighting],
          ['视觉焦点', direction.visualFocus], ['文案位置', direction.copyPlacement],
          ['色彩', direction.palette.join(' / ')], ['道具', direction.props.join(' / ') || '无'],
        ]} />
      </details>
    </article>
  </>
}

export const detailFrameToText = (frame: DetailFrame) => [
  `第 ${orderLabel(frame.order)} 屏 · ${frame.purpose}`,
  `画面说明：${frame.visual}`,
  `画面文案：${frame.copy}`,
  ...(frame.copyTranslation ? [`中文解释：${frame.copyTranslation}`] : []),
  `转场：${frame.transition}`,
].join('\n')

export function CommerceDetailPanel({ frames, index, onSelect, copy }: {
  frames: DetailFrame[]
  index: number
  onSelect(index: number): void
  copy: CopyControl
}) {
  const frame = frames[index]
  if (!frame) return <p className="commerce-console-muted">这份方案没有详情分镜。</p>
  return <div className="commerce-console-storyboard">
    <div className="commerce-console-frame-picker">
      <h3>详情分镜 <span>{frames.length} 屏</span></h3>
      <div className="commerce-console-frame-list" role="group" aria-label="详情分镜列表">
        {frames.map((item, position) => <button key={position} type="button" aria-pressed={position === index} onClick={() => onSelect(position)}>
          <span>{orderLabel(item.order)}</span><strong>{item.purpose}</strong>
        </button>)}
      </div>
      <select aria-label="选择分镜" value={index} onChange={(event) => onSelect(Number(event.currentTarget.value))}>
        {frames.map((item, position) => <option key={position} value={position}>{orderLabel(item.order)} · {item.purpose}</option>)}
      </select>
    </div>
    <article className="commerce-console-card commerce-console-frame" aria-label={`详情分镜 ${frame.order}`}>
      <header><div key={index} className="commerce-console-fresh-text"><span className="commerce-console-eyebrow">第 {orderLabel(frame.order)} 屏 / 共 {frames.length} 屏</span><h3>{frame.purpose}</h3></div>
        {copy(`frame-${index}-all`, '复制整屏', detailFrameToText(frame))}
      </header>
      <div className="commerce-console-frame-content">
        <section><h4>画面说明</h4><p key={index} className="commerce-console-fresh-text">{frame.visual}</p></section>
        <section className="commerce-console-card commerce-console-frame-copy">
          <header><h4>{frame.copyTranslation ? '俄文文案' : '画面文案'}</h4>{copy(`frame-${index}-copy`, '复制文案', frame.copy, true)}</header>
          <div key={index} className="commerce-console-fresh-text">
            <p lang={frame.copyTranslation ? 'ru' : undefined}>{frame.copy}</p>
            {frame.copyTranslation && <p className="commerce-console-muted">中文解释：{frame.copyTranslation}</p>}
          </div>
        </section>
        <section><h4>衔接到下一屏</h4><p key={index} className="commerce-console-fresh-text">{frame.transition}</p></section>
      </div>
    </article>
  </div>
}

export function CommerceAnalysisPanel({ result }: { result: CommerceResult }) {
  return <div className="commerce-console-analysis">
    <section className="commerce-console-card"><h3>产品摘要</h3><p>{result.productSummary}</p></section>
    <section className="commerce-console-card"><h3>平台策略</h3><p>{result.platformStrategy.overview}</p>
      <Fields entries={[[ '信息密度', result.platformStrategy.contentDensity ], [ '内容语气', result.platformStrategy.tone ]]} />
      {result.platformStrategy.complianceNotes.length > 0 && <><h4>合规注意</h4><TextList entries={result.platformStrategy.complianceNotes} /></>}
    </section>
    <section className="commerce-console-card"><h3>卖点优先级</h3>
      <ol className="commerce-console-evidence">
        {result.sellingPoints.map((item, index) => <li key={index}>
          <span className="commerce-console-eyebrow">{orderLabel(item.rank)}</span>
          <div><strong>{item.point}</strong><p>{item.reason}</p></div>
          <span className="commerce-console-confidence" data-confidence={item.confidence}>{confidenceLabels[item.confidence]}</span>
        </li>)}
      </ol>
    </section>
    <section className="commerce-console-card"><h3>用户与动机</h3>
      <Fields entries={result.audiences.map((item) => [item.segment, item.motivation])} />
    </section>
    <section className="commerce-console-card commerce-console-facts"><h3>信息可信度</h3>
      <p className="commerce-console-muted">图片中可见的宣传文案，不代表对应性能已通过实测。</p>
      <dl className="commerce-console-evidence">{result.facts.map((item, index) => <div key={index}>
        <dt>{item.label}</dt><dd>{item.value}</dd><dd className="commerce-console-confidence" data-confidence={item.confidence}>{confidenceLabels[item.confidence]}</dd>
      </div>)}</dl>
    </section>
  </div>
}

export function CommerceReviewPanel({ result }: { result: CommerceResult }) {
  return <div className="commerce-console-analysis">
    <section className="commerce-console-card commerce-console-review"><h3>待确认项</h3>
      {result.pendingConfirmations.length ? <TextList entries={result.pendingConfirmations} /> : <p>当前没有待确认项。</p>}
    </section>
    <section className="commerce-console-card"><h3>保真规则</h3><TextList entries={result.fidelityRules} /></section>
    <section className="commerce-console-card commerce-console-facts"><h3>尺寸与安全区</h3>
      <dl className="commerce-console-evidence">{result.recommendedCanvas.map((item, index) => <div key={index}>
        <dt>{item.usage}</dt><dd>{item.ratio} · {item.pixels}</dd><dd>{item.safeZone}</dd>
      </div>)}</dl>
    </section>
  </div>
}
