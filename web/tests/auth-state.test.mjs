import assert from 'node:assert/strict'
import test from 'node:test'
import { getAuthViewState } from '../src/auth-state.ts'

test('auth gate keeps the app loading until session restoration finishes', () => {
  assert.equal(getAuthViewState(true, false), 'loading')
  assert.equal(getAuthViewState(true, true), 'loading')
})

test('auth gate exposes report access only for a restored session', () => {
  assert.equal(getAuthViewState(false, false), 'signed-out')
  assert.equal(getAuthViewState(false, true), 'signed-in')
})
