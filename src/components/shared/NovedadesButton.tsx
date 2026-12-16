import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Sparkles, X } from 'lucide-react'
import { NOVEDADES, ULTIMA_ACTUALIZACION, formatFechaNovedad } from '../../features/informes/novedades'

// Fecha de última actualización + modal con los cambios. El modal usa portal porque el menú lateral tiene `transform`.
export default function NovedadesButton() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <div className="px-2 space-y-1.5">
        <p className="text-[11px] text-slate-400">Actualizado el {formatFechaNovedad(ULTIMA_ACTUALIZACION)}</p>
        <button
          onClick={() => setOpen(true)}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-brand-navy-light hover:text-white transition-colors"
        >
          <Sparkles className="h-4 w-4" />
          Ver novedades
        </button>
      </div>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onClick={() => setOpen(false)}>
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Novedades"
              className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-brand-navy">Novedades</h2>
                  <p className="text-xs text-brand-slate-text">Última actualización: {formatFechaNovedad(ULTIMA_ACTUALIZACION)}</p>
                </div>
                <button onClick={() => setOpen(false)} className="p-1 rounded-md text-slate-500 hover:bg-slate-100" aria-label="Cerrar">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-5">
                {NOVEDADES.map((n) => (
                  <section key={n.fecha + n.titulo}>
                    <p className="text-xs font-semibold text-brand-teal">{formatFechaNovedad(n.fecha)}</p>
                    <h3 className="font-semibold text-brand-navy">{n.titulo}</h3>
                    <ul className="mt-1 list-disc pl-5 text-sm text-slate-600 space-y-0.5">
                      {n.cambios.map((c) => <li key={c}>{c}</li>)}
                    </ul>
                  </section>
                ))}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
