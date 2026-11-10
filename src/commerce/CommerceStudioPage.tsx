import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { commerceRepository, type CommerceRepository } from './commerceRepository'
import { CommerceHistoryDrawer } from './CommerceHistoryDrawer'
import { CommerceProjectForm } from './CommerceProjectForm'
import { CommerceResult } from './CommerceResult'
import { CommerceStudioHeader } from './CommerceStudioHeader'
import { useCommerceRun } from './useCommerceRun'
import './commerce.css'

export type CommerceStudioPageProps = {
  repository?: CommerceRepository
  pollIntervalMs?: number
  createIdempotencyKey?: () => string
}

const makeIdempotencyKey = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`

export function CommerceStudioPage({ repository = commerceRepository, pollIntervalMs = 2000, createIdempotencyKey = makeIdempotencyKey }: CommerceStudioPageProps) {
  const auth = useAuth()
  const [creditsLabel, setCreditsLabel] = useState('登录后查看')
  const [historyOwner, setHistoryOwner] = useState<string | null>(null)
  const [historyCount, setHistoryCount] = useState<{ owner: string; count: number } | null>(null)
  const entitlementRequestRef = useRef(0)
  const mountedRef = useRef(true)
  const authenticated = auth.ready && Boolean(auth.user) && !auth.isAnonymous
  const authenticatedUserId = authenticated ? auth.user!.id : null
  const historyOpen = authenticatedUserId !== null && historyOwner === authenticatedUserId
  const authenticatedUserIdRef = useRef<string | null>(authenticatedUserId)
  authenticatedUserIdRef.current = authenticatedUserId

  const refreshEntitlement = useCallback(async () => {
    const requestId = ++entitlementRequestRef.current
    const requestedUserId = authenticatedUserId
    if (!requestedUserId) {
      if (mountedRef.current && requestId === entitlementRequestRef.current) setCreditsLabel('登录后查看')
      return
    }
    try {
      const entitlement = await repository.getEntitlement()
      if (mountedRef.current && requestId === entitlementRequestRef.current && requestedUserId === authenticatedUserIdRef.current) setCreditsLabel(entitlement.unlimited ? '不限次数' : `${entitlement.credits} 次`)
    } catch {
      if (mountedRef.current && requestId === entitlementRequestRef.current && requestedUserId === authenticatedUserIdRef.current) setCreditsLabel('读取失败')
    }
  }, [authenticatedUserId, repository])

  useEffect(() => { entitlementRequestRef.current += 1; setHistoryOwner(null); setHistoryCount(null) }, [authenticatedUserId])
  useEffect(() => { void refreshEntitlement() }, [refreshEntitlement])
  useEffect(() => { mountedRef.current = true; return () => { mountedRef.current = false } }, [])

  const run = useCommerceRun({ repository, auth, authenticatedUserId, pollIntervalMs, createIdempotencyKey, onRefreshEntitlement: refreshEntitlement })
  const draft = run.draftSeed?.ownerId === authenticatedUserId ? run.draftSeed : null
  const directionNote = draft ? run.directionNote : ''
  const primaryRef = useRef<HTMLDivElement>(null)
  const result = run.state.result
  const context = run.state.resultContext
  const lastPresented = useRef({ result, key: context?.key })
  const updateHistoryCount = useCallback((count: number) => {
    if (authenticatedUserId && authenticatedUserIdRef.current === authenticatedUserId) {
      setHistoryCount({ owner: authenticatedUserId, count })
    }
  }, [authenticatedUserId])

  useEffect(() => {
    if (historyOpen) return
    const previous = lastPresented.current
    if (result && (previous.result !== result || previous.key !== context?.key)) {
      primaryRef.current?.querySelector<HTMLElement>('[data-commerce-result-title]')?.focus()
    } else if (!result && previous.result) {
      primaryRef.current?.focus()
    }
    lastPresented.current = { result, key: context?.key }
  }, [result, context, historyOpen])

  return <main className="commerce-page editorial-page" id="ai-commerce" data-commerce-view={result ? 'result' : 'editor'}>
    <div className="commerce-page-grid" aria-hidden="true" />
    <div className="commerce-intro-shell editorial-page-intro">
      <CommerceStudioHeader creditsLabel={creditsLabel} authenticated={authenticated} accountLabel={auth.provider ?? undefined}
        historyCount={historyCount?.owner === authenticatedUserId ? historyCount.count : null}
        onOpenHistory={() => setHistoryOwner(authenticatedUserId)} onNewProject={result ? run.startNewProject : undefined}
        newProjectDisabled={run.busy || Boolean(run.state.resultUnavailable) || !['completed', 'editing'].includes(run.state.phase)} />
    </div>
    {!auth.ready ? <section className="commerce-auth-gate" aria-live="polite"><span>正在确认会话</span><h2>工作台准备中</h2><p>很快就好。</p></section>
      : !authenticated ? <section className="commerce-auth-gate editorial-surface" aria-labelledby="commerce-login-title"><span>个人 AI 电商工作区</span><h2 id="commerce-login-title">登录后，开始分析你的产品</h2><p>一次整理产品事实、市场语境与视觉方向，最终获得可直接用于创作的完整方案。</p><ul><li>3 套主图方向</li><li>8–12 屏详情分镜</li><li>可执行作图提示词</li></ul><button className="editorial-action" type="button" onClick={() => auth.requireLogin('#ai-commerce')}>登录进入工作台 <i aria-hidden="true">↗</i></button></section>
        : <div className="commerce-studio-stage"><div className="commerce-studio-primary" ref={primaryRef} tabIndex={-1}>
          {result ? <CommerceResult result={result} project={context} notice={run.state.resultNotice} onBack={run.closeResult}
            onRerunDirection={run.rerunDirection} rerunDisabled={run.busy || Boolean(run.state.resultUnavailable)} rerunDisabledReason="请先返回编辑并处理当前任务。" />
            : <>{run.state.resultUnavailable ? <div className="commerce-result-unavailable" role="alert"><strong>{run.state.resultNotice}</strong><span>{run.state.resultUnavailable}</span></div> : null}{directionNote ? <div className="commerce-direction-note" role="status">{directionNote}</div> : null}<CommerceProjectForm key={`commerce-form-${authenticatedUserId}-${draft?.key ?? 0}`} onSubmitted={run.submit} runState={run.state} busy={run.busy} creditsLabel={creditsLabel} onRetry={run.retry} onRecoverAuthentication={run.recoverAuthentication} onMaterialChange={run.resetForMaterialChange} onDraftChange={run.captureDraft} initialDraft={draft?.input} initialFileNotice={draft?.fileNotice} draftKey={draft?.key ?? 0} /></>}
        </div></div>}
    {authenticated && <CommerceHistoryDrawer key={authenticatedUserId} open={historyOpen} onClose={() => setHistoryOwner(null)} repository={repository} onSelectResult={run.selectHistoryResult} refreshKey={run.historyRefreshKey} liveGeneration={run.liveGeneration} excludedProjectIds={run.currentProjectId ? new Set([run.currentProjectId]) : undefined} onCountChange={updateHistoryCount} />}
  </main>
}
