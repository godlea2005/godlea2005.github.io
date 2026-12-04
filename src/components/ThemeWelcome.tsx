import { useState } from 'react'
import './theme-welcome.css'

type Props = {
  onAccept: () => void
  onDismiss: (permanent: boolean) => void
}

export function ThemeWelcome({ onAccept, onDismiss }: Props) {
  const [neverAsk, setNeverAsk] = useState(false)
  return (
    <section className="theme-welcome" aria-labelledby="theme-welcome-title">
      <div className="theme-welcome-heading">
        <span aria-hidden="true">☼</span>
        <h2 id="theme-welcome-title">外观偏好</h2>
      </div>
      <p>是否跟随系统自动切换浅色／深色？</p>
      <small>也可以随时在右上角设置中调整。</small>
      <div className="theme-welcome-footer">
        <label>
          <input type="checkbox" checked={neverAsk} onChange={event => setNeverAsk(event.target.checked)} />
          不再提示
        </label>
        <div className="theme-welcome-actions">
          <button type="button" onClick={() => onDismiss(neverAsk)}>暂不</button>
          <button type="button" className="theme-welcome-accept" onClick={onAccept}>是，跟随系统</button>
        </div>
      </div>
    </section>
  )
}
