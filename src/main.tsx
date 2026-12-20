import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import './index.css'
import { PageAdmin } from './admin/PageAdmin'
import { PageAccueil } from './PageAccueil'
import { PageSecurite } from './PageSecurite'
import { PageSignaler } from './signaler/PageSignaler'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/signaler" element={<PageSignaler />} />
        <Route path="/admin" element={<PageAdmin />} />
        <Route path="/securite" element={<PageSecurite />} />
        <Route path="/" element={<PageAccueil />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
