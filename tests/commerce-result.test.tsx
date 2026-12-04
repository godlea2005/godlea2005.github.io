import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthContextValue } from '../src/auth/AuthProvider'
import type { CommerceRepository } from '../src/commerce/commerceRepository'
import { CommerceHistory } from '../src/commerce/CommerceHistory'
import { CommerceProjectForm } from '../src/commerce/CommerceProjectForm'
import { CommerceResult } from '../src/commerce/CommerceResult'
import { CommerceStudioPage } from '../src/commerce/CommerceStudioPage'
import type { CommerceGeneration, CommerceProject, CommerceResult as CommerceResultData } from '../src/commerce/types'

const authMock = vi.hoisted(() => ({ useAuth: vi.fn() }))

vi.mock('../src/auth/AuthProvider', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/auth/AuthProvider')>()
  return { ...actual, useAuth: authMock.useAuth }
})

const result: CommerceResultData = {
  productSummary: '适合俄罗斯通勤人群的保温杯',
  facts: [
    { label: '容量', value: '500ml', confidence: 'confirmed' },
    { label: '保温时长', value: '约 12 小时', confidence: 'inferred' },
    { label: '材质', value: '需补充', confidence: 'needs-confirmation' },
  ],
  audiences: [{ segment: '俄罗斯城市通勤者', motivation: '冬季长时间保温' }],
  sellingPoints: [{ rank: 1, point: '长效保温', reason: '匹配寒冷通勤场景', confidence: 'confirmed' }],
  platformStrategy: { overview: 'Ozon 搜索流量优先', contentDensity: '中高', tone: '可信、克制', complianceNotes: ['避免绝对化用语'] },
  heroDirections: [1, 2, 3].map((index) => ({
    title: `主图方向 ${index}`, rationale: `方向 ${index} 的策略`, composition: '产品居中', background: '冷灰渐变',
    palette: ['#111111', '#ffffff'], lighting: '柔和侧光', props: ['冰晶'], copyPlacement: '右上安全区',
    visualFocus: '杯盖与材质', imagePrompt: `image prompt ${index}`, negativePrompt: `negative prompt ${index}`,
  })) as CommerceResultData['heroDirections'],
  detailFrames: Array.from({ length: 8 }, (_, index) => ({
    order: index + 1, purpose: `分镜目的 ${index + 1}`, visual: `画面 ${index + 1}`,
    copy: index === 0 ? 'Тепло весь день' : `俄文文案 ${index + 1}`,
    copyTranslation: index === 0 ? '全天温暖' : `中文解释 ${index + 1}`,
    transition: '干净切换',
  })),
  recommendedCanvas: [{ usage: 'Ozon 主图', ratio: '1:1', pixels: '1600×1600', safeZone: '四周 8%' }],
  fidelityRules: ['不得改变杯盖结构'],
  pendingConfirmations: ['确认内胆材质'],
}

const project = (overrides: Partial<CommerceProject> = {}): CommerceProject => ({
  id: 'project-1', userId: 'user-1', name: '保温杯', platform: 'ozon', mode: 'quick', inputData: {}, locked: false,
  createdAt: '2026-08-20T08:00:00.000Z', updatedAt: '2026-08-20T08:00:00.000Z',
  assets: [{
    id: 'asset-1', projectId: 'project-1', userId: 'user-1', storagePath: 'private/path.png', mimeType: 'image/png',
    sizeBytes: 128, expiresAt: '2026-08-27T08:00:00.000Z', state: 'ready', deletedAt: null, createdAt: '2026-08-20T08:00:00.000Z',
  }],
  ...overrides,
})

const generation = (overrides: Partial<CommerceGeneration> = {}): CommerceGeneration => ({
  id: 'generation-1', projectId: 'project-1', userId: 'user-1', idempotencyKey: 'request-1', status: 'completed',
  resultData: result, provider: 'openai', model: 'gpt-5.4-mini', usage: { internal: 'hidden' }, errorCode: null,
  errorMessage: null, creditCharged: true, refundedAt: null, createdAt: '2026-08-20T08:00:00.000Z',
  startedAt: '2026-08-20T08:00:01.000Z', completedAt: '2026-08-20T08:00:02.000Z', ...overrides,
})

const makeRepository = (overrides: Partial<CommerceRepository> = {}): CommerceRepository => ({
  getEntitlement: vi.fn().mockResolvedValue({ userId: 'user-1', credits: 3, unlimited: false, disabled: false, dailyLimit: 10, updatedAt: '2026-08-20T00:00:00.000Z' }),
  createProject: vi.fn().mockResolvedValue(project()), uploadAssets: vi.fn().mockResolvedValue([]),
  startGeneration: vi.fn().mockResolvedValue({ generationId: 'generation-1', status: 'queued' }),
  getGeneration: vi.fn().mockResolvedValue(generation()), listProjects: vi.fn().mockResolvedValue([project()]),
  listGenerations: vi.fn().mockResolvedValue([generation()]), deleteProject: vi.fn().mockResolvedValue(undefined),
  setProjectLocked: vi.fn().mockResolvedValue(undefined), getAdminDashboard: vi.fn(), setUserEntitlement: vi.fn(), refundGeneration: vi.fn(), updateAdminSettings: vi.fn(),
  ...overrides,
})

