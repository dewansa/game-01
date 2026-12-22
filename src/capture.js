import { recordingAudio } from './audio.js'

// Capture only the game canvas. The renderer omits all instruments and markers
// while active. Controls and the recording indicator live in the DOM.
let active
export const recording = () => Boolean(active)
export function stopRecording() {
  if (!active) return
  const recorder = active
  active = null
  if (recorder.state !== 'inactive') recorder.stop()
}

export function startRecording(canvas, notify) {
  if (!window.MediaRecorder || !canvas.captureStream) {
    notify('Video capture unavailable. Try a current Chrome or Firefox browser.')
    return
  }
  const chunks = []
  let sound, stream
  function release() {
    sound?.disconnect()
    stream?.getTracks().forEach((track) => track.stop())
  }
  try {
    stream = canvas.captureStream(30)
    sound = recordingAudio()
    if (sound) stream.addTrack(sound.track)
    const recorder = new MediaRecorder(stream, { videoBitsPerSecond: 8000000 })
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    recorder.onstop = () => {
      if (active === recorder) active = null
      release()
      if (!chunks.length) return notify('No frames captured. Try a longer clip.')
      const type = chunks[0].type
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob(chunks, { type }))
      link.download = 'PGR-' + Date.now() + (type.includes('mp4') ? '.mp4' : '.webm')
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 60000)
    }
    recorder.onerror = () => notify('Recording interrupted')
    recorder.start(1000)
    active = recorder
  } catch {
    release()
    notify('Unable to start video capture in this browser.')
  }
}
