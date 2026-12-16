import assert from 'node:assert/strict'
import test from 'node:test'
import { deleteReport, isReportAdmin } from '../src/moderation.ts'

const report = {
  id: 'report-1',
  report_type: 'found',
  title: 'Found wallet',
  description: 'At the station',
  latitude: 40.7,
  longitude: -74,
  radius_m: null,
  photo_path: null,
  creator_id: 'user-1',
  created_at: '2026-12-16T00:00:00Z',
}

test('administrator detection reports the Supabase RPC result', async () => {
  const adminClient = { rpc: async () => ({ data: true, error: null }) }
  const regularClient = { rpc: async () => ({ data: false, error: null }) }

  assert.equal(await isReportAdmin(adminClient), true)
  assert.equal(await isReportAdmin(regularClient), false)
})

test('delete report removes a report and reports photo cleanup success', async () => {
  let deletedId = ''
  const client = {
    from: () => ({
      delete: () => ({
        eq: (_column, id) => {
          deletedId = id
          return {
            select: async () => ({ data: [{ id }], error: null }),
          }
        },
      }),
    }),
  }

  const result = await deleteReport(client, report)
  assert.equal(deletedId, report.id)
  assert.deepEqual(result, { photoDeleted: true, photoError: null })
})

test('delete report leaves the UI with an explicit photo cleanup failure', async () => {
  const reportWithPhoto = { ...report, photo_path: 'user-1/wallet.png' }
  const client = {
    from: () => ({
      delete: () => ({
        eq: (_column, id) => ({
          select: async () => ({ data: [{ id }], error: null }),
        }),
      }),
    }),
    storage: {
      from: () => ({
        remove: async () => ({ error: { message: 'cleanup unavailable' } }),
      }),
    },
  }

  const result = await deleteReport(client, reportWithPhoto)
  assert.deepEqual(result, { photoDeleted: false, photoError: 'cleanup unavailable' })
})
