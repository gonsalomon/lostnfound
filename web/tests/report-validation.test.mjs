import assert from 'node:assert/strict'
import test from 'node:test'
import { MAX_PHOTO_SIZE_BYTES, validateReportDraft } from '../src/report-validation.ts'

const validReport = {
  report_type: 'lost',
  latitude: 40.7,
  longitude: -74,
  radius_m: 250,
  title: 'Lost keys',
  description: 'Blue keys near the plaza',
  photo: null,
}

test('report form requires title, description, valid coordinates, and a positive lost radius', () => {
  const errors = validateReportDraft({
    ...validReport,
    title: ' ',
    description: '',
    latitude: 91,
    radius_m: 0,
  })

  assert.ok(errors.some((error) => error.includes('title')))
  assert.ok(errors.some((error) => error.includes('description')))
  assert.ok(errors.some((error) => error.includes('location')))
  assert.ok(errors.some((error) => error.includes('radius')))
})

test('found reports do not require a radius and accepted photos are optional', () => {
  assert.deepEqual(validateReportDraft({
    ...validReport,
    report_type: 'found',
    radius_m: null,
  }), [])
})

test('report photos must be supported image types within the storage size limit', () => {
  assert.ok(validateReportDraft({
    ...validReport,
    photo: { name: 'photo.gif', type: 'image/gif', size: 100 },
  }).some((error) => error.includes('JPEG, PNG, or WebP')))
  assert.ok(validateReportDraft({
    ...validReport,
    photo: { name: 'photo.png', type: 'image/png', size: MAX_PHOTO_SIZE_BYTES + 1 },
  }).some((error) => error.includes('5 MiB')))
})
