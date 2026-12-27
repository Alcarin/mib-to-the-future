/**
 * Helper functions for chart data manipulation
 */

/**
 * Maximum number of data points to keep in the chart
 */
export const MAX_POINTS = 500

/**
 * Formats a timestamp for chart labels
 * @param {number} timestampMs - Timestamp in milliseconds
 * @returns {string} Formatted time string (HH:MM:SS)
 */
export function formatTimeLabel(timestampMs) {
  const date = new Date(timestampMs)
  const options = {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }
  return date.toLocaleTimeString(undefined, options)
}

/**
 * Deep clones an array of sample objects
 * @param {Array} items - Array of sample objects
 * @returns {Array} Cloned array
 */
export function cloneSamples(items) {
  if (!Array.isArray(items)) {
    return []
  }
  return items.map(sample => {
    if (!sample || typeof sample !== 'object') {
      return sample
    }
    return { ...sample }
  })
}

/**
 * Parses a value to number, handling various formats
 * @param {string|number} val - Value to parse
 * @returns {number|null} Parsed number or null if invalid
 */
export function parseValue(val) {
  if (val === null || val === undefined || val === '') {
    return null
  }
  if (typeof val === 'number') {
    return isNaN(val) ? null : val
  }
  const str = String(val).trim()
  if (str === '') {
    return null
  }
  const num = Number(str)
  return isNaN(num) ? null : num
}

/**
 * Limits the number of samples to MAX_POINTS
 * @param {Array} samples - Array of sample objects
 * @returns {Array} Trimmed array
 */
export function limitSamples(samples) {
  if (!Array.isArray(samples)) {
    return []
  }
  if (samples.length <= MAX_POINTS) {
    return samples
  }
  return samples.slice(samples.length - MAX_POINTS)
}
