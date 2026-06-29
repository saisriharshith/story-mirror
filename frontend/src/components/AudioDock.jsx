import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Play,
  Pause,
  Speaker,
  GaugeCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'

export default function AudioDock({ audioUrl, ttsEngine, onEnded, language }) {
  const audioRef = useRef(null)
  const togglePlayRef = useRef(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [audioDuration, setAudioDuration] = useState(0)
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0)
  const [isExpanded, setIsExpanded] = useState(false)

  useEffect(() => {
    if (audioRef.current && audioUrl) {
      audioRef.current.playbackRate = playbackSpeed
    }
  }, [playbackSpeed, audioUrl])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!audioRef.current || !audioUrl) return
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault()
        togglePlayRef.current?.()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        audioRef.current.currentTime = Math.min(audioRef.current.currentTime + 5, audioDuration)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        audioRef.current.currentTime = Math.max(audioRef.current.currentTime - 5, 0)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [audioUrl, audioDuration])

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime)
    }
  }

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setAudioDuration(audioRef.current.duration)
      audioRef.current.playbackRate = playbackSpeed
    }
  }

  const togglePlay = () => {
    if (!audioRef.current) return
    if (isPlaying) {
      audioRef.current.pause()
      setIsPlaying(false)
    } else {
      audioRef.current.playbackRate = playbackSpeed
      audioRef.current.play()
      setIsPlaying(true)
    }
  }

  useEffect(() => {
    togglePlayRef.current = togglePlay
  }, [togglePlay])

  const handleProgressClick = (e) => {
    if (!audioRef.current || audioDuration === 0) return
    const rect = e.currentTarget.getBoundingClientRect()
    const clickX = e.clientX - rect.left
    const clickPercent = clickX / rect.width
    const newTime = clickPercent * audioDuration
    audioRef.current.currentTime = newTime
    setCurrentTime(newTime)
  }

  const handleSpeedChange = (speed) => {
    setPlaybackSpeed(speed)
    if (audioRef.current) {
      audioRef.current.playbackRate = speed
    }
  }

  const formatTime = (secs) => {
    if (isNaN(secs)) return '0:00'
    const m = Math.floor(secs / 60)
    const s = Math.floor(secs % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  const handleEnded = () => {
    setIsPlaying(false)
    if (onEnded) onEnded()
  }

  const progress = audioDuration > 0 ? (currentTime / audioDuration) * 100 : 0
  const langLabel =
    language === 'hi' ? 'Hindi' : language === 'te' ? 'Telugu' : 'English'

  const speeds = [0.75, 1.0, 1.25, 1.5, 2.0]

  return (
    <AnimatePresence>
      {audioUrl && (
        <>
          <audio
            ref={audioRef}
            src={audioUrl}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={handleEnded}
            autoPlay
          />

          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="audio-dock fixed bottom-0 left-0 right-0"
          >
            <div className="mx-auto max-w-[720px] px-4 pb-4">
              <motion.div
                layout
                className="audio-dock-card"
              >
                {/* Progress Bar */}
                <div
                  className="audio-dock-progress"
                  onClick={handleProgressClick}
                  role="slider"
                  aria-label="Audio progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progress)}
                  aria-valuetext={`${formatTime(currentTime)} of ${formatTime(audioDuration)}`}
                >
                  <div
                    className="audio-dock-progress-fill"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <div className="audio-dock-controls">
                  {/* Left: Info */}
                  <motion.div layout className="audio-dock-info">
                    <div className="audio-dock-info-icon">
                      <Speaker className="w-4 h-4 text-accent-light" />
                    </div>
                    <div className="audio-dock-info-text">
                      <div className="audio-dock-info-title">
                        {langLabel} Narration
                      </div>
                      <div className="audio-dock-info-engine">
                        {ttsEngine || 'Neural TTS'}
                      </div>
                    </div>
                  </motion.div>

                  {/* Center: Controls */}
                  <div className="audio-dock-player">
                    <span className="audio-dock-time">
                      {formatTime(currentTime)}
                    </span>

                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={togglePlay}
                      className="audio-dock-play"
                      aria-label={isPlaying ? 'Pause narration' : 'Play narration'}
                    >
                      {isPlaying ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4 ml-0.5" />
                      )}
                    </motion.button>

                    <span className="audio-dock-time">
                      {formatTime(audioDuration)}
                    </span>
                  </div>

                  {/* Right: Speed + Expand */}
                  <motion.div layout className="audio-dock-speed">
                    <AnimatePresence mode="wait">
                      {isExpanded ? (
                        <motion.div
                          key="expanded"
                          initial={{ opacity: 0, width: 0 }}
                          animate={{ opacity: 1, width: 'auto' }}
                          exit={{ opacity: 0, width: 0 }}
                          className="audio-dock-speed-options"
                        >
                          {speeds.map((speed) => (
                            <motion.button
                              key={speed}
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => handleSpeedChange(speed)}
                              className={`audio-dock-speed-btn ${playbackSpeed === speed ? 'audio-dock-speed-btn--active' : ''}`}
                              aria-label={`Playback speed ${speed}x`}
                            >
                              {speed}x
                            </motion.button>
                          ))}
                        </motion.div>
                      ) : (
                        <motion.div
                          key="collapsed"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                        >
                          <div className="audio-dock-speed-current">
                            <GaugeCircle className="w-3 h-3" />
                            {playbackSpeed}x
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setIsExpanded(!isExpanded)}
                      className="audio-dock-expand"
                      aria-label={isExpanded ? 'Collapse speed options' : 'Expand speed options'}
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronUp className="w-3.5 h-3.5" />
                      )}
                    </motion.button>
                  </motion.div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}