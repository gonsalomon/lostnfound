import assert from 'node:assert/strict'
import test from 'node:test'
import { createLostRadiusFeatures } from '../src/report-geometry.ts'

const lostReport = {
  id: 'lost-1',
  report_type: 'lost',
  title: 'Lost keys',
  description: 'Blue keys',
  latitude: 0,
  longitude: 0,
  radius_m: 1000,
  photo_path: null,
  creator_id: 'user-1',
  created_at: '2026-01-01T00:00:00Z',
}

const foundReport = {
  ...lostReport,
  id: 'found-1',
  report_type: 'found',
  radius_m: null,
}

function distanceMeters([longitude, latitude]) {
  const toRadians = (degrees) => degrees * Math.PI / 180
  const latitudeRadians = toRadians(latitude)
  const longitudeRadians = toRadians(longitude)
  const haversine = Math.sin(latitudeRadians / 2) ** 2
    + Math.cos(0) * Math.cos(latitudeRadians) * Math.sin(longitudeRadians / 2) ** 2
  return 6_371_008.8 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
}

test('lost report circles represent the configured radius and omit found reports', () => {
  const collection = createLostRadiusFeatures([lostReport, foundReport])
  assert.equal(collection.features.length, 1)

  const [first, ...rest] = collection.features[0].geometry.coordinates[0]
  assert.deepEqual(rest[rest.length - 1], first)
  assert.ok(Math.abs(distanceMeters(first) - 1000) < 0.1)
  assert.equal(collection.features[0].properties.reportId, 'lost-1')
})
