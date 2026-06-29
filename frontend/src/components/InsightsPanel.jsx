import { motion, AnimatePresence } from 'framer-motion'
import {
  Lightbulb,
  AlertTriangle,
  Zap,
  Heart,
  Sparkles,
  Quote,
  Pencil,
  Target,
  X,
} from 'lucide-react'
import ConfidenceLabel from './ConfidenceLabel'

function InsightCard({ item, selectedItem, onSelect, icon: Icon, label, children }) {
  const isSelected = selectedItem === item
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onSelect(item)
    }
  }
  return (
    <motion.button
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => onSelect(item)}
      onKeyDown={handleKeyDown}
      className={`insight-card ${isSelected ? 'insight-card--selected' : ''}`}
      aria-pressed={isSelected}
      aria-label={`${label} insight`}
    >
      <div className="insight-card-top">
        <div className={`insight-card-icon ${isSelected ? 'insight-card-icon--selected' : ''}`}>
          <Icon className="w-3.5 h-3.5" />
        </div>
        <div className="insight-card-body">
          <div className="insight-card-label">
            <span>{label}</span>
            {item.confidence !== undefined && (
              <ConfidenceLabel value={item.confidence} />
            )}
          </div>
          {children}
        </div>
      </div>
    </motion.button>
  )
}

export default function InsightsPanel({
  readerFeedback,
  selectedItem,
  onSelectItem,
  isOpen,
  onClose,
}) {
  const isString = typeof readerFeedback === 'string'
  const isEmpty = isString || !readerFeedback

  const sections = []

  if (!isEmpty) {
    // Overall Impression
    sections.push({
      id: 'overview',
      icon: Lightbulb,
      title: 'Overall Impression',
      badge: readerFeedback.reader_profile || 'General',
      content: (
        <p className="insight-card-text">
          {readerFeedback.overall_impression}
        </p>
      ),
    })

    // Confusing Sections
    if (readerFeedback.confusing_sections?.length > 0) {
      sections.push({
        id: 'clarity',
        icon: AlertTriangle,
        title: 'Clarity Slips',
        content: readerFeedback.confusing_sections.map((item, idx) => (
          <InsightCard
            key={idx}
            item={item}
            selectedItem={selectedItem}
            onSelect={onSelectItem}
            icon={AlertTriangle}
            label="Confusing"
          >
            <p className="insight-card-text">{item.reason}</p>
            <div className="insight-card-quote">
              <Quote className="w-3 h-3" />
              <span>&ldquo;{item.text}&rdquo;</span>
            </div>
          </InsightCard>
        )),
      })
    }

    // Pacing
    if (readerFeedback.slow_sections?.length > 0) {
      sections.push({
        id: 'pacing',
        icon: Zap,
        title: 'Pacing Lags',
        content: readerFeedback.slow_sections.map((item, idx) => (
          <InsightCard
            key={idx}
            item={item}
            selectedItem={selectedItem}
            onSelect={onSelectItem}
            icon={Zap}
            label={`Paragraph ${item.paragraph}`}
          >
            <p className="insight-card-text">{item.reason}</p>
          </InsightCard>
        )),
      })
    }

    // Emotional Peaks
    if (readerFeedback.emotional_peaks?.length > 0) {
      sections.push({
        id: 'emotion',
        icon: Heart,
        title: 'Emotional Peaks',
        content: readerFeedback.emotional_peaks.map((item, idx) => (
          <InsightCard
            key={idx}
            item={item}
            selectedItem={selectedItem}
            onSelect={onSelectItem}
            icon={Heart}
            label={`P${item.paragraph} · ${item.emotion}`}
          >
            <p className="insight-card-text">{item.reason}</p>
          </InsightCard>
        )),
      })
    }

    // Repetitive Lines
    if (readerFeedback.repetitive_lines?.length > 0) {
      sections.push({
        id: 'repetitive',
        icon: Target,
        title: 'Repetitive Lines',
        content: readerFeedback.repetitive_lines.map((item, idx) => (
          <InsightCard
            key={idx}
            item={item}
            selectedItem={selectedItem}
            onSelect={onSelectItem}
            icon={Target}
            label="Repetitive"
          >
            <p className="insight-card-text">{item.reason}</p>
            <div className="insight-card-quote">
              <Quote className="w-3 h-3" />
              <span>&ldquo;{item.text}&rdquo;</span>
            </div>
          </InsightCard>
        )),
      })
    }

    // Suggested Fixes
    if (readerFeedback.suggested_fixes?.length > 0) {
      sections.push({
        id: 'fixes',
        icon: Pencil,
        title: 'Suggested Revisions',
        content: readerFeedback.suggested_fixes.map((item, idx) => (
          <InsightCard
            key={idx}
            item={item}
            selectedItem={selectedItem}
            onSelect={onSelectItem}
            icon={Pencil}
            label="Revision"
          >
            <p className="insight-card-original">{item.original}</p>
            <p className="insight-card-suggestion">&rarr; {item.suggestion}</p>
            <p className="insight-card-reason">{item.reason}</p>
          </InsightCard>
        )),
      })
    }

    // Strong Lines
    if (readerFeedback.strong_lines?.length > 0) {
      sections.push({
        id: 'strong',
        icon: Sparkles,
        title: 'Strong Passages',
        content: readerFeedback.strong_lines.map((item, idx) => (
          <InsightCard
            key={idx}
            item={item}
            selectedItem={selectedItem}
            onSelect={onSelectItem}
            icon={Sparkles}
            label="Strong"
          >
            <p className="insight-card-text">{item.reason}</p>
            <div className="insight-card-quote">
              <Quote className="w-3 h-3" />
              <span>&ldquo;{item.text}&rdquo;</span>
            </div>
          </InsightCard>
        )),
      })
    }
  }

  return (
    <>
      {/* Mobile backdrop */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="sidebar-backdrop"
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      <aside
        className={`insights-panel ${isOpen ? 'insights-panel--open' : ''}`}
      >
        {/* Header */}
        <div className="insights-header">
          <div className="insights-header-left">
            <Sparkles className="w-4 h-4 text-accent-light" />
            <h2 className="insights-header-title">AI Reader Feedback</h2>
          </div>
          <button
            onClick={onClose}
            className="insights-close-btn"
            aria-label="Close insights panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="insights-content">
          {isEmpty ? (
            <div className="insights-empty" role="status" aria-live="polite">
              <div className="insights-empty-icon">
                <Sparkles className="w-7 h-7" />
              </div>
              <h3>AI Reader Companion</h3>
              <p>
                {isString
                  ? readerFeedback
                  : 'Write or select a draft, then click "Analyze" to see structured reader feedback.'}
              </p>
            </div>
          ) : (
            <div className="insights-body">
              {sections.map((section) => (
                <motion.div
                  key={section.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 }}
                >
                  <div className="insights-section-header">
                    <div className="insights-section-title">
                      <section.icon className="w-3.5 h-3.5 text-accent-light" />
                      <span>{section.title}</span>
                    </div>
                    {section.badge && (
                      <span className="insights-section-badge">
                        {section.badge}
                      </span>
                    )}
                  </div>
                  <div className="insights-cards">
                    {section.content}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
