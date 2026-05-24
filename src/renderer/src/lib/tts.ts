// Voz (ElevenLabs). A chave é buscada sob demanda no main — nunca fica no renderer.
export async function speakText(text: string): Promise<void> {
  try {
    const apiKey = await window.electron.getElevenLabsKey()
    if (!apiKey) return
    const res = await fetch(
      'https://api.elevenlabs.io/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM',
      {
        method: 'POST',
        headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text.slice(0, 800),
          model_id: 'eleven_multilingual_v2',
          voice_settings: { stability: 0.5, similarity_boost: 0.8 }
        })
      }
    )
    if (!res.ok) return
    const url = URL.createObjectURL(await res.blob())
    const audio = new Audio(url)
    await audio.play()
    audio.onended = () => URL.revokeObjectURL(url)
  } catch {
    /* TTS é opcional — falha silenciosa */
  }
}
