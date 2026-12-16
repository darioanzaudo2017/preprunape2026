import { Download, ExternalLink } from 'lucide-react'
import { useUserRole } from '../hooks/useUserRole'
import { Navigate } from 'react-router-dom'

const HTML = '/informes/panorama-pre-prunape.html'
const PDF = '/informes/panorama-pre-prunape.pdf'

// Informe estático (datos al 12/11/2026). Para actualizarlo, reemplazar los archivos de public/informes/.
export default function InformesPage() {
  const { isAdmin } = useUserRole()
  if (!isAdmin) return <Navigate to="/" replace />

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-on-surface">Informe panorama</h1>
          <p className="text-sm text-on-surface-variant">Panorama general para los municipios · datos al 12 de noviembre de 2026</p>
        </div>
        <div className="flex gap-2">
          <a href={PDF} download className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-container">
            <Download className="h-4 w-4" /> Descargar PDF
          </a>
          <a href={HTML} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-outline px-4 py-2 text-sm font-semibold text-on-surface hover:bg-surface-container">
            <ExternalLink className="h-4 w-4" /> Abrir en pestaña nueva
          </a>
        </div>
      </div>
      <iframe title="Informe panorama" src={HTML} className="w-full rounded-xl border border-outline-variant bg-white" style={{ height: 'calc(100vh - 190px)', minHeight: 480 }} />
    </div>
  )
}