const auth = (userId = 'user-1'): AuthContextValue => ({
  configured: true, ready: true, user: { id: userId } as AuthContextValue['user'], isAnonymous: false, isAdmin: false,
  provider: 'github', providers: { github: true, google: true }, error: '', signIn: vi.fn(), signOut: vi.fn(), requireLogin: vi.fn(() => true),
})

const deferred = <T,>() => {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => { resolve = resolvePromise; reject = rejectPromise })
  return { promise, resolve, reject }
}

describe('commerce result presentation', () => {
  beforeEach(() => {
    authMock.useAuth.mockReturnValue(auth())
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockResolvedValue(undefined) } })
  })
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.clearAllMocks() })

  it('opens directly on one hero direction and keeps each selection when tabs change', async () => {
    render(<CommerceResult result={result} />)
    const user = userEvent
    const hero = screen.getByRole('tab', { name: /^主图/ })
    const detail = screen.getByRole('tab', { name: /^详情/ })
    expect(hero).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('heading', { name: '视觉方案' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: '复制提示词' })).toHaveLength(1)
    expect(screen.queryByRole('heading', { name: '平台策略' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /02.*主图方向 2/ }))
    await user.click(screen.getByRole('button', { name: '复制提示词' }))
    expect(navigator.clipboard.writeText).toHaveBeenLastCalledWith('image prompt 2')
    hero.focus()
    await user.keyboard('{ArrowRight}')
    expect(detail).toHaveFocus()
    expect(detail).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Тепло весь день', { selector: '[lang="ru"]' })).toBeInTheDocument()
    expect(screen.getByRole('article', { name: '详情分镜 1' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /08.*分镜目的 8/ }))
    expect(screen.queryByRole('article', { name: '详情分镜 1' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '复制文案' }))
    expect(navigator.clipboard.writeText).toHaveBeenLastCalledWith('俄文文案 8')
    await user.click(screen.getByRole('button', { name: '复制整屏' }))
    expect(navigator.clipboard.writeText).toHaveBeenLastCalledWith(expect.stringContaining('中文解释 8'))
    await user.click(screen.getByRole('tab', { name: /^分析/ }))
    expect(screen.getByRole('heading', { name: '平台策略' })).toBeInTheDocument()
    expect(screen.getByText('AI 推测')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: /^核对/ }))
    expect(screen.getByText('确认内胆材质')).toBeInTheDocument()
    await user.click(hero)
    expect(screen.getByRole('heading', { name: '主图方向 2' })).toBeInTheDocument()
    await user.click(detail)
    expect(screen.getByRole('article', { name: '详情分镜 8' })).toBeInTheDocument()
  })

  it('copies prompts and a clean whole-result document without internal metadata', async () => {
    const tainted = { ...result, userId: 'secret-user', generationId: 'secret-generation', storagePath: 'private/path.png', signedUrl: 'https://secret' } as CommerceResultData
    render(<CommerceResult result={tainted} />)
    const copy = vi.mocked(navigator.clipboard.writeText)
    await userEvent.click(screen.getAllByRole('button', { name: '复制提示词' })[0])
    expect(copy).toHaveBeenLastCalledWith('image prompt 1')
    await userEvent.click(screen.getAllByRole('button', { name: '复制负面提示词' })[0])
    expect(copy).toHaveBeenLastCalledWith('negative prompt 1')
    await userEvent.click(screen.getByRole('button', { name: '复制整套方案' }))
    const whole = String(copy.mock.calls.at(-1)?.[0])
    expect(whole).toContain('# AI 电商视觉方案')
    expect(whole).toContain('## 三套主图方向')
    expect(whole).not.toMatch(/secret-user|secret-generation|private\/path|https:\/\/secret|confirmed|needs-confirmation/)
  })

  it('keeps clipboard feedback isolated and makes failure actionable', async () => {
    vi.mocked(navigator.clipboard.writeText).mockRejectedValueOnce(new Error('denied')).mockResolvedValue(undefined)
    render(<CommerceResult result={result} />)
    const buttons = [screen.getByRole('button', { name: '复制提示词' }), screen.getByRole('button', { name: '复制负面提示词' })]
    await userEvent.click(buttons[0])
    expect(await screen.findByRole('alert')).toHaveTextContent('复制失败，请手动选择并复制')
    expect(within(buttons[1].parentElement!).queryByText('复制失败')).not.toBeInTheDocument()
    await userEvent.click(buttons[1])
    expect(within(buttons[1].parentElement!).getByRole('status')).toHaveTextContent('已复制')
  })

  it('shows successful copy in place and keeps the same action available', async () => {
    render(<CommerceResult result={result} />)
    const button = screen.getByRole('button', { name: '复制提示词' })
    expect(button).not.toHaveAttribute('data-copied')
    await userEvent.click(button)
    expect(button).toHaveAttribute('data-copied', 'true')
    expect(button).toHaveTextContent('✓ 已复制')
    expect(button).toHaveFocus()
    expect(screen.getByRole('button', { name: '复制提示词' })).toBe(button)
    expect(within(button.parentElement!).getByRole('status')).toHaveTextContent('已复制')
    await userEvent.click(button)
    expect(navigator.clipboard.writeText).toHaveBeenCalledTimes(2)
  })

  it('offers a selectable complete export when copying the whole document is denied', async () => {
    vi.mocked(navigator.clipboard.writeText).mockRejectedValueOnce(new Error('denied'))
    render(<CommerceResult result={result} />)
    await userEvent.click(screen.getByRole('button', { name: '复制整套方案' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('下方手动复制')
    const exportField = screen.getByRole('textbox', { name: '整套方案文本' })
    expect(exportField).toHaveAttribute('readonly')
    expect((exportField as HTMLTextAreaElement).value).toContain('确认内胆材质')
  })

  it('ignores stale clipboard settlements when copy requests finish in reverse order', async () => {
    const first = deferred<void>()
    const second = deferred<void>()
    vi.mocked(navigator.clipboard.writeText).mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    render(<CommerceResult result={result} />)
    const buttons = [screen.getByRole('button', { name: '复制提示词' }), screen.getByRole('button', { name: '复制负面提示词' })]
    fireEvent.click(buttons[0])
    fireEvent.click(buttons[1])
    await act(async () => second.resolve())
    expect(within(buttons[1].parentElement!).getByRole('status')).toHaveTextContent('已复制')
    await act(async () => first.reject(new Error('late denial')))
    expect(within(buttons[1].parentElement!).getByRole('status')).toHaveTextContent('已复制')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('resets panel selection and ignores old copy feedback when the project changes', async () => {
    const pending = deferred<void>()
    vi.mocked(navigator.clipboard.writeText).mockReturnValueOnce(pending.promise)
    const view = render(<CommerceResult result={result} project={{ key: 'A', name: '项目 A', platform: 'ozon' }} />)
    await userEvent.click(screen.getByRole('button', { name: /02.*主图方向 2/ }))
    fireEvent.click(screen.getByRole('button', { name: '复制提示词' }))
    await userEvent.click(screen.getByRole('tab', { name: /^详情/ }))
    view.rerender(<CommerceResult result={result} project={{ key: 'B', name: '项目 B', platform: 'wildberries' }} />)
    await act(async () => pending.reject(new Error('late clipboard failure')))
    expect(screen.getByRole('heading', { name: '项目 B' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /^主图/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('heading', { name: '主图方向 1' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('redacts signed urls and internal storage paths embedded in valid public fields', async () => {
    const secretResult: CommerceResultData = {
      ...result,
      productSummary: 'https://ujwww.supabase.co/storage/v1/object/sign/commerce-assets/a?token=secret',
      heroDirections: result.heroDirections.map((direction, index) => index === 0 ? { ...direction, imagePrompt: '11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222/private.png' } : direction) as CommerceResultData['heroDirections'],
      detailFrames: result.detailFrames.map((frame, index) => index === 0 ? { ...frame, visual: 'commerce-assets/private/file.webp' } : frame),
    }
    render(<CommerceResult result={secretResult} />)
    await userEvent.click(screen.getByRole('button', { name: '复制整套方案' }))
    const copied = String(vi.mocked(navigator.clipboard.writeText).mock.calls.at(-1)?.[0])
    expect(copied).toContain('[已隐藏可能包含内部资源地址的内容]')
    expect(copied).not.toMatch(/supabase|storage\/v1|commerce-assets|11111111|private\.png|secret/)
    expect(copied).toContain('俄罗斯城市通勤者')
  })

  it('uses the same precise sanitizer for prompt copies while preserving public Supabase links', async () => {
    const promptResult: CommerceResultData = {
      ...result,
      heroDirections: result.heroDirections.map((direction, index) => index === 0 ? {
        ...direction,
        imagePrompt: '参考公开文档 https://supabase.com/docs 保持正常',
        negativePrompt: '勿使用 https://x.supabase.co/storage/v1/object/sign/commerce-assets/a.png?token=secret',
      } : direction) as CommerceResultData['heroDirections'],
    }
    render(<CommerceResult result={promptResult} />)
    const copy = vi.mocked(navigator.clipboard.writeText)
    await userEvent.click(screen.getAllByRole('button', { name: '复制提示词' })[0])
    expect(copy).toHaveBeenLastCalledWith('参考公开文档 https://supabase.com/docs 保持正常')
    await userEvent.click(screen.getAllByRole('button', { name: '复制负面提示词' })[0])
    expect(copy).toHaveBeenLastCalledWith('[已隐藏可能包含内部资源地址的内容]')
    await userEvent.click(screen.getByRole('button', { name: '复制整套方案' }))
    expect(copy.mock.calls.at(-1)?.[0]).toContain('https://supabase.com/docs')
  })

  it('delegates rerun direction without starting generation and exposes print semantics', async () => {
    const onRerunDirection = vi.fn()
    const onPrint = vi.fn()
    render(<CommerceResult result={result} onRerunDirection={onRerunDirection} onPrint={onPrint} />)
    await userEvent.click(screen.getByRole('button', { name: /02.*主图方向 2/ }))
    await userEvent.click(screen.getByRole('button', { name: '基于此方向重做' }))
    expect(onRerunDirection).toHaveBeenCalledWith(result.heroDirections[1], 1)
    expect(onRerunDirection).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: '打印方案' }))
    expect(onPrint).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('article', { name: 'AI 电商视觉方案' })).toHaveClass('commerce-result-printable')
    const print = document.querySelector('.commerce-print-document')
    expect(print).toHaveTextContent('negative prompt 3')
    expect(print).toHaveTextContent('中文解释 8')
    expect(print).toHaveTextContent('确认内胆材质')
  })
})

describe('commerce history', () => {
  beforeEach(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn() } }))
  afterEach(() => { cleanup(); vi.clearAllMocks() })

  it('handles loading, empty, error and retry states', async () => {
    let resolveProjects!: (projects: CommerceProject[]) => void
    const repository = makeRepository({ listProjects: vi.fn(() => new Promise((resolve) => { resolveProjects = resolve })), listGenerations: vi.fn().mockResolvedValue([]) })
    const view = render(<CommerceHistory repository={repository} onSelectResult={vi.fn()} />)
    expect(screen.getByRole('status')).toHaveTextContent('正在读取历史项目')
    await act(async () => resolveProjects([]))
    expect(await screen.findByText('还没有历史项目')).toBeInTheDocument()
    view.unmount()

    const retryRepository = makeRepository({ listProjects: vi.fn().mockRejectedValueOnce(new Error('断网')).mockResolvedValueOnce([]), listGenerations: vi.fn().mockResolvedValue([]) })
    render(<CommerceHistory repository={retryRepository} onSelectResult={vi.fn()} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('断网')
    await userEvent.click(screen.getByRole('button', { name: '重试历史记录' }))
    expect(await screen.findByText('还没有历史项目')).toBeInTheDocument()
    expect(retryRepository.listProjects).toHaveBeenCalledTimes(2)
  })

  it('shows persisted status, remaining assets, earliest expiry and cleaned copy without phantom detached generations', async () => {
    const projects = [project(), project({ id: 'project-clean', name: '已清理商品', assets: [{ ...project().assets[0], id: 'asset-clean', projectId: 'project-clean', state: 'deleted', deletedAt: '2026-08-25T00:00:00.000Z' }] })]
    const repository = makeRepository({
      listProjects: vi.fn().mockResolvedValue(projects),
      listGenerations: vi.fn().mockResolvedValue([generation(), generation({ id: 'detached', projectId: null })]),
    })
    render(<CommerceHistory repository={repository} onSelectResult={vi.fn()} />)
    expect(await screen.findByText('保温杯')).toBeInTheDocument()
    expect(within(screen.getByRole('article', { name: '保温杯 历史项目' })).getByText('已完成')).toBeInTheDocument()
    expect(screen.getByText('剩余图片 1 张')).toBeInTheDocument()
    expect(screen.getByText('图片将在 2026-08-27 清理')).toBeInTheDocument()
    expect(screen.getByText('原始图片已自动清理，文字方案仍可使用')).toBeInTheDocument()
    expect(screen.queryByText('detached')).not.toBeInTheDocument()
    expect(screen.getAllByText('锁定仅避免软上限提前清理，仍按 7 天到期')).not.toHaveLength(0)
  })

  it('rolls back a failed lock and reports the failure', async () => {
    const repository = makeRepository({ setProjectLocked: vi.fn().mockRejectedValue(new Error('锁定失败')) })
    render(<CommerceHistory repository={repository} onSelectResult={vi.fn()} />)
    const toggle = await screen.findByRole('checkbox', { name: '锁定 保温杯' })
    await userEvent.click(toggle)
    await waitFor(() => expect(toggle).not.toBeChecked())
    expect(screen.getByRole('alert')).toHaveTextContent('锁定失败')
  })

  it('persists a successful lock toggle and keeps the explanatory copy visible', async () => {
    const repository = makeRepository()
    render(<CommerceHistory repository={repository} onSelectResult={vi.fn()} />)
    const toggle = await screen.findByRole('checkbox', { name: '锁定 保温杯' })
    await userEvent.click(toggle)
    await waitFor(() => expect(toggle).toBeChecked())
    expect(repository.setProjectLocked).toHaveBeenCalledWith('project-1', true)
    expect(screen.getByText('锁定仅避免软上限提前清理，仍按 7 天到期')).toBeInTheDocument()
  })

  it('confirms or cancels deletion, calls once, and retains failures', async () => {
    const repository = makeRepository()
    render(<CommerceHistory repository={repository} onSelectResult={vi.fn()} />)
    await userEvent.click(await screen.findByRole('button', { name: '删除 保温杯' }))
    await userEvent.click(screen.getByRole('button', { name: '取消删除 保温杯' }))
    expect(repository.deleteProject).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: '删除 保温杯' }))
    const confirm = screen.getByRole('button', { name: '确认删除 保温杯' })
    await userEvent.dblClick(confirm)
    await waitFor(() => expect(repository.deleteProject).toHaveBeenCalledTimes(1))
    expect(screen.queryByText('保温杯')).not.toBeInTheDocument()

    cleanup()
    const failed = makeRepository({ deleteProject: vi.fn().mockRejectedValue(new Error('删除失败，请重试')) })
    render(<CommerceHistory repository={failed} onSelectResult={vi.fn()} />)
    await userEvent.click(await screen.findByRole('button', { name: '删除 保温杯' }))
    await userEvent.click(screen.getByRole('button', { name: '确认删除 保温杯' }))
    expect(await screen.findByText('保温杯')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('删除失败，请重试')
  })

  it('does not offer deletion for queued or processing projects', async () => {
    const repository = makeRepository({ listGenerations: vi.fn().mockResolvedValue([generation({ status: 'processing', resultData: null })]) })
    render(<CommerceHistory repository={repository} onSelectResult={vi.fn()} />)
    const remove = await screen.findByRole('button', { name: '删除 保温杯' })
    expect(remove).toBeDisabled()
    expect(remove).toHaveAttribute('title', expect.stringContaining('生成中'))
    fireEvent.click(remove)
    expect(repository.deleteProject).not.toHaveBeenCalled()
  })

  it('validates result_data before selecting a completed project', async () => {
    const onSelectResult = vi.fn()
    const repository = makeRepository({ listGenerations: vi.fn().mockResolvedValue([generation({ resultData: { productSummary: 'unsafe' } as CommerceResultData })]) })
    render(<CommerceHistory repository={repository} onSelectResult={onSelectResult} />)
    await userEvent.click(await screen.findByRole('button', { name: '查看 保温杯 方案' }))
    expect(onSelectResult).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('方案数据不可用')
  })
})

const advanceToConfirmation = async () => {
  await userEvent.click(screen.getByRole('button', { name: '下一步' }))
  await userEvent.click(screen.getByRole('button', { name: '下一步' }))
  await userEvent.click(screen.getByRole('checkbox', { name: /确认拥有这些素材的使用权/ }))
}

const openHistoryResult = async (name: string) => {
  await userEvent.click(screen.getByRole('button', { name: /历史项目/ }))
  await userEvent.click(await screen.findByRole('button', { name: `查看 ${name} 方案` }))
}

describe('completed generation integration', () => {
  beforeEach(() => {
    authMock.useAuth.mockReturnValue(auth())
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:test/cup') })
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() })
  })
  afterEach(() => { cleanup(); vi.clearAllMocks() })

  it('moves a completed polling response into the result view without a reload', async () => {
    const repository = makeRepository({ listProjects: vi.fn().mockResolvedValue([]), listGenerations: vi.fn().mockResolvedValue([]) })
    render(<CommerceStudioPage repository={repository} pollIntervalMs={5} />)
    await userEvent.type(screen.getByLabelText('产品名称'), '保温杯')
    await userEvent.upload(screen.getByLabelText('上传产品图'), new File(['x'], 'cup.png', { type: 'image/png' }))
    await advanceToConfirmation()
    await userEvent.click(screen.getByRole('button', { name: '生成视觉方案' }))
    expect(await screen.findByRole('article', { name: 'AI 电商视觉方案' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '保温杯' })).toBeInTheDocument()
    expect(repository.getGeneration).toHaveBeenCalled()
  })

  it('loads the persisted result when startGeneration returns completed immediately', async () => {
    const repository = makeRepository({
      startGeneration: vi.fn().mockResolvedValue({ generationId: 'generation-1', status: 'completed' }),
      listProjects: vi.fn().mockResolvedValue([]), listGenerations: vi.fn().mockResolvedValue([]),
    })
    render(<CommerceStudioPage repository={repository} pollIntervalMs={5} />)
    await userEvent.type(screen.getByLabelText('产品名称'), '保温杯')
    await userEvent.upload(screen.getByLabelText('上传产品图'), new File(['x'], 'cup.png', { type: 'image/png' }))
    await advanceToConfirmation()
    await userEvent.click(screen.getByRole('button', { name: '生成视觉方案' }))
    expect(await screen.findByRole('article', { name: 'AI 电商视觉方案' })).toBeInTheDocument()
    expect(repository.getGeneration).toHaveBeenCalledWith('generation-1')
    expect(repository.getGeneration).toHaveBeenCalledTimes(1)
  })

  it('opens history with the stored project title and returns to the current draft without resubmitting', async () => {
    const repository = makeRepository()
    render(<CommerceStudioPage repository={repository} />)
    await userEvent.type(screen.getByLabelText('产品名称'), '尚未提交的米桶')
    await openHistoryResult('保温杯')
    expect(screen.getByRole('heading', { name: '保温杯' })).toHaveFocus()
    expect(screen.getByRole('tab', { name: /^主图/ })).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(screen.getByRole('button', { name: '返回编辑' }))
    expect(await screen.findByDisplayValue('尚未提交的米桶')).toBeInTheDocument()
    expect(repository.createProject).not.toHaveBeenCalled()
    expect(repository.startGeneration).not.toHaveBeenCalled()
  })

  it('preserves the unreadable completed state through an intervening history view', async () => {
    const liveProject = project({ id: 'live-project', name: '新米桶' })
    const liveGeneration = generation({ id: 'accepted-live', projectId: liveProject.id })
    const repository = makeRepository({
      startGeneration: vi.fn().mockResolvedValue({ generationId: liveGeneration.id, status: 'completed' }),
      getGeneration: vi.fn().mockRejectedValue(new Error('暂时读取失败')),
      createProject: vi.fn().mockResolvedValue(liveProject),
      listProjects: vi.fn().mockResolvedValue([project(), liveProject]),
      listGenerations: vi.fn().mockResolvedValue([generation(), liveGeneration]),
    })
    render(<CommerceStudioPage repository={repository} />)
    await userEvent.type(screen.getByLabelText('产品名称'), '新米桶')
    await userEvent.upload(screen.getByLabelText('上传产品图'), new File(['x'], 'new.png', { type: 'image/png' }))
    await advanceToConfirmation()
    await userEvent.click(screen.getByRole('button', { name: '生成视觉方案' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('暂时无法读取方案')
    await openHistoryResult('保温杯')
    expect(screen.getByRole('button', { name: '新建项目' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: '返回编辑' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('暂时无法读取方案')
    expect(screen.getByRole('button', { name: '返回修改资料' })).toBeInTheDocument()
    await openHistoryResult('新米桶')
    expect(screen.getByRole('heading', { name: '新米桶' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '新建项目' })).toBeEnabled()
    await userEvent.click(screen.getByRole('button', { name: '返回编辑' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(repository.startGeneration).toHaveBeenCalledTimes(1)
  })

  it('closes a previous account’s open history and cannot open an unowned result', async () => {
    const repository = makeRepository()
    const view = render(<CommerceStudioPage repository={repository} />)
    await userEvent.click(screen.getByRole('button', { name: /历史项目/ }))
    expect(await screen.findByRole('button', { name: '查看 保温杯 方案' })).toBeInTheDocument()
    authMock.useAuth.mockReturnValue(auth('user-b'))
    view.rerender(<CommerceStudioPage repository={repository} />)
    expect(screen.queryByRole('dialog', { name: '历史项目' })).not.toBeInTheDocument()
    await openHistoryResult('保温杯')
    expect(screen.queryByRole('article', { name: 'AI 电商视觉方案' })).not.toBeInTheDocument()
  })

  it.each([
    ['invalid result data', vi.fn().mockResolvedValue(generation({ resultData: { productSummary: 'incomplete' } as CommerceResultData }))],
    ['failed persisted read', vi.fn().mockRejectedValue(new Error('读取暂时失败'))],
  ])('shows one truthful recovery action for %s without success copy or a phantom view action', async (_case, getGeneration) => {
    const repository = makeRepository({
      startGeneration: vi.fn().mockResolvedValue({ generationId: 'generation-1', status: 'completed' }),
      getGeneration,
      listProjects: vi.fn().mockResolvedValue([]),
      listGenerations: vi.fn().mockResolvedValue([]),
    })
    render(<CommerceStudioPage repository={repository} pollIntervalMs={5} />)
    await userEvent.type(screen.getByLabelText('产品名称'), '保温杯')
    await userEvent.upload(screen.getByLabelText('上传产品图'), new File(['x'], 'cup.png', { type: 'image/png' }))
    await advanceToConfirmation()
    await userEvent.click(screen.getByRole('button', { name: '生成视觉方案' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/不可用|无法读取/)
    expect(screen.getByRole('button', { name: '返回修改资料' })).toBeVisible()
    expect(screen.queryByText('结果已安全写入，可进入方案页查看。')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '查看方案' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('button').filter((button) => button.hasAttribute('data-commerce-primary-action'))).toHaveLength(1)
  })

  it('keeps the 390px result structure single-column-ready and marks actions/history as print-hidden', async () => {
    const view = render(<CommerceResult result={result} />)
    expect(view.container.querySelector('.commerce-hero-directions')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: /^详情/ }))
    expect(screen.getByLabelText('选择分镜')).toBeInTheDocument()
    expect(view.container.querySelector('.commerce-result-actions')).toHaveClass('commerce-print-hidden')
    const history = render(<CommerceHistory repository={makeRepository()} onSelectResult={vi.fn()} />)
    expect(history.container.querySelector('.commerce-history')).toHaveClass('commerce-print-hidden')
  })

  it('does not reveal an old direct-completed read after account A logs out and account B signs in', async () => {
    const pending = deferred<CommerceGeneration>()
    const repository = makeRepository({
      startGeneration: vi.fn().mockResolvedValue({ generationId: 'generation-a', status: 'completed' }),
      getGeneration: vi.fn(() => pending.promise), listProjects: vi.fn().mockResolvedValue([]), listGenerations: vi.fn().mockResolvedValue([]),
    })
    const view = render(<CommerceStudioPage repository={repository} />)
    await userEvent.type(screen.getByLabelText('产品名称'), 'A 的商品')
    await userEvent.upload(screen.getByLabelText('上传产品图'), new File(['x'], 'a.png', { type: 'image/png' }))
    await advanceToConfirmation()
    await userEvent.click(screen.getByRole('button', { name: '生成视觉方案' }))
    authMock.useAuth.mockReturnValue({ ...auth('anonymous'), user: null, isAnonymous: true })
    view.rerender(<CommerceStudioPage repository={repository} />)
    expect(screen.getByRole('heading', { name: '登录后，开始分析你的产品' })).toBeInTheDocument()
    authMock.useAuth.mockReturnValue(auth('user-b'))
    view.rerender(<CommerceStudioPage repository={repository} />)
    await act(async () => pending.resolve(generation({ id: 'generation-a', resultData: { ...result, productSummary: 'A 的秘密方案' } })))
    expect(screen.queryByText('A 的秘密方案')).not.toBeInTheDocument()
    expect(screen.getByLabelText('产品名称')).toHaveValue('')
  })

  it('invalidates an in-flight poll when the authenticated identity changes', async () => {
    const pending = deferred<CommerceGeneration>()
    const repository = makeRepository({
      getGeneration: vi.fn(() => pending.promise), listProjects: vi.fn().mockResolvedValue([]), listGenerations: vi.fn().mockResolvedValue([]),
    })
    const view = render(<CommerceStudioPage repository={repository} pollIntervalMs={5} />)
    await userEvent.type(screen.getByLabelText('产品名称'), 'A 的轮询商品')
    await userEvent.upload(screen.getByLabelText('上传产品图'), new File(['x'], 'a.png', { type: 'image/png' }))
    await advanceToConfirmation()
    await userEvent.click(screen.getByRole('button', { name: '生成视觉方案' }))
    await waitFor(() => expect(repository.getGeneration).toHaveBeenCalledTimes(1))
    authMock.useAuth.mockReturnValue(auth('user-b'))
    view.rerender(<CommerceStudioPage repository={repository} pollIntervalMs={5} />)
    await act(async () => pending.resolve(generation({ resultData: { ...result, productSummary: 'A 的旧轮询结果' } })))
    expect(screen.queryByText('A 的旧轮询结果')).not.toBeInTheDocument()
    expect(screen.getByLabelText('产品名称')).toHaveValue('')
  })

  it('keeps rerun disabled while another accepted generation is active', async () => {
    const oldProject = project({ id: 'old-project', name: '旧商品' })
    const oldGeneration = generation({ id: 'old-generation', projectId: 'old-project' })
    const repository = makeRepository({
      createProject: vi.fn().mockResolvedValue(project({ id: 'active-project' })),
      getGeneration: vi.fn().mockResolvedValue(generation({ id: 'active-generation', projectId: 'active-project', status: 'processing', resultData: null })),
      listProjects: vi.fn().mockResolvedValue([oldProject]), listGenerations: vi.fn().mockResolvedValue([oldGeneration]),
    })
    render(<CommerceStudioPage repository={repository} pollIntervalMs={1000} />)
    await userEvent.type(screen.getByLabelText('产品名称'), '新商品')
    await userEvent.upload(screen.getByLabelText('上传产品图'), new File(['x'], 'new.png', { type: 'image/png' }))
    await advanceToConfirmation()
    await userEvent.click(screen.getByRole('button', { name: '生成视觉方案' }))
    await openHistoryResult('旧商品')
    expect(screen.getAllByRole('button', { name: '基于此方向重做' })[0]).toBeDisabled()
    expect(screen.getByRole('button', { name: '新建项目' })).toBeDisabled()
    expect(repository.startGeneration).toHaveBeenCalledTimes(1)
  })

  it('binds rerun to the newly completed live product after viewing old history during processing', async () => {
    const pending = deferred<CommerceGeneration>()
    const oldProject = project({ id: 'old-project', name: '旧商品', inputData: { desiredStyle: '旧风格' } })
    const repository = makeRepository({
      createProject: vi.fn().mockResolvedValue(project({ id: 'new-project', name: '新商品' })),
      getGeneration: vi.fn(() => pending.promise),
      listProjects: vi.fn().mockResolvedValue([oldProject]),
      listGenerations: vi.fn().mockResolvedValue([generation({ id: 'old-generation', projectId: 'old-project' })]),
    })
    render(<CommerceStudioPage repository={repository} pollIntervalMs={5} />)
    await userEvent.type(screen.getByLabelText('产品名称'), '新商品')
    await userEvent.upload(screen.getByLabelText('上传产品图'), new File(['x'], 'new.png', { type: 'image/png' }))
    await advanceToConfirmation()
    await userEvent.click(screen.getByRole('button', { name: '生成视觉方案' }))
    await openHistoryResult('旧商品')
    await act(async () => pending.resolve(generation({ id: 'generation-1', projectId: 'new-project', resultData: { ...result, productSummary: '新方案' } })))
    await userEvent.click((await screen.findAllByRole('button', { name: '基于此方向重做' }))[0])
    expect(await screen.findByDisplayValue('新商品')).toBeInTheDocument()
    expect(screen.queryByDisplayValue('旧商品')).not.toBeInTheDocument()
  })

  it('never passes account A rerun draft or note into account B first render', async () => {
    const repository = makeRepository()
    const view = render(<CommerceStudioPage repository={repository} />)
    await openHistoryResult('保温杯')
    await userEvent.click(screen.getAllByRole('button', { name: '基于此方向重做' })[0])
    expect(screen.getByDisplayValue('保温杯')).toBeInTheDocument()
    authMock.useAuth.mockReturnValue(auth('user-b'))
    view.rerender(<CommerceStudioPage repository={repository} />)
    expect(screen.getByLabelText('产品名称')).toHaveValue('')
    expect(screen.queryByText(/已选择“主图方向 1”/)).not.toBeInTheDocument()
  })

  it('seeds a manual rerun draft with direction details and never starts automatically', async () => {
    const repository = makeRepository()
    render(<CommerceStudioPage repository={repository} />)
    await openHistoryResult('保温杯')
    await userEvent.click(screen.getAllByRole('button', { name: '基于此方向重做' })[0])
    expect(await screen.findByDisplayValue(/主图方向 1/)).toBeInTheDocument()
    expect(screen.getByDisplayValue(/image prompt 1/)).toBeInTheDocument()
    expect(repository.startGeneration).not.toHaveBeenCalled()
    await userEvent.upload(screen.getByLabelText('上传产品图'), new File(['x'], 'rerun.png', { type: 'image/png' }))
    await advanceToConfirmation()
    await userEvent.click(screen.getByRole('button', { name: '生成视觉方案' }))
    await waitFor(() => expect(repository.createProject).toHaveBeenCalledTimes(1))
    expect(repository.createProject).toHaveBeenCalledWith(expect.objectContaining({
      mode: 'professional', name: '保温杯', desiredStyle: expect.stringContaining('主图方向 1'), notes: expect.stringContaining('image prompt 1'),
    }))
  })

  it('applies an explicit draft seed to the controlled project form', async () => {
    render(<CommerceProjectForm onSubmitted={vi.fn()} draftKey="seed-1" initialDraft={{ mode: 'professional', name: 'Seed 商品', platform: 'wildberries', desiredStyle: 'Seed 方向', notes: 'Seed prompt', files: [] }} />)
    expect(await screen.findByDisplayValue('Seed 商品')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Seed 方向')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Seed prompt')).toBeInTheDocument()
  })
})
