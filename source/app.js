import { h } from 'preact'
import { useState } from 'preact/hooks'
import { Settings } from './components/settings.js'
import { Transcription } from './components/transcription.js'

export function App() {
  const [currentView, setCurrentView] = useState('settings')
  const [selectedDevice, setSelectedDevice] = useState(null)

  const handleStartRecording = (device) => {
    setSelectedDevice(device)
    setCurrentView('transcription')
  }

  const handleBackToSettings = () => {
    setCurrentView('settings')
  }

  return h('div', { class: 'min-h-screen bg-gray-900 text-white' },
    currentView === 'settings'
      ? h(Settings, { onStart: handleStartRecording })
      : h(Transcription, {
          device: selectedDevice,
          onBack: handleBackToSettings
        })
  )
}
