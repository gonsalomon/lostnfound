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
    errors.push('Ingresa un título para el objeto.')
  }
  if (!draft.description.trim()) {
    errors.push('Ingresa una descripción del objeto.')
  }
  if (!Number.isFinite(draft.latitude) || draft.latitude < -90 || draft.latitude > 90) {
    errors.push('Selecciona una ubicación válida en el mapa.')
  }
  if (!Number.isFinite(draft.longitude) || draft.longitude < -180 || draft.longitude > 180) {
    errors.push('Selecciona una ubicación válida en el mapa.')
  }
  if (
    draft.report_type === 'lost'
    && (draft.radius_m === null || !Number.isFinite(draft.radius_m) || draft.radius_m <= 0)
  ) {
    errors.push('Ingresa un radio de incertidumbre mayor que cero.')
  }
  if (draft.photo && !allowedPhotoTypes.has(draft.photo.type)) {
    errors.push('Selecciona una imagen JPEG, PNG o WebP.')
  }
  if (draft.photo && draft.photo.size > MAX_PHOTO_SIZE_BYTES) {
    errors.push('Selecciona una imagen de no más de 5 MiB.')
  }

  return errors
}
