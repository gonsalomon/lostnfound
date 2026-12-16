import './App.css'
import AuthApp from './AuthApp'
import { readRuntimeConfig } from './config'

const configResult = readRuntimeConfig(import.meta.env)

function App() {
  if (configResult.status === 'invalid') {
    return (
      <main className="configuration-screen" role="alert">
        <h1>App configuration is incomplete</h1>
        <p>Set the following values in <code>web/.env.local</code>, then restart the dev server:</p>
        <ul>
          {configResult.errors.map((error) => <li key={error}>{error}</li>)}
        </ul>
      </main>
    )
  }

  return <AuthApp config={configResult.config} />
}

export default App
