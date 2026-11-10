type CommerceStudioHeaderProps = {
  creditsLabel: string;
  authenticated: boolean;
  accountLabel?: string;
  historyCount: number | null;
  onOpenHistory: () => void;
  onNewProject?: () => void;
  newProjectDisabled?: boolean;
};

export function CommerceStudioHeader({
  creditsLabel,
  authenticated,
  accountLabel,
  historyCount,
  onOpenHistory,
  onNewProject,
  newProjectDisabled = false,
}: CommerceStudioHeaderProps) {
  return (
    <header className="commerce-studio-header">
      <div className="commerce-studio-brand">
        <span className="commerce-studio-mark" aria-hidden="true">✦</span>
        <div>
        <h1>AI 电商视觉工作台</h1>
        <p>主图创意 · 详情分镜 · 作图提示词</p>
        </div>
      </div>
      <div className="commerce-studio-tools">
        <p>
          <span>可用额度</span>
          <strong>{creditsLabel}</strong>
        </p>
        {authenticated && (
          <button type="button" onClick={onOpenHistory} aria-haspopup="dialog" className="commerce-studio-history-button">
            历史项目 <span>{historyCount ?? "查看"}</span>
          </button>
        )}
        {authenticated && onNewProject && (
          <button type="button" className="commerce-studio-new" onClick={onNewProject} disabled={newProjectDisabled}
            title={newProjectDisabled ? '请先处理当前任务' : undefined}>
            <span aria-hidden="true">＋</span> 新建项目
          </button>
        )}
        {authenticated && accountLabel && <span className="sr-only">已通过 {accountLabel} 登录</span>}
      </div>
    </header>
  );
}
