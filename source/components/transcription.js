import { h } from 'preact'
import { useState, useEffect, useRef } from 'preact/hooks'

export function Transcription({ device, onBack }) {
  const [isRecording, setIsRecording] = useState(false)
  const [transcripts, setTranscripts] = useState([])
  const [interimResult, setInterimResult] = useState('')
  const [error, setError] = useState(null)
  const recognitionRef = useRef(null)
  const transcriptEndRef = useRef(null)
  const isRecordingRef = useRef(false)

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
    }
  }, [])

  useEffect(() => {
    function handleBeforeUnload(event) {
      if (isRecordingRef.current) {
        event.preventDefault()
        event.returnValue = ''
      }
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [])

  useEffect(() => {
    if (transcriptEndRef.current) {
      transcriptEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [transcripts, interimResult])

  function startRecording() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setError('お使いのブラウザはWeb Speech APIに対応していません。Chromeをお使いください。')
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = 'ja-JP'
    recognition.continuous = true
    recognition.interimResults = true

    recognition.onstart = () => {
      isRecordingRef.current = true
      setIsRecording(true)
      setError(null)
    }

    recognition.onresult = (event) => {
      let interim = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        if (result.isFinal) {
          const text = result[0].transcript.trim()
          if (text) {
            const timestamp = new Date().toLocaleTimeString('ja-JP', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit'
            })
            setTranscripts(previous => [...previous, {
              text,
              timestamp,
              confidence: result[0].confidence
            }])
          }
        } else {
          interim += result[0].transcript
        }
      }
      setInterimResult(interim)
    }

    recognition.onerror = (event) => {
      if (event.error === 'no-speech') {
        return
      }
      setError(`エラーが発生しました: ${event.error}`)
      isRecordingRef.current = false
      setIsRecording(false)
    }

    recognition.onend = () => {
      if (isRecordingRef.current) {
        recognition.start()
      }
    }

    recognitionRef.current = recognition
    recognition.start()
  }

  function stopRecording() {
    isRecordingRef.current = false
    setIsRecording(false)
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
    setInterimResult('')
  }

  function handleBack() {
    stopRecording()
    onBack()
  }

  async function copyPrompt() {
    const conversationText = transcripts.map(item => `[${item.timestamp}] ${item.text}`).join('\n')
    const prompt = `この会話の内容を要約してください。

${conversationText}`

    try {
      await navigator.clipboard.writeText(prompt)
    } catch (error) {
      console.error('Failed to copy:', error)
    }
  }

  return h('div', { class: 'flex flex-col h-screen' },
    h('header', { class: 'flex items-center justify-between p-4 border-b border-gray-800' },
      h('button', {
        class: 'text-gray-400 hover:text-white',
        onClick: handleBack
      }, '← 設定に戻る'),
      h('div', { class: 'text-center' },
        h('h1', { class: 'text-xl font-bold' }, 'an_a'),
        h('p', { class: 'text-sm text-gray-500' }, device?.label || 'Unknown Device')
      ),
      h('div', { class: 'w-24' })
    ),

    h('main', { class: 'flex-1 overflow-y-auto p-4' },
      error && h('div', { class: 'bg-red-900/50 text-red-300 p-3 rounded-lg mb-4' }, error),

      transcripts.length === 0 && !interimResult && !isRecording &&
        h('div', { class: 'text-center text-gray-500 mt-20' },
          h('p', { class: 'text-lg' }, '「収録開始」を押して文字起こしを始めてください'),
          h('p', { class: 'text-sm mt-2' }, 'Web Speech APIが音声を認識してリアルタイムで表示します')
        ),

      transcripts.length === 0 && !interimResult && isRecording &&
        h('div', { class: 'text-center text-gray-500 mt-20' },
          h('p', { class: 'text-lg' }, '音声を待機中...'),
          h('p', { class: 'text-sm mt-2' }, '話し始めると文字起こしが表示されます')
        ),

      h('div', { class: 'space-y-4' },
        transcripts.map((item, index) =>
          h('div', { key: index, class: 'flex gap-3' },
            h('span', { class: 'text-sm text-blue-400 font-mono whitespace-nowrap pt-0.5' }, item.timestamp),
            h('div', { class: 'flex-1 bg-gray-800 rounded-lg p-3' },
              h('p', { class: 'text-white leading-relaxed' }, item.text)
            )
          )
        ),
        interimResult && h('div', { class: 'flex gap-3' },
          h('span', { class: 'text-sm text-gray-500 font-mono whitespace-nowrap pt-0.5' }, '...'),
          h('div', { class: 'flex-1 bg-gray-800/50 rounded-lg p-3 border border-dashed border-gray-700' },
            h('p', { class: 'text-gray-400 italic leading-relaxed' }, interimResult)
          )
        ),
        h('div', { ref: transcriptEndRef })
      )
    ),

    h('footer', { class: 'p-4 border-t border-gray-800' },
      h('div', { class: 'flex gap-4' },
        isRecording
          ? h('button', {
              class: 'flex-1 py-3 bg-red-600 rounded-lg font-medium hover:bg-red-700 transition-colors',
              onClick: stopRecording
            }, '⏹ 終了')
          : h('button', {
              class: 'flex-1 py-3 bg-blue-600 rounded-lg font-medium hover:bg-blue-700 transition-colors',
              onClick: startRecording
            }, '⏺ 収録開始'),
        transcripts.length > 0 && h('button', {
          class: 'py-3 px-6 bg-gray-700 rounded-lg font-medium hover:bg-gray-600 transition-colors',
          onClick: copyPrompt
        }, 'プロンプトをコピー')
      )
    )
  )
}
