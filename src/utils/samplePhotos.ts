import type { PhotoMemory } from '../types/tree'

const MEMORY_COUNT = 43

/**
 * Loads all 43 real photos extracted from monthsarry.zip into the Polaroid tray
 * (served cleanly from /memories/memory-XX.jpg so localStorage stays tiny & fast).
 */
export function createSamplePhotos(): PhotoMemory[] {
  const now = Date.now()
  return Array.from({ length: MEMORY_COUNT }, (_, idx) => {
    const num = String(idx + 1).padStart(2, '0')
    return {
      id: `memory-${num}`,
      isSample: false,
      caption: `Memory #${idx + 1}`,
      dateLabel: 'June 10',
      createdAt: now + idx,
      dataUrl: `/memories/memory-${num}.jpg`,
    }
  })
}
