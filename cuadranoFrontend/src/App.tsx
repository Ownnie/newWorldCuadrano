import { useEffect, useState } from 'react'

function App() {
  const [health, setHealth] = useState('consultando…')

  useEffect(() => {
    let cancelled = false

    fetch('/api/health').then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }
        return response.text()
      }).then((body) => {
        if (!cancelled) setHealth(body)
      }).catch(() => {
        if (!cancelled) setHealth('sin respuesta')
      })

    return () => {
      cancelled = true
    }
  }, [])

  return <h1>API: {health}</h1>
}

export default App