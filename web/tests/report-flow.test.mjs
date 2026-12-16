import assert from 'node:assert/strict'
import test from 'node:test'
import { getAuthViewState } from '../src/auth-state.ts'
import { createLostRadiusFeatures } from '../src/report-geometry.ts'
import { saveReport } from '../src/save-report.ts'

const userId = 'c0a80101-0000-4000-8000-000000000001'

function createInMemorySupabase() {
  const reports = []
  const photos = new Map()
  let nextId = 0

  const client = {
    storage: {
      from() {
        return {
          async upload(path, file) {
            photos.set(path, file)
            return { error: null }
          },
          async remove(paths) {
            for (const path of paths) {
              photos.delete(path)
            }
            return { error: null }
          },
        }
      },
    },
    from() {
      return {
        insert(payload) {
          const report = {
            ...payload,
            id: `report-${++nextId}`,
            created_at: '2026-12-01T12:00:00Z',
          }
          reports.push(report)
          return {
            select() {
              return {
                async single() {
                  return { data: report, error: null }
                },
              }
            },
          }
        },
      }
    },
  }

  return { client, reports, photos }
}

test('signed-in user can create and browse lost and found reports with correct map data', async () => {
  assert.equal(getAuthViewState(false, true), 'signed-in')
  assert.equal(getAuthViewState(false, false), 'signed-out')

  const { client, reports, photos } = createInMemorySupabase()
  const photo = { name: 'keys.png', type: 'image/png', size: 32 }
  const lostReport = await saveReport(client, userId, {
    report_type: 'lost',
    latitude: 40.7,
    longitude: -74,
    radius_m: 350,
    title: 'Lost keys',
    description: 'Blue keys near the plaza',
    photo,
  })
  const foundReport = await saveReport(client, userId, {
    report_type: 'found',
    latitude: 40.71,
    longitude: -73.99,
    radius_m: null,
    title: 'Found wallet',
    description: 'Brown wallet at the entrance',
    photo: null,
  })

  assert.equal(reports.length, 2)
  assert.equal(lostReport.report_type, 'lost')
  assert.equal(lostReport.radius_m, 350)
  assert.ok(lostReport.photo_path && photos.has(lostReport.photo_path))
  assert.equal(foundReport.report_type, 'found')
  assert.equal(foundReport.radius_m, null)
  assert.equal(foundReport.photo_path, null)

  const radiusAreas = createLostRadiusFeatures(reports)
  assert.equal(radiusAreas.features.length, 1)
  assert.equal(radiusAreas.features[0].properties.reportId, lostReport.id)
})
