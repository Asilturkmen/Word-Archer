import React, { useEffect, useRef } from 'react'
import { World } from '../world/index.js'

// 3B sahnenin tuvali ve kelime levhaları. Dünya bir kez kurulur ve ekranlar arasında yaşar;
// StrictMode'un çift bağlaması ikinci bir WebGL bağlamı açmasın diye modül düzeyinde tutulur.
let boot = null

export default function Stage({ onReady, onProgress, onFail }) {
  const canvas = useRef(null), plaques = useRef(null)
  useEffect(() => {
    let alive = true
    if (!boot) {
      let world
      try { world = new World(canvas.current) } catch (e) { console.error(e); onFail('webgl'); return }
      if (import.meta.env.DEV) window.__world = world
      // Yazı tipleri 3B harf dokusuna ve levha ölçülerine girdiği için sahneyle birlikte beklenir
      const fonts = Promise.all([
        document.fonts?.load('800 46px "Kufam Variable"', 'ABCÇŞİ'),
        document.fonts?.load('700 21px "Atkinson Hyperlegible Next Variable"', 'abcçşı'),
      ]).catch(() => {})
      const ready = Promise.all([world.load(import.meta.env.BASE_URL, onProgress), fonts])
        .then(() => { world.fx.letters.draw(); return world.warmUp() })
        .then(() => world.start())
      boot = { world, ready }
    }
    const { world, ready } = boot
    world.labels.attach(plaques.current)
    ready.then(() => alive && onReady(world), (e) => { console.error(e); boot = null; if (alive) onFail('load') })
    return () => { alive = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Ekran klavyesi açılınca sahne görünen alana sığsın
  useEffect(() => {
    const vv = window.visualViewport, root = document.documentElement.style
    const fit = () => {
      root.setProperty('--app-h', `${Math.round(vv ? vv.height : window.innerHeight)}px`)
      root.setProperty('--app-y', `${Math.round(vv ? vv.offsetTop : 0)}px`)
      if (boot?.world.env) boot.world.resize()
    }
    fit()
    window.addEventListener('resize', fit)
    vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit)
    return () => { window.removeEventListener('resize', fit); vv?.removeEventListener('resize', fit); vv?.removeEventListener('scroll', fit) }
  }, [])

  return (
    <div className="stage" aria-hidden="true">
      <canvas ref={canvas} />
      <div className="plaques" ref={plaques} />
    </div>
  )
}
