import { soundtrack } from './audio.js'

// Only the road canvas goes to the encoder. Controls stay usable in the DOM.
export function startRecording(canvas, notify) {
  if (!canvas.captureStream || !window.MediaRecorder) {
    throw Error('Recording unavailable in this browser')
  }
  const stream = canvas.captureStream(30)
  const sound = soundtrack()
  if (sound) stream.addTrack(sound)
  const release = () => stream.getTracks().forEach((track) => track.stop())
  try {
    const mimeType = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find((type) =>
      MediaRecorder.isTypeSupported(type),
    )
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 9000000 })
    const parts = []
    recorder.ondataavailable = (e) => {
      if (e.data.size) parts.push(e.data)
    }
    recorder.onstop = () => {
      release()
      if (!parts.length) return notify('No video captured')
      const a = document.createElement('a')
      const ext = recorder.mimeType.includes('mp4') ? 'mp4' : 'webm'
      a.download = 'PGR-' + Date.now() + '.' + ext
      a.href = URL.createObjectURL(new Blob(parts, { type: recorder.mimeType }))
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 60000)
      notify('Recording finished · Check downloads')
    }
    recorder.onerror = () => notify('Recording interrupted')
    recorder.start(1000)
    return recorder
  } catch (e) {
    release()
    throw e
  }
}
