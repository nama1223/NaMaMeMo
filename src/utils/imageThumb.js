// サムネイル生成: WebPを優先し、書き出せない環境（Safari等）ではJPEGにフォールバックする
// Safariはcanvas.toBlob('image/webp')を頼むと黙ってPNGを返すため、返ってきたtypeを必ず確認する

export function canvasToThumbBlob(canvas, { webpQuality = 0.75, jpegQuality = 0.75, hasAlpha = false } = {}) {
  return new Promise(resolve => {
    canvas.toBlob(blob => {
      if (blob && blob.type === 'image/webp') { resolve(blob); return }
      if (hasAlpha) {
        // 透過を保つ必要がある場合はPNGのまま（JPEGにすると背景が潰れる）
        resolve(blob)
        return
      }
      canvas.toBlob(jpegBlob => resolve(jpegBlob || blob), 'image/jpeg', jpegQuality)
    }, 'image/webp', webpQuality)
  })
}

export function thumbExtFromType(type) {
  if (type === 'image/webp') return 'webp'
  if (type === 'image/png') return 'png'
  return 'jpg'
}
