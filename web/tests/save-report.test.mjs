import assert from 'node:assert/strict'
import test from 'node:test'
import { saveReport } from '../src/save-report.ts'

const userId = 'c0a80101-0000-4000-8000-000000000001'
const validDraft = {
  report_type: 'lost',
  latitude: 40.7,
  longitude: -74,
  radius_m: 250,
  title: ' Lost keys ',
  description: ' Blue keys near the plaza ',
  photo: null,
}

function createClient({ uploadError = null, insertError = null, cleanupError = null } = {}) {
  const calls = []
  const savedReport = {
    ...validDraft,
    title: validDraft.title.trim(),
    description: validDraft.description.trim(),
    id: 'report-1',
    photo_path: null,
    creator_id: userId,
    created_at: '2026-12-01T12:00:00Z',
  }
  const client = {
    storage: {
      from(bucket) {
        return {
          async upload(path, file, options) {
            calls.push({ action: 'upload', bucket, path, file, options })
            return { error: uploadError }
          },
          async remove(paths) {
            calls.push({ action: 'remove', bucket, paths })
            return { error: cleanupError }
          },
        }
      },
    },
    from(table) {
      return {
        insert(payload) {
          calls.push({ action: 'insert', table, payload })
          return {
            select() {
              return {
                async single() {
                  return { data: insertError ? null : savedReport, error: insertError }
                },
              }
            },
          }
        },
      }
    },
  }
  return { client, calls }
}

test('report saves directly when no photo is attached', async () => {
  const { client, calls } = createClient()
  const saved = await saveReport(client, userId, validDraft)

  assert.equal(saved.id, 'report-1')
  assert.deepEqual(calls.map((call) => call.action), ['insert'])
  assert.equal(calls[0].payload.title, 'Lost keys')
  assert.equal(calls[0].payload.radius_m, 250)
  assert.equal(calls[0].payload.photo_path, null)
})

test('photo uploads first and its owned storage path is saved with the report', async () => {
  const { client, calls } = createClient()
  const photo = { name: 'camera.png', type: 'image/png', size: 12 }
  const saved = await saveReport(client, userId, { ...validDraft, photo })

  assert.equal(saved.id, 'report-1')
  assert.deepEqual(calls.map((call) => call.action), ['upload', 'insert'])
  assert.ok(calls[0].path.startsWith(`${userId}/`))
  assert.ok(calls[0].path.endsWith('.png'))
  assert.equal(calls[1].payload.photo_path, calls[0].path)
})

test('failed photo upload prevents report insertion', async () => {
  const { client, calls } = createClient({ uploadError: { message: 'storage unavailable' } })

  await assert.rejects(
    saveReport(client, userId, { ...validDraft, photo: { name: 'camera.png', type: 'image/png', size: 12 } }),
    /La carga de la foto falló: storage unavailable/,
  )
  assert.deepEqual(calls.map((call) => call.action), ['upload'])
})

test('failed report insertion removes the uploaded photo and surfaces cleanup failures', async () => {
  const { client, calls } = createClient({ insertError: { message: 'database unavailable' } })

  await assert.rejects(
    saveReport(client, userId, { ...validDraft, photo: { name: 'camera.png', type: 'image/png', size: 12 } }),
    /No se pudo guardar el reporte: database unavailable/,
  )
  assert.deepEqual(calls.map((call) => call.action), ['upload', 'insert', 'remove'])
  assert.deepEqual(calls[2].paths, [calls[0].path])

  const failingCleanup = createClient({
    insertError: { message: 'database unavailable' },
    cleanupError: { message: 'cleanup unavailable' },
  })
  await assert.rejects(
    saveReport(failingCleanup.client, userId, { ...validDraft, photo: { name: 'camera.png', type: 'image/png', size: 12 } }),
    /La limpieza de la foto también falló: cleanup unavailable/,
  )
})
