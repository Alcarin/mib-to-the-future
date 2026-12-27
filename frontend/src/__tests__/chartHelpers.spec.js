import { describe, it, expect } from 'vitest'
import {
  MAX_POINTS,
  formatTimeLabel,
  cloneSamples,
  parseValue,
  limitSamples,
} from '../utils/chartHelpers'

describe('chartHelpers', () => {
  it('formats timestamps into HH:MM:SS labels', () => {
    const label = formatTimeLabel(new Date('2025-01-01T14:05:09').getTime())
    expect(label).toMatch(/\d{2}:\d{2}:\d{2}/)
  })

  it('clones samples shallowly per item and handles non-arrays', () => {
    expect(cloneSamples(null)).toEqual([])
    const original = [{ timestamp: 1, value: 10 }]
    const cloned = cloneSamples(original)
    expect(cloned).toEqual(original)
    expect(cloned[0]).not.toBe(original[0])
  })

  it('parses valid numbers and returns null for invalid values', () => {
    expect(parseValue(42)).toBe(42)
    expect(parseValue(' 3.14 ')).toBe(3.14)
    expect(parseValue(null)).toBeNull()
    expect(parseValue('')).toBeNull()
    expect(parseValue('abc')).toBeNull()
    expect(parseValue(NaN)).toBeNull()
  })

  it('limits samples to MAX_POINTS keeping the most recent entries', () => {
    expect(limitSamples('invalid')).toEqual([])
    const many = Array.from({ length: MAX_POINTS + 10 }, (_, i) => ({ value: i }))
    const trimmed = limitSamples(many)
    expect(trimmed).toHaveLength(MAX_POINTS)
    expect(trimmed[0].value).toBe(10)
    expect(trimmed[trimmed.length - 1].value).toBe(MAX_POINTS + 9)
  })
})
