import type { AppSupabaseClient } from './AuthApp'
import type { Report } from './database.types'
import type { ReportDraftValues } from './report-validation'
import { validateReportDraft } from './report-validation'

const reportColumns = 'id,report_type,title,description,latitude,longitude,radius_m,photo_path,creator_id,created_at'
const photoExtensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

function messageFromError(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected error.'
}

export async function saveReport(
  client: AppSupabaseClient,
  userId: string,
  draft: ReportDraftValues,
): Promise<Report> {
  const validationErrors = validateReportDraft(draft)
  if (validationErrors.length > 0) {
    throw new Error(validationErrors.join(' '))
  }

  let photoPath: string | null = null
  if (draft.photo) {
    const extension = photoExtensions[draft.photo.type]
    if (!extension) {
      throw new Error('Choose a JPEG, PNG, or WebP image.')
    }

    photoPath = `${userId}/${crypto.randomUUID()}.${extension}`
    const { error } = await client.storage
      .from('report-photos')
      .upload(photoPath, draft.photo, {
        cacheControl: '3600',
        contentType: draft.photo.type,
        upsert: false,
      })

    if (error) {
      throw new Error(`Photo upload failed: ${error.message}`)
    }
  }

  try {
    const { data, error } = await client
      .from('reports')
      .insert({
        report_type: draft.report_type,
        title: draft.title.trim(),
        description: draft.description.trim(),
        latitude: draft.latitude,
        longitude: draft.longitude,
        radius_m: draft.report_type === 'lost' ? draft.radius_m : null,
        photo_path: photoPath,
        creator_id: userId,
      })
      .select(reportColumns)
      .single()

    if (error) {
      throw new Error(error.message)
    }
    if (!data) {
      throw new Error('The report was not returned after saving.')
    }

    return data
  } catch (error) {
    if (photoPath) {
      try {
        const { error: cleanupError } = await client.storage
          .from('report-photos')
          .remove([photoPath])
        if (cleanupError) {
          throw new Error(cleanupError.message)
        }
      } catch (cleanupError) {
        throw new Error(
          `Report could not be saved: ${messageFromError(error)} Photo cleanup also failed: ${messageFromError(cleanupError)}`,
        )
      }
    }

    throw new Error(`Report could not be saved: ${messageFromError(error)}`)
  }
}
