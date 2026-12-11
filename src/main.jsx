import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { DialogProvider } from './components/DialogProvider'

// ── Service Worker 登録（workbox-window経由） ──
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  import('workbox-window').then(({ Workbox }) => {
    const wb = new Workbox(import.meta.env.BASE_URL + 'sw.js', {
      scope: import.meta.env.BASE_URL,
      // sw.js自体をHTTPキャッシュから読まない（更新検知の遅れを防ぐ）
      updateViaCache: 'none',
    })
    // usePWA.js が参照できるようにグローバルに保存
    window.__wb = wb

    // SWからのメッセージ受信
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data?.type === 'NAVIGATE_TO_NODE') {
        window.dispatchEvent(new CustomEvent('namamemo-navigate-node', { detail: event.data }))
      }
    })

    // 新しいSWが待機状態になったらアプリ側へ知らせる（更新バナー表示用）
    const notifyWaiting = () => {
      window.dispatchEvent(new CustomEvent('namamemo-sw-update'))
      // 白画面などでバナーを押せない事態を避けるため、待機中の新版は自動で適用する
      if (navigator.serviceWorker.controller && !sessionStorage.getItem('namamemo-sw-auto-applied')) {
        sessionStorage.setItem('namamemo-sw-auto-applied', '1')
        navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true })
        wb.messageSkipWaiting()
      }
    }
    wb.addEventListener('waiting', notifyWaiting)
    wb.addEventListener('externalwaiting', notifyWaiting)

    wb.register().then(reg => {
      if (!reg) return
      window.__swRegistration = reg
      if (reg.waiting && navigator.serviceWorker.controller) notifyWaiting()
      // PWAは長く開きっぱなしになるため、定期的に更新確認する
      const checkUpdate = () => { reg.update().catch(() => {}) }
      setInterval(checkUpdate, 30 * 60 * 1000)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkUpdate()
      })
    }).catch(err => console.warn('[NaMaMeMo] SW登録失敗:', err))
  })
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <DialogProvider>
      <App />
    </DialogProvider>
  </StrictMode>,
)
