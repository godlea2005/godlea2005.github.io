import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ModalSurface } from '../../src/components/ModalSurface'
import { CommerceResult } from '../../src/commerce/CommerceResult'
import { CommerceStudioHeader } from '../../src/commerce/CommerceStudioHeader'
import '../../src/styles.css'
import '../../src/commerce/commerce.css'
import { sampleProject, sampleResult } from './sample'

function ResultDemo() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [history, setHistory] = useState(false)
  const [view, setView] = useState<'result' | 'history' | 'editor'>('result')
  const mainRef = useRef<HTMLElement>(null)
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  useEffect(() => {
    if (!history) mainRef.current?.querySelector<HTMLElement>('[data-commerce-result-title], [data-demo-editor]')?.focus()
  }, [view, history])

  return <main ref={mainRef} className="commerce-page editorial-page" data-commerce-view={view === 'editor' ? 'editor' : 'result'}>
    <div className="commerce-page-grid" aria-hidden="true" />
    <div className="commerce-intro-shell editorial-page-intro">
      <CommerceStudioHeader creditsLabel="不计入" authenticated historyCount={1} onOpenHistory={() => setHistory(true)}
        onNewProject={view !== 'editor' ? () => setView('editor') : undefined} />
    </div>
    <div className="commerce-demo-tools commerce-print-hidden">
      <span>本地样例 · 不登录、不上传、不扣次数</span>
      <button type="button" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme === 'light' ? '切换深色' : '切换浅色'}</button>
    </div>
    {view === 'editor'
      ? <section className="commerce-auth-gate editorial-surface">
          <h2 data-demo-editor tabIndex={-1}>返回编辑</h2>
          <p>这是结果页演示。真实工作台会在这里显示产品资料表单。</p>
          <button className="editorial-action" type="button" onClick={() => setView('result')}>重新打开样例</button>
        </section>
      : <CommerceResult result={sampleResult} project={sampleProject}
          notice={view === 'history' ? '已打开历史方案' : '方案生成完成'}
          onBack={() => setView('editor')} onRerunDirection={() => setView('editor')} />}
    {history && <ModalSurface className="commerce-history-layer" label="历史项目" onClose={() => setHistory(false)}>
      <div className="commerce-history-drawer-shell">
        <header className="commerce-history-drawer-header">
          <h2 data-modal-focus tabIndex={-1}>历史项目</h2>
          <button type="button" aria-label="关闭历史项目" onClick={() => setHistory(false)}>×</button>
        </header>
        <p>演示项目 · Wildberries</p>
        <button className="editorial-action" type="button" onClick={() => { setHistory(false); setView('history') }}>查看白色米桶方案</button>
      </div>
    </ModalSurface>}
  </main>
}

if (import.meta.env.DEV) createRoot(document.getElementById('root')!).render(<ResultDemo />)
