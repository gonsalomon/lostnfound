export type ReportType = 'lost' | 'found'

export type Report = {
  id: string
  report_type: ReportType
  title: string
  description: string
  latitude: number
  longitude: number
  radius_m: number | null
  photo_path: string | null
  creator_id: string
  created_at: string
}

type ReportsTable = {
  Row: Report
  Insert: Omit<Report, 'id' | 'created_at'> & { id?: string; created_at?: string }
  Update: Partial<Omit<Report, 'id' | 'creator_id' | 'created_at'>>
  Relationships: []
}

export interface Database {
  __InternalSupabase: { PostgrestVersion: '14.1' }
  public: {
    Tables: { reports: ReportsTable }
    Views: Record<never, never>
    Functions: {
      is_report_admin: {
        Args: Record<string, never>
        Returns: boolean
      }
    }
    Enums: Record<never, never>
    CompositeTypes: Record<never, never>
  }
}
