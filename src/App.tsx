import { Navigate, Route, Routes } from 'react-router'
import Admin from './pages/Admin.tsx'
import Claim from './pages/Claim.tsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Admin />} />
      <Route path="/c/:token" element={<Claim />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
