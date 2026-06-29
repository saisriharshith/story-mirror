import { motion } from 'framer-motion'

const levels = [
  {
    threshold: 0.85,
    label: 'High',
    color: 'var(--color-success)',
    bgColor: 'var(--color-success-soft)',
    borderColor: 'rgba(34, 197, 94, 0.20)',
  },
  {
    threshold: 0.7,
    label: 'Good',
    color: 'var(--color-success)',
    bgColor: 'var(--color-success-soft)',
    borderColor: 'rgba(34, 197, 94, 0.20)',
  },
  {
    threshold: 0.5,
    label: 'Moderate',
    color: 'var(--color-warning)',
    bgColor: 'var(--color-warning-soft)',
    borderColor: 'rgba(245, 158, 11, 0.20)',
  },
  {
    threshold: 0,
    label: 'Low',
    color: 'var(--color-error)',
    bgColor: 'var(--color-error-soft)',
    borderColor: 'rgba(239, 68, 68, 0.20)',
  },
]

export default function ConfidenceLabel({ value }) {
  const level = levels.find((l) => value >= l.threshold) || levels[levels.length - 1]

  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '0.6rem',
        fontWeight: 600,
        padding: '2px 8px',
        borderRadius: '9999px',
        background: level.bgColor,
        color: level.color,
        border: `1px solid ${level.borderColor}`,
      }}
    >
      <span
        style={{
          width: '6px',
          height: '6px',
          borderRadius: '50%',
          background: 'currentColor',
        }}
      />
      {level.label} Confidence
    </motion.span>
  )
}
