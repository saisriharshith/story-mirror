import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  Sparkles,
  BookOpen,
  PenLine,
  Upload,
  Languages,
  Wand2,
  BookMarked,
  Cpu,
  PanelRightOpen,
  PanelLeftOpen,
  ScrollText,
  Mic,
} from 'lucide-react'
import './App.css'
import { mockFeedback } from './mockFeedback'
import Sidebar from './components/Sidebar'
import InsightsPanel from './components/InsightsPanel'
import AudioDock from './components/AudioDock'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

function App() {
  // ── Drafts State ──
  const [drafts, setDrafts] = useState(() => {
    const saved = localStorage.getItem('storymirror-drafts-list')
    if (saved) {
      try {
        return JSON.parse(saved)
      } catch {
        // ignore
      }
    }
    return [
      {
        id: '1',
        title: 'The Lighthouse Keeper',
        content:
          'The old lighthouse keeper climbed the winding stairs for the last time. His knees were stiff and his breath came in short, raspy gasps, but the light had to be lit. Below, the ocean crashed against the jagged black rocks of the cove, throwing cold foam high into the air. He felt a deep sense of peace. For forty years he had watched over this stretch of coast. Now, a new modern automated light would replace his labor. The village elders had offered him a pension and a warm cottage on the mainland, yet he could not imagine a life away from the rhythmic roar of the waves.',
      },
    ]
  })

  const [activeDraftId, setActiveDraftId] = useState(() => drafts[0]?.id || '1')
  const [storyText, setStoryText] = useState(
    () => drafts.find((d) => d.id === activeDraftId)?.content || '',
  )

  // ── UI State ──
  const [editorMode, setEditorMode] = useState('write')
  const [uploadError, setUploadError] = useState('')
  const [language, setLanguage] = useState('en')
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isInsightsOpen, setIsInsightsOpen] = useState(false)

  // ── TTS State ──
  const [audioUrl, setAudioUrl] = useState(null)
  const [ttsEngine, setTtsEngine] = useState(null)

  // ── AI Feedback State ──
  const emptyFeedbackMsg =
    'Write or select a draft, then click "Analyze" to inspect pacing bottlenecks, clarity slips, and emotional triggers.'
  const [readerFeedback, setReaderFeedback] = useState(emptyFeedbackMsg)
  const [selectedItem, setSelectedItem] = useState(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  // ── Search ──
  const [searchQuery, setSearchQuery] = useState('')

  // ── Metrics ──
  const [metrics, setMetrics] = useState({
    offline_mode: true,
    cpu_only: true,
    last_inference_time_seconds: 0,
    last_tts_time_seconds: 0,
    cpu_usage_percent: 0,
    memory_usage_mb: 0,
    model: 'qwen2.5:1.5b',
    runtime: 'Ollama CPU mode',
  })

  // ── Word Count ──
  const wordCount = storyText.trim()
    ? storyText.trim().split(/\s+/).length
    : 0

  // ── Persist Drafts ──
  const persistDrafts = useCallback((updated) => {
    setDrafts(updated)
    localStorage.setItem('storymirror-drafts-list', JSON.stringify(updated))
  }, [])

  // ── Draft Selection ──
  const selectDraft = useCallback(
    (id) => {
      setActiveDraftId(id)
      const current = drafts.find((d) => d.id === id)
      if (current) setStoryText(current.content)
      setReaderFeedback(emptyFeedbackMsg)
      setSelectedItem(null)
      setAudioUrl(null)
      setTtsEngine(null)
    },
    [drafts],
  )

  // ── Text Change ──
  const handleTextChange = useCallback(
    (e) => {
      const text = e.target.value
      setStoryText(text)
      const firstLine = text.trim().split('\n')[0]
      const cleanTitle = firstLine
        ? firstLine.substring(0, 26) + (firstLine.length > 26 ? '...' : '')
        : 'Untitled Draft'
      const updated = drafts.map((d) =>
        d.id === activeDraftId ? { ...d, content: text, title: cleanTitle } : d,
      )
      persistDrafts(updated)
    },
    [drafts, activeDraftId, persistDrafts],
  )

  // ── New Story ──
  const handleNewStory = useCallback(() => {
    const newId = Date.now().toString()
    const newDraft = {
      id: newId,
      title: `Untitled Draft ${drafts.length + 1}`,
      content: '',
    }
    const updated = [...drafts, newDraft]
    persistDrafts(updated)
    setActiveDraftId(newId)
    setStoryText('')
    setReaderFeedback(emptyFeedbackMsg)
    setSelectedItem(null)
    setAudioUrl(null)
    setTtsEngine(null)
    setEditorMode('write')
    setIsSidebarOpen(false)
  }, [drafts, persistDrafts])

  // ── Delete Story ──
  const handleDeleteStory = useCallback(
    (id, event) => {
      event.stopPropagation()
      if (drafts.length <= 1) return
      const updated = drafts.filter((d) => d.id !== id)
      persistDrafts(updated)
      if (activeDraftId === id) {
        const nextId = updated[0].id
        setActiveDraftId(nextId)
        setStoryText(updated[0].content)
        setReaderFeedback(emptyFeedbackMsg)
        setSelectedItem(null)
        setAudioUrl(null)
        setTtsEngine(null)
      }
    },
    [drafts, activeDraftId, persistDrafts],
  )

  // ── File Upload ──
  const handleFileUpload = useCallback(
    async (event) => {
      const file = event.target.files?.[0]
      const input = event.currentTarget
      if (!file) return
      if (!file.name.toLowerCase().endsWith('.txt')) {
        setUploadError('Please upload a .txt file.')
        input.value = ''
        return
      }
      try {
        const text = await file.text()
        setStoryText(text)
        setUploadError('')
        setReaderFeedback('Run analysis to see reader feedback.')
        setAudioUrl(null)
        setTtsEngine(null)
        setEditorMode('write')
        const updated = drafts.map((d) => {
          if (d.id === activeDraftId) {
            const firstLine = text.trim().split('\n')[0]
            const cleanTitle = firstLine
              ? firstLine.substring(0, 26) +
                (firstLine.length > 26 ? '...' : '')
              : 'Uploaded Draft'
            return { ...d, content: text, title: cleanTitle }
          }
          return d
        })
        persistDrafts(updated)
      } catch {
        setUploadError(
          'Could not read the selected file. Please try another .txt file.',
        )
      } finally {
        input.value = ''
      }
    },
    [drafts, activeDraftId, persistDrafts],
  )

  // ── Metrics ──
  const fetchMetrics = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/metrics`)
      if (res.ok) {
        const data = await res.json()
        setMetrics(data)
      }
    } catch {
      /* offline */
    }
  }, [])

  // ── Analyze Story ──
  const handleAnalyzeStory = useCallback(async () => {
    if (!storyText.trim()) {
      setReaderFeedback('Please write or paste a story first.')
      return
    }
    setIsAnalyzing(true)
    setSelectedItem(null)
    setReaderFeedback('Analyzing story locally using CPU Ollama server...')
    try {
      const res = await fetch(`${API_BASE_URL}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ story_text: storyText }),
      })
      if (!res.ok) throw new Error(`Server returned status ${res.status}`)
      const data = await res.json()
      setReaderFeedback(data)
      setEditorMode('preview')
      fetchMetrics()
    } catch (err) {
      console.warn('Ollama analyzer error:', err)
      setReaderFeedback(
        'Failed to reach local Ollama client. Offline Fallback Mode loaded.\n\nEnsure backend and Ollama CPU service (qwen2.5:1.5b) are running.',
      )
      window.setTimeout(() => {
        setReaderFeedback(mockFeedback)
        setEditorMode('preview')
      }, 1000)
    } finally {
      setIsAnalyzing(false)
    }
  }, [storyText, fetchMetrics])

  // ── Narrate Story ──
  const handleNarrateStory = useCallback(async () => {
    if (!storyText.trim()) {
      setReaderFeedback('Please write or paste a story first.')
      return
    }
    setReaderFeedback('Generating neural speech offline...')
    setAudioUrl(null)
    setTtsEngine(null)
    try {
      const res = await fetch(`${API_BASE_URL}/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ story_text: storyText, language }),
      })
      if (!res.ok) throw new Error(`Server returned status ${res.status}`)
      const data = await res.json()
      if (data.audio_file) {
        const filename = data.audio_file.split('/').pop().split('\\').pop()
        setAudioUrl(`${API_BASE_URL}/audio/${filename}`)
        setTtsEngine(data.tts_engine)
        setReaderFeedback(
          'Speech narration generated locally using CPU ONNX.',
        )
      } else {
        throw new Error(data.status || 'Unknown error')
      }
      fetchMetrics()
    } catch (err) {
      setReaderFeedback(
        `Narration failed: ${err.message}. Running local say utility...`,
      )
    }
  }, [storyText, language, fetchMetrics])

  // ── Rephrase Selection ──
  const handleRephraseSelection = useCallback(async () => {
    const textarea = document.querySelector('[data-editor-textarea]')
    if (!textarea) return
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selectedText = storyText.substring(start, end).trim()
    if (!selectedText) {
      alert('Please highlight a phrase or sentence in the editor first.')
      return
    }
    setIsAnalyzing(true)
    setSelectedItem(null)
    setReaderFeedback('Generating rephrase options offline...')
    try {
      const res = await fetch(`${API_BASE_URL}/rephrase`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: selectedText }),
      })
      if (!res.ok) throw new Error(`Server returned status ${res.status}`)
      const data = await res.json()
      setReaderFeedback({
        overall_impression: `Rewrite suggestions for: "${selectedText}"`,
        reader_profile: 'Editor Assistant',
        suggested_fixes: data.suggestions.map((s, idx) => ({
          original: selectedText,
          suggestion: s,
          reason: `Rewrite Option ${idx + 1}`,
        })),
        summary:
          'Select a phrasing suggestion to enhance the narrative flow of your text.',
        confidence_overall: 1.0,
      })
      setEditorMode('preview')
      setIsInsightsOpen(true)
    } catch (err) {
      setReaderFeedback(
        `Rephrase failed: ${err.message}. Make sure the backend server is running.`,
      )
    } finally {
      setIsAnalyzing(false)
    }
  }, [storyText])

  useEffect(() => {
    const t = setTimeout(fetchMetrics, 0)
    return () => clearTimeout(t)
  }, [fetchMetrics])

  useEffect(() => {
    const interval = setInterval(fetchMetrics, 5000)
    return () => clearInterval(interval)
  }, [fetchMetrics])

  // ── Preview Rendering ──
  const renderSentences = (pText) => {
    const sentences = pText.match(/[^.!?]+[.!?]+(\s|$)/g) || [pText]
    return sentences.map((sentence, sIdx) => (
      <span key={sIdx}>{sentence}</span>
    ))
  }

  const renderPreviewParagraphs = () => {
    if (!storyText.trim()) {
      return (
        <div className="preview-placeholder">
          <div className="preview-placeholder-icon">
            <BookMarked className="w-7 h-7" />
          </div>
          <p className="preview-placeholder-text">
            Draft is empty. Type in the Editor first, then view feedback
            highlights here.
          </p>
        </div>
      )
    }

    const paragraphs = storyText.split('\n\n')
    const hasFeedback = readerFeedback && typeof readerFeedback !== 'string'

    return paragraphs.map((pText, idx) => {
      const pNum = idx + 1
      const pClarity = hasFeedback
        ? readerFeedback.confusing_sections?.find((x) =>
            pText.includes(x.text),
          )
        : null
      const pRepetitive = hasFeedback
        ? readerFeedback.repetitive_lines?.find((x) =>
            pText.includes(x.text),
          )
        : null
      const pPacing = hasFeedback
        ? readerFeedback.slow_sections?.find((x) => x.paragraph === pNum)
        : null
      const pEmotion = hasFeedback
        ? readerFeedback.emotional_peaks?.find((x) => x.paragraph === pNum)
        : null
      const pStrong = hasFeedback
        ? readerFeedback.strong_lines?.find((x) => pText.includes(x.text))
        : null

      const isSelected =
        selectedItem &&
        ((pClarity && selectedItem === pClarity) ||
          (pRepetitive && selectedItem === pRepetitive) ||
          (pPacing && selectedItem === pPacing) ||
          (pEmotion && selectedItem === pEmotion) ||
          (pStrong && selectedItem === pStrong))

      let typeClass = ''
      if (pEmotion) typeClass = 'emotional'
      else if (pClarity || pRepetitive) typeClass = 'clarity'
      else if (pPacing) typeClass = 'pacing'
      else if (pStrong) typeClass = 'strong'

      const hasAnalysis = !!(
        pEmotion ||
        pClarity ||
        pRepetitive ||
        pPacing ||
        pStrong
      )

      const typeLabel =
        typeClass === 'emotional'   ? 'Emotional'
          : typeClass === 'clarity'  ? 'Clarity'
          : typeClass === 'pacing'   ? 'Pacing'
          : typeClass === 'strong'   ? 'Strong'
          : 'Analysis'

      const handleParagraphClick = () => {
        const item = pEmotion || pClarity || pRepetitive || pPacing || pStrong
        if (item) {
          setSelectedItem(item)
          setIsInsightsOpen(true)
        }
      }

      return (
        <motion.div
          key={idx}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: idx * 0.03 }}
          onClick={handleParagraphClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              handleParagraphClick()
            }
          }}
          className={`preview-paragraph ${typeClass} ${isSelected ? 'selected' : ''} ${hasAnalysis ? 'has-analysis' : ''}`}
          role="article"
          tabIndex={0}
          aria-label={
            hasAnalysis
              ? `Paragraph ${pNum}: ${typeLabel} feedback`
              : `Paragraph ${pNum}`
          }
        >
          <div className="preview-paragraph-header">
            <span className="preview-paragraph-number">
              Paragraph {pNum}
            </span>
            {hasAnalysis && (
              <span className="preview-paragraph-badge" aria-label={`Feedback type: ${typeLabel}`}>
                <Sparkles className="w-2.5 h-2.5" />
                {typeLabel}
              </span>
            )}
          </div>
          <div className="preview-paragraph-text">
            {renderSentences(pText)}
          </div>
        </motion.div>
      )
    })
  }

  // ── Render ──
  return (
    <div className="app-shell">
      {/* ──── Header ──── */}
      <header className="app-header">
        <div className="header-left">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setIsSidebarOpen(!isSidebarOpen)
              setIsInsightsOpen(false)
            }}
            className="mobile-menu-btn"
            aria-label="Toggle sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </motion.button>

          <div className="header-logo">
            <div className="header-logo-icon">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <span className="header-logo-text">StoryMirror</span>
          </div>
        </div>

        <div className="header-center">
          <div className="header-status">
            <span className="status-dot status-dot--online" />
            <span className="header-status-text">Offline Core: Active</span>
          </div>
        </div>

        <div className="header-right">
          <div className="header-model-badge">
            <Cpu className="w-3 h-3 text-warning" />
            <span className="header-model-text">{metrics.model}</span>
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setIsInsightsOpen(!isInsightsOpen)
              setIsSidebarOpen(false)
            }}
            className="mobile-menu-btn"
            aria-label="Toggle insights panel"
          >
            <PanelRightOpen className="w-4 h-4" />
          </motion.button>
        </div>
      </header>

      {/* ──── Body ──── */}
        {/* Sidebar */}
        <Sidebar
          drafts={drafts}
          activeDraftId={activeDraftId}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onSelectDraft={selectDraft}
          onNewStory={handleNewStory}
          onDeleteStory={handleDeleteStory}
          metrics={metrics}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />

        {/* ── Main Content ── */}
        <main className="main-panel">
          {/* Toolbar */}
          <div className="toolbar">
            <div className="toolbar-left">
              <div className="mode-toggle">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setEditorMode('write')}
                  className={`mode-btn ${editorMode === 'write' ? 'mode-btn--active' : ''}`}
                >
                  <PenLine className="w-3 h-3" />
                  Editor
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setEditorMode('preview')}
                  className={`mode-btn ${editorMode === 'preview' ? 'mode-btn--active' : ''}`}
                >
                  <ScrollText className="w-3 h-3" />
                  Feedback Map
                </motion.button>
              </div>
              <span className="word-count">{wordCount} words</span>
            </div>

            <div className="toolbar-right">
              {/* Rephrase */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleRephraseSelection}
                className="toolbar-btn"
                title="Highlight text in Editor first, then click Rephrase"
              >
                <Wand2 className="w-3 h-3" />
                <span className="toolbar-btn-label">Rephrase</span>
              </motion.button>

              {/* Upload */}
              <label className="toolbar-btn toolbar-btn--label">
                <Upload className="w-3 h-3" />
                <span className="toolbar-btn-label">Upload .txt</span>
                <input
                  type="file"
                  accept=".txt,text/plain"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              {/* Language */}
              <div className="toolbar-select">
                <Languages className="w-3 h-3" />
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  aria-label="Select voice language"
                >
                  <option value="en">EN</option>
                  <option value="hi">HI</option>
                  <option value="te">TE</option>
                </select>
              </div>

              {/* Narrate */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleNarrateStory}
                className="toolbar-btn"
              >
                <Mic className="w-3 h-3" />
                <span className="toolbar-btn-label">Narrate</span>
              </motion.button>

              {/* Analyze */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleAnalyzeStory}
                disabled={isAnalyzing}
                className="toolbar-btn toolbar-btn--primary"
              >
                {isAnalyzing ? (
                  <>
                    <svg
                      className="animate-spin w-3.5 h-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Analyze
                  </>
                )}
              </motion.button>
            </div>
          </div>

          {/* Editor / Preview Area */}
          <div className="editor-area">
            <div className="editor-container">
              {uploadError && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="upload-error"
                >
                  {uploadError}
                </motion.div>
              )}
              <div className="editor-wrapper">
                {editorMode === 'write' ? (
                  <textarea
                    data-editor-textarea
                    value={storyText}
                    onChange={handleTextChange}
                    placeholder="Start writing your literary masterpiece..."
                    className="editor-textarea"
                    aria-label="Story text editor"
                  />
                ) : (
                  <div className="story-preview">
                    {renderPreviewParagraphs()}
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>

        {/* Insights Panel */}
        <InsightsPanel
          readerFeedback={readerFeedback}
          selectedItem={selectedItem}
          onSelectItem={setSelectedItem}
          isOpen={isInsightsOpen}
          onClose={() => setIsInsightsOpen(false)}
        />

      {/* Audio Dock */}
      <AudioDock
        key={audioUrl}
        audioUrl={audioUrl}
        ttsEngine={ttsEngine}
        language={language}
        onEnded={() => {}}
      />
    </div>
  )
}

export default App
