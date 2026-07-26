/** Format YYYY-MM-DD for display. */
export function formatDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(date.getTime())) {
    return isoDate
  }
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

/** e.g. Monday, July 5, 2026 */
export function formatLongDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(date.getTime())) {
    return isoDate
  }
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function formatDateRange(startDate: string, endDate: string): string {
  return `${formatDate(startDate)} – ${formatDate(endDate)}`
}

/** Format HH:MM (24h) as localized time. */
export function formatTime(time: string): string {
  if (!time) return 'Time TBD'
  const [hours, minutes] = time.split(':').map(Number)
  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return time
  }
  const date = new Date()
  date.setHours(hours, minutes, 0, 0)
  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

/** Format duration minutes as a short human string. */
export function formatDuration(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) {
    return 'Duration TBD'
  }
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hours === 0) {
    return mins === 1 ? '1 minute' : `${mins} minutes`
  }
  if (mins === 0) {
    return hours === 1 ? '1 hour' : `${hours} hours`
  }
  const hourPart = hours === 1 ? '1 hour' : `${hours} hours`
  const minPart = mins === 1 ? '1 minute' : `${mins} minutes`
  return `${hourPart} ${minPart}`
}
