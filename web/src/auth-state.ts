export type AuthViewState = 'loading' | 'signed-out' | 'signed-in'

export function getAuthViewState(isLoading: boolean, hasSession: boolean): AuthViewState {
  if (isLoading) {
    return 'loading'
  }

  return hasSession ? 'signed-in' : 'signed-out'
}
