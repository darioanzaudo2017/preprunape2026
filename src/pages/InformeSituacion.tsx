import { useMemo, useRef, useState } from 'react'
import { Printer } from 'lucide-react'
import { useUserRole } from '../hooks/useUserRole'
import { useInformePanorama } from '../features/informes/useInformePanorama'
import { buildInformeHtml } from '../features/informes/buildInforme'

// Informe en vivo: mismas métricas y estética del informe fijo, con datos según el acceso del usuario.
export default function InformeSituacionPage() {
  const { isAdmin, rol } = useUserRole()
  const [loc, setLoc] = useState<string | null>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const { data, isLoading, error } = useInformePanorama(loc)
  // lista de localidades disponibles: sale de la vista sin filtrar (la base ya limita según el rol)
  const { data: todo } = useInformePanorama(null)
  const opciones = useMemo(() => (todo?.municipios ?? []).map(m => m.loc).filter(l => l !== 'Sin municipio'), [todo])

  const alcance = loc ? loc : isAdmin ? 'Todas las localidades' : opciones.length === 1 ? opciones[0] : `Localidades: ${opciones.join(', ')}`
  const html = useMemo(() => (data && !data.sin_acceso ? buildInformeHtml(data, alcance) : ''), [data, alcance])

  const imprimir = () => {
    const w = iframeRef.current?.contentWindow
    if (w) { w.focus(); w.print() }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-on-surface">Informe de situación</h1>
          <p className="text-sm text-on-surface-variant">Panorama del desarrollo infantil con datos actualizados, según tu acceso.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(isAdmin || opciones.length > 1) && (
            <select
              value={loc ?? ''}
              onChange={e => setLoc(e.target.value || null)}
              className="rounded-lg border border-outline bg-surface px-3 py-2 text-sm text-on-surface"
              aria-label="Localidad"
            >
              <option value="">{isAdmin ? 'Todas las localidades' : 'Todas mis localidades'}</option>
              {opciones.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          )}
          <button
            type="button"
            onClick={imprimir}
            disabled={!html}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-container disabled:opacity-50"
          >
            <Printer className="h-4 w-4" /> Descargar PDF
          </button>
        </div>
      </div>
      <p className="text-xs text-on-surface-variant">Se abre la impresión del navegador: elegí «Guardar como PDF».</p>
      {isLoading && <p className="text-sm text-on-surface-variant">Calculando el informe…</p>}
      {error && <p className="text-sm text-red-600">No se pudo generar el informe. Probá de nuevo en unos minutos.</p>}
      {data?.sin_acceso && <p className="text-sm text-on-surface-variant">Tu usuario no tiene localidades asignadas, por eso no hay datos para mostrar.</p>}
      {html && (
        <iframe ref={iframeRef} title="Informe de situación" srcDoc={html} className="w-full rounded-xl border border-outline-variant bg-white" style={{ height: 'calc(100vh - 220px)', minHeight: 480 }} />
      )}
      {rol === 'agente_municipio' && <p className="text-xs text-on-surface-variant">Este informe incluye solo los datos de tu localidad.</p>}
    </div>
  )
}
