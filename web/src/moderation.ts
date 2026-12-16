import type { AppSupabaseClient } from './AuthApp'
import type { Report } from './database.types'

export async function isReportAdmin(client: AppSupabaseClient): Promise<boolean> {
  const { data, error } = await client.rpc('is_report_admin')
  if (error) {
    throw error
  }
  return data === true
}

export interface DeleteReportResult {
  photoDeleted: boolean
  photoError: string | null
}

export async function deleteReport(
  client: AppSupabaseClient,
  report: Report,
): Promise<DeleteReportResult> {
  const { data, error } = await client
    .from('reports')
    .delete()
    .eq('id', report.id)
    .select('id')

  if (error) {
    throw new Error(`No se pudo eliminar el reporte: ${error.message}`)
  }
  if (!data || data.length === 0) {
    throw new Error('No se pudo eliminar el reporte: la sesión no tiene permiso.')
  }

  if (!report.photo_path) {
    return { photoDeleted: true, photoError: null }
  }

  const { error: photoError } = await client.storage
    .from('report-photos')
    .remove([report.photo_path])

  if (photoError) {
    return {
      photoDeleted: false,
      photoError: photoError.message,
    }
  }

  return { photoDeleted: true, photoError: null }
}
