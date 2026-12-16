import './App.css'
import AuthApp from './AuthApp'
import { readRuntimeConfig } from './config'

const configResult = readRuntimeConfig(import.meta.env)

function App() {
  if (configResult.status === 'invalid') {
    return (
      <main className="configuration-screen" role="alert">
        <h1>La configuración de la aplicación está incompleta</h1>
        <p>Configura los siguientes valores en <code>web/.env.local</code> y reinicia el servidor de desarrollo:</p>
        <ul>
          {configResult.errors.map((error) => <li key={error}>{error}</li>)}
        </ul>
      </main>
    )
  }

  return <AuthApp config={configResult.config} />
}

export default App
