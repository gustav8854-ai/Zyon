export interface ConversationStream {
  stream: MediaStream
  source: 'both' | 'system' | 'mic'
  stop: () => void
}

async function getMic(): Promise<MediaStream | null> {
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
  } catch {
    return null
  }
}

// Áudio do sistema (loopback): ouve o interlocutor. O main concede via
// setDisplayMediaRequestHandler ({ video, audio: 'loopback' }).
async function getSystemAudio(): Promise<MediaStream | null> {
  try {
    const s = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true })
    // Só queremos o áudio; descarta o vídeo imediatamente.
    s.getVideoTracks().forEach((t) => {
      t.stop()
      s.removeTrack(t)
    })
    return s.getAudioTracks().length ? s : null
  } catch {
    return null
  }
}

/**
 * Captura a CONVERSA INTEIRA: seu microfone + o áudio do sistema (a outra
 * pessoa), mixados num único stream para a transcrição. Degrada com
 * elegância: se o loopback falhar, usa só o microfone.
 */
export async function captureConversationStream(): Promise<ConversationStream> {
  const [mic, sys] = await Promise.all([getMic(), getSystemAudio()])
  const inputs = [mic, sys].filter((s): s is MediaStream => !!s && s.getAudioTracks().length > 0)

  if (inputs.length === 0) {
    throw new Error('Sem acesso ao microfone nem ao áudio do sistema.')
  }

  const stopInputs = () => inputs.forEach((s) => s.getTracks().forEach((t) => t.stop()))

  if (inputs.length === 1) {
    const only = inputs[0]!
    return {
      stream: only,
      source: only === sys ? 'system' : 'mic',
      stop: stopInputs
    }
  }

  // Mixa microfone + sistema via Web Audio.
  const ctx = new AudioContext()
  const dest = ctx.createMediaStreamDestination()
  for (const input of inputs) {
    ctx.createMediaStreamSource(input).connect(dest)
  }

  return {
    stream: dest.stream,
    source: 'both',
    stop: () => {
      stopInputs()
      void ctx.close()
    }
  }
}
