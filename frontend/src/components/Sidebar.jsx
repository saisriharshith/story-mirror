import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  Plus,
  FileText,
  Trash2,
  Cpu,
  MemoryStick,
  Timer,
  Waves,
  X,
} from 'lucide-react'

export default function Sidebar({
  drafts,
  activeDraftId,
  searchQuery,
  setSearchQuery,
  onSelectDraft,
  onNewStory,
  onDeleteStory,
  metrics,
  isOpen,
  onClose,
}) {
  const filteredDrafts = drafts.filter(
    (d) =>
      d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.content.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const metricItems = [
    {
      icon: MemoryStick,
      label: 'Memory',
      value:
        metrics.memory_usage_mb > 0
          ? `${metrics.memory_usage_mb.toFixed(0)} MB`
          : 'Offline',
    },
    {
      icon: Cpu,
      label: 'CPU Load',
      value: `${metrics.cpu_usage_percent.toFixed(1)}%`,
    },
    {
      icon: Timer,
      label: 'Last LLM',
      value:
        metrics.last_inference_time_seconds > 0
          ? `${metrics.last_inference_time_seconds.toFixed(2)}s`
          : 'Not run',
    },
    {
      icon: Waves,
      label: 'Last TTS',
      value:
        metrics.last_tts_time_seconds > 0
          ? `${metrics.last_tts_time_seconds.toFixed(2)}s`
          : 'Not run',
    },
  ]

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
        className={`sidebar-panel ${isOpen ? 'sidebar-panel--open' : ''}`}
      >
        {/* Header */}
        <div className="sidebar-header">
          <div className="sidebar-header-top">
            <h2 className="sidebar-title">Your Stories</h2>
            <div className="sidebar-header-actions">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onNewStory}
                className="sidebar-new-btn"
              >
                <Plus className="w-3 h-3" />
                New
              </motion.button>
              <button
                onClick={onClose}
                className="sidebar-close-btn"
                aria-label="Close sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="sidebar-search">
            <Search className="sidebar-search-icon" />
            <input
              type="text"
              placeholder="Search stories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="sidebar-search-input"
            />
          </div>
        </div>

        {/* Draft List */}
        <div className="sidebar-drafts">
          <AnimatePresence mode="popLayout">
            {filteredDrafts.length === 0 ? (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="sidebar-empty"
              >
                No stories found
              </motion.p>
            ) : (
              filteredDrafts.map((draft) => {
                const isActive = draft.id === activeDraftId
                return (
                  <motion.div
                    key={draft.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => {
                      onSelectDraft(draft.id)
                      if (window.innerWidth < 1024) onClose()
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        onSelectDraft(draft.id)
                        if (window.innerWidth < 1024) onClose()
                      }
                    }}
                    className={`sidebar-draft ${isActive ? 'sidebar-draft--active' : ''}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`Select draft: ${draft.title}`}
                  >
                    <div
                      className={`sidebar-draft-icon ${isActive ? 'sidebar-draft-icon--active' : ''}`}
                    >
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="sidebar-draft-info">
                      <div
                        className={`sidebar-draft-title ${isActive ? 'sidebar-draft-title--active' : ''}`}
                      >
                        {draft.title}
                      </div>
                      <div className="sidebar-draft-meta">
                        {draft.content.trim()
                          ? `${draft.content.trim().split(/\s+/).length} words`
                          : 'Empty'}
                      </div>
                    </div>
                    <motion.button
                      initial={{ opacity: 0 }}
                      whileInView={{ opacity: 1 }}
                      whileHover={{ scale: 1.1 }}
                      onClick={(e) => onDeleteStory(draft.id, e)}
                      className="sidebar-draft-delete"
                      title="Delete story"
                      aria-label={`Delete ${draft.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </motion.button>
                  </motion.div>
                )
              })
            )}
          </AnimatePresence>
        </div>

        {/* System Metrics */}
        <div className="sidebar-metrics">
          <h3 className="sidebar-metrics-title">System Metrics</h3>
          <div className="sidebar-metrics-list">
            {metricItems.map((item) => {
              const Icon = item.icon
              return (
                <div key={item.label} className="sidebar-metric">
                  <Icon className="w-3 h-3 shrink-0" />
                  <span className="sidebar-metric-label">{item.label}</span>
                  <span className="sidebar-metric-value">{item.value}</span>
                </div>
              )
            })}
          </div>
        </div>
      </aside>
    </>
  )
}
