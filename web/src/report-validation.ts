import type { ReportType } from './database.types'

export const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024
const allowedPhotoTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])

export interface ReportDraftValues {
  report_type: ReportType
  latitude: number
  longitude: number
  radius_m: number | null
  title: string
  description: string
  photo: File | null
}

export function validateReportDraft(draft: ReportDraftValues): string[] {
  const errors: string[] = []

  if (!draft.title.trim()) {
    errors.push('Enter a title for the item.')
  }
  if (!draft.description.trim()) {
    errors.push('Enter a description for the item.')
  }
  if (!Number.isFinite(draft.latitude) || draft.latitude < -90 || draft.latitude > 90) {
    errors.push('Choose a valid location on the map.')
  }
  if (!Number.isFinite(draft.longitude) || draft.longitude < -180 || draft.longitude > 180) {
    errors.push('Choose a valid location on the map.')
  }
  if (
    draft.report_type === 'lost'
    && (draft.radius_m === null || !Number.isFinite(draft.radius_m) || draft.radius_m <= 0)
  ) {
    errors.push('Enter an uncertainty radius greater than zero.')
  }
  if (draft.photo && !allowedPhotoTypes.has(draft.photo.type)) {
    errors.push('Choose a JPEG, PNG, or WebP image.')
  }
  if (draft.photo && draft.photo.size > MAX_PHOTO_SIZE_BYTES) {
    errors.push('Choose an image no larger than 5 MiB.')
  }

  return errors
}
