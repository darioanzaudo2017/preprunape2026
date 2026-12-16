import css from './informe.css?raw'

/* ------------------------------------------------------------------ */
/* Tipos del JSON que devuelve get_informe_panorama                    */
/* ------------------------------------------------------------------ */
interface Grupo { g: string; n: number; obs: number; exp: number; var: number }
export interface InformeData {
  sin_acceso?: boolean
  generado: string
  alcance: 'todas' | 'localidades'
  localidad: string | null
  total_ninos: number
  total_pruebas: number
  ninos_con_prueba: number
  municipios: { loc: string; ninos: number; evals: number; con_eval: number }[]
  resultado: { aprobado: number; no_aprobado: number; sin_resultado: number; requieren_derivacion: number; no_aprobado_una_sola: number }
  por_anio: { anio: number; n: number }[]
  por_mes: { mes: number; n: number }[]
  hitos: { txt: string; cat: string; f: number; t: number }[]
  areas: { cat: string; f: number; t: number }[]
  formularios: { bin: number; n: number; con_res: number; no: number }[]
  genero: { g: string; n: number }[]
  parentesco: { p: string; n: number }[]
  nivel: { g: string; n: number }[]
  nivel_sin_dato: number
  espacios: { g: string; n: number }[]
  ajustado_esp: Grupo[]
  ajustado_nivel: Grupo[]
  ajustado_genero: Grupo[]
  ajustado_prem: Grupo[]
  ajustado_muni: Grupo[]
  ajustado_total: { n: number; obs: number; exp: number; var: number }
  cobertura: Record<'genero' | 'municipio' | 'nivel' | 'esp' | 'prematuro' | 'prematuro_si' | 'peso' | 'semanas' | 'origen' | 'idioma' | 'hogares', number>
  calidad: Record<'pruebas_sin_resultado' | 'ninos_sin_evaluacion' | 'duplicados' | 'antes_de_nacer' | 'fecha_futura' | 'sin_genero' | 'sin_municipio' | 'sin_espacio', number>
}

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */
const fmt = (n: number) => Number(n).toLocaleString('es-AR')
const esc = (s: unknown) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
const pct = (a: number, b: number) => (b > 0 ? (a / b) * 100 : 0)
const r0 = (n: number) => Math.round(n)
const dec = (n: number) => n.toFixed(1).replace('.', ',')
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const MESES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const MIN_COMPARAR = 100 // mínimo de niños con resultado para mostrar comparaciones entre subgrupos
const MIN_GRUPO = 15 // mínimo de niños para mostrar un subgrupo
const CHI_CRIT = [0, 3.84, 5.99, 7.81, 9.49, 11.07, 12.59, 14.07, 15.51, 16.92, 18.31, 19.68, 21.03]

const decena = (n: number, d: number) => (n === 1 ? `1 de cada ${d}` : `${n} de cada ${d}`)

/** Prueba de diferencias entre grupos, comparando lo observado con lo esperable según la edad. */
function significativo(grupos: Grupo[]): boolean {
  const gs = grupos.filter(g => g.n >= MIN_GRUPO && g.var > 0)
  if (gs.length < 2) return false
  if (gs.length === 2) {
    const g = gs[0]
    return Math.abs(g.obs - g.exp) / Math.sqrt(g.var) > 1.96
  }
  const chi = gs.reduce((s, g) => s + (g.obs - g.exp) ** 2 / g.var, 0)
  return chi > (CHI_CRIT[gs.length - 1] ?? 3.84 + (gs.length - 2) * 1.5)
}

const ICON = {
  people: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  trend: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  clip: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/>',
  chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  scale: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/>',
}
const svgIcon = (p: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`
const ins = (cls: string, icon: string, b: string, span: string) =>
  `<div class="ins"><div class="ic ${cls}">${svgIcon(icon)}</div><div><b>${b}</b><span>${span}</span></div></div>`
const note = (txt: string) => `<div class="note">${svgIcon(ICON.info)}<span>${txt}</span></div>`
const take = (txt: string, cls = '') => `<div class="take ${cls}"><span>${txt}</span></div>`
const tile = (b: string, span: string, cls = '') => `<div class="tile ${cls}"><b>${b}</b><span>${span}</span></div>`
const person = (cls: string) => `<svg class="${cls}" viewBox="0 0 24 24"><use href="#person"/></svg>`
const pictos = (on: number, onCls: string, offCls: string) => Array.from({ length: 10 }, (_, i) => person(i < on ? onCls : offCls)).join('')

/* ------------------------------------------------------------------ */
/* Gráficos (SVG con viewBox fijo; se escalan al ancho de la tarjeta)  */
/* ------------------------------------------------------------------ */
interface Row { label: string; v: number; cls?: string; sub?: string; tag?: string; tip?: string; txt?: string }

function barsV(rows: Row[], o: { H?: number; twoLine?: boolean; max?: number; ref?: number; aria?: string; fmtVal?: (v: number) => string } = {}) {
  const W = 860, H = o.H ?? 290, left = 4, right = W - 4, top = 30, base = H - (o.twoLine ? 52 : 38)
  const peak = o.max ?? Math.max(1, ...rows.map(r => r.v))
  const band = (right - left) / rows.length, bw = Math.min(band * 0.66, 64)
  const y = (v: number) => base - (v / peak) * (base - top)
  const vf = o.fmtVal ?? fmt
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(o.aria ?? '')}">`
  if (o.ref) s += `<line class="ref" x1="${left}" x2="${right}" y1="${y(o.ref)}" y2="${y(o.ref)}"/>`
  s += `<line class="axis" x1="${left}" x2="${right}" y1="${base}" y2="${base}"/>`
  rows.forEach((r, i) => {
    const x = left + i * band + (band - bw) / 2, cx = x + bw / 2
    s += `<rect class="${r.cls ?? 'bar'}" x="${x}" y="${y(r.v)}" width="${bw}" height="${Math.max(0, base - y(r.v))}" rx="5"><title>${esc(r.tip ?? `${r.label}: ${vf(r.v)}`)}</title></rect>`
    s += `<text class="val" x="${cx}" y="${y(r.v) - 7}" text-anchor="middle">${vf(r.v)}</text>`
    s += `<text class="lbl" x="${cx}" y="${base + 17}" text-anchor="middle">${esc(r.label)}</text>`
    if (r.sub) s += `<text class="lbl2" x="${cx}" y="${base + 31}" text-anchor="middle">${esc(r.sub)}</text>`
  })
  return s + '</svg>'
}

function barsH(rows: Row[], o: { rowH?: number; valW?: number; max?: number; aria?: string; fmtVal?: (r: Row) => string } = {}) {
  const W = 860, rowH = o.rowH ?? 48, valW = o.valW ?? 120, barMax = W - valW
  const maxV = o.max ?? Math.max(1, ...rows.map(r => r.v))
  const H = rows.length * rowH + 2
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(o.aria ?? '')}">`
  rows.forEach((r, i) => {
    const y = i * rowH, w = Math.max(3, (r.v / maxV) * barMax)
    s += `<text class="lbl strong" x="0" y="${y + 14}">${esc(r.label)}</text>`
    if (r.tag) s += `<text class="lbl2" x="${W}" y="${y + 14}" text-anchor="end">${esc(r.tag)}</text>`
    s += `<rect class="track" x="0" y="${y + 22}" width="${barMax}" height="15" rx="7.5"/>`
    s += `<rect class="${r.cls ?? 'bar'}" x="0" y="${y + 22}" width="${w}" height="15" rx="7.5"><title>${esc(r.tip ?? r.label)}</title></rect>`
    s += `<text class="val" x="${barMax + 10}" y="${y + 34}">${o.fmtVal ? o.fmtVal(r) : fmt(r.v)}</text>`
  })
  return s + '</svg>'
}

function dumbbell(rows: { label: string; crude: number; adj: number }[], overall: number) {
  const W = 860, rowH = 52, top = 36, left = 8, right = W - 8
  const mx = Math.max(20, Math.ceil(Math.max(overall, ...rows.map(r => Math.max(r.crude, r.adj))) / 20) * 20)
  const scale = (right - left) / mx
  const H = top + rows.length * rowH + 4
  const x = (v: number) => left + v * scale
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Porcentaje que no aprobó, sin ajustar y ajustado por la edad">`
  for (let t = 0; t <= mx; t += 20) {
    s += `<line class="grid-l" x1="${x(t)}" x2="${x(t)}" y1="${top - 8}" y2="${H - 4}"/>`
    s += `<text class="lbl2" x="${x(t)}" y="12" text-anchor="${t === 0 ? 'start' : t === mx ? 'end' : 'middle'}">${t}%</text>`
  }
  s += `<line class="ref" x1="${x(overall)}" x2="${x(overall)}" y1="${top - 8}" y2="${H - 4}"/>`
  s += `<text class="lbl2" x="${x(overall)}" y="26" text-anchor="middle">Promedio ${r0(overall)}%</text>`
  rows.forEach((r, i) => {
    const y = top + i * rowH
    s += `<text class="lbl strong" x="0" y="${y + 13}">${esc(r.label)}</text>`
    s += `<text class="val" x="${W}" y="${y + 13}" text-anchor="end">${r0(r.crude)}% → ${r0(r.adj)}%</text>`
    s += `<line class="link" x1="${x(r.crude)}" x2="${x(r.adj)}" y1="${y + 32}" y2="${y + 32}"/>`
    s += `<circle class="dot-m" cx="${x(r.crude)}" cy="${y + 32}" r="7.5"><title>${esc(`${r.label}, sin ajustar: ${r.crude.toFixed(1)}%`)}</title></circle>`
    s += `<circle class="dot-a" cx="${x(r.adj)}" cy="${y + 32}" r="7.5"><title>${esc(`${r.label}, ajustado por la edad: ${r.adj.toFixed(1)}%`)}</title></circle>`
  })
  return s + '</svg>'
}

/* ------------------------------------------------------------------ */
/* Informe                                                             */
/* ------------------------------------------------------------------ */
const FORM_LABEL: Record<number, { label: string; sub: string }> = {
  0: { label: 'Menor de', sub: '6 meses' }, 1: { label: 'Form. 1', sub: '6 a 11 m' }, 2: { label: 'Form. 2', sub: '12 a 17 m' },
  3: { label: 'Form. 3', sub: '18 a 29 m' }, 4: { label: 'Form. 4', sub: '30 a 47 m' }, 5: { label: 'Form. 5', sub: '48 a 71 m' },
  6: { label: '72 meses', sub: 'o más' },
}
const AREA_LABEL = (c: string) => (c === 'Psico social' ? 'Psicosocial' : c)
const AREA_CLS: Record<string, string> = { Lenguaje: 'bar', 'Psico social': 'bar-warm', 'Motriz fino': 'bar-teal', 'Motriz grueso': 'bar-muted' }

export function buildInformeHtml(d: InformeData, alcanceTexto: string): string {
  const fecha = new Date(d.generado)
  const hoy = `${fecha.getDate()} de ${MESES_LARGO[fecha.getMonth()]} de ${fecha.getFullYear()}`
  const hoyCorto = `${String(fecha.getDate()).padStart(2, '0')}/${String(fecha.getMonth() + 1).padStart(2, '0')}`
  const anio = fecha.getFullYear()
  const mesActual = fecha.getMonth() + 1

  const res = d.resultado
  const conRes = res.aprobado + res.no_aprobado
  const pAprob = pct(res.aprobado, conRes)
  const munis = d.municipios.filter(m => m.loc !== 'Sin municipio')
  const sinMuniFila = d.municipios.find(m => m.loc === 'Sin municipio')
  const varios = munis.length > 1
  const evalsAnio = d.por_anio.find(a => a.anio === anio)?.n ?? 0
  const evalsPrev = d.por_anio.find(a => a.anio === anio - 1)?.n ?? 0

  // formularios con resultado
  const formsRes = d.formularios.filter(f => f.bin >= 1 && f.bin <= 5 && f.con_res >= 10).map(f => ({ ...f, rate: pct(f.no, f.con_res) }))
  const formTop = [...formsRes].sort((a, b) => b.rate - a.rate)[0]
  const formOtros = formsRes.filter(f => f !== formTop)

  // áreas
  const areas = d.areas.filter(a => a.t > 0).map(a => ({ ...a, rate: pct(a.f, a.t) })).sort((a, b) => b.rate - a.rate)

  // subgrupos
  const hayMuestra = d.ajustado_total.n >= MIN_COMPARAR
  const overall = pct(d.ajustado_total.obs, d.ajustado_total.n)
  const toDumb = (gs: Grupo[]) =>
    gs.filter(g => g.n >= MIN_GRUPO && g.exp > 0).map(g => ({ label: g.g, crude: pct(g.obs, g.n), adj: g.exp > 0 ? (overall * g.obs) / g.exp : 0 })).sort((a, b) => b.crude - a.crude)
  const dEsp = toDumb(d.ajustado_esp), dNiv = toDumb(d.ajustado_nivel)
  const sigEsp = hayMuestra && significativo(d.ajustado_esp)
  const sigNiv = hayMuestra && significativo(d.ajustado_nivel)
  const sigGen = hayMuestra && significativo(d.ajustado_genero)
  const sigMuni = hayMuestra && varios && significativo(d.ajustado_muni)
  const prem = d.ajustado_prem.find(g => g.g === 'Prematuro')
  const noPrem = d.ajustado_prem.find(g => g.g === 'No prematuro')

  let secN = 0
  const eyebrow = (t: string) => `<div class="eyebrow">${String(++secN).padStart(2, '0')} · ${t}</div>`
  const out: string[] = []

  /* ---------- portada y KPIs ---------- */
  const kpis = [
    `<div class="kpi"><b>${fmt(d.total_ninos)}</b><span>niños y niñas registrados</span></div>`,
    `<div class="kpi"><b>${fmt(d.total_pruebas)}</b><span>evaluaciones realizadas</span></div>`,
    `<div class="kpi"><b>${r0(pct(d.ninos_con_prueba, d.total_ninos))}%</b><span>con al menos una evaluación</span></div>`,
    varios
      ? `<div class="kpi"><b>${munis.length}</b><span>municipios participando</span></div>`
      : `<div class="kpi"><b>${r0(pAprob)}%</b><span>aprobó la última evaluación</span></div>`,
    `<div class="kpi"><b>${fmt(evalsAnio)}</b><span>evaluaciones en ${anio}</span></div>`,
    `<div class="kpi warm"><b>${fmt(res.requieren_derivacion)}</b><span>requieren derivación a PRUNAPE</span></div>`,
  ].join('')

  /* ---------- 01 resumen ---------- */
  const cards: string[] = []
  cards.push(ins('', ICON.people, `${r0(pct(d.ninos_con_prueba, d.total_ninos))}%`, `de los niños y niñas registrados ya fue evaluado (${fmt(d.ninos_con_prueba)} de ${fmt(d.total_ninos)})`))
  const cmp = evalsPrev > 0 ? (evalsAnio > evalsPrev * 2 ? `más del doble que en ${anio - 1} (${fmt(evalsPrev)})` : `frente a ${fmt(evalsPrev)} en ${anio - 1}`) : 'sin evaluaciones del año anterior para comparar'
  cards.push(ins('warm', ICON.trend, `${fmt(evalsAnio)} evaluaciones`, `en ${anio}: ${cmp}`))
  cards.push(ins('ok', ICON.clip, conRes ? decena(r0(pAprob / 10), 10) : 'Sin datos', conRes ? `aprobó la pesquisa en su última evaluación; ${decena(10 - r0(pAprob / 10), 10)} no la aprobó` : 'todavía no hay resultados cargados'))
  cards.push(ins('bad', ICON.alert, `${fmt(res.requieren_derivacion)} niños y niñas`, 'tienen sus dos últimas evaluaciones sin aprobar y requieren derivación a PRUNAPE'))
  if (areas[0]) cards.push(ins('teal', ICON.chat, AREA_LABEL(areas[0].cat), `es el área con más dificultades: ${dec(areas[0].rate)}% de las respuestas fueron «no pasa»`))
  if (formTop && formOtros.length)
    cards.push(ins('', ICON.cal, `${r0(formTop.rate)}% en el Formulario ${formTop.bin}`, `(${FORM_LABEL[formTop.bin].sub.replace(' m', ' meses')}) no aprobó, contra ${r0(Math.min(...formOtros.map(f => f.rate)))}% a ${r0(Math.max(...formOtros.map(f => f.rate)))}% en los demás: la edad es lo que más pesa`))
  if (hayMuestra) {
    const difs = [sigEsp && 'el espacio de cuidado', sigNiv && 'la escolaridad del adulto'].filter(Boolean) as string[]
    cards.push(difs.length
      ? ins('warm', ICON.scale, 'A revisar', `hay diferencias según ${difs.join(' y ')}, una vez considerada la edad`)
      : ins('ok', ICON.scale, 'Sin brecha', 'según la escolaridad del adulto ni el espacio de cuidado, una vez considerada la edad'))
  } else {
    cards.push(ins('', ICON.scale, 'Pocos casos', 'las comparaciones entre subgrupos necesitan más evaluaciones para ser confiables'))
  }
  const NUM = ['Cero', 'Un', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho']
  out.push(`<section class="sec">${eyebrow('Resumen')}<h2>Lo más importante</h2>
    <p class="lead">${NUM[cards.length] ?? cards.length} datos para entender el panorama, al ${hoy}.</p><div class="insights">${cards.join('')}</div></section>`)

  /* ---------- participación ---------- */
  if (varios) {
    const maxN = Math.max(...munis.map(m => m.ninos))
    const tot = munis.reduce((s, m) => s + m.ninos, 0)
    const top2 = munis.slice(0, 2).reduce((s, m) => s + m.ninos, 0)
    const lead = munis.length >= 4 ? `${munis[0].loc} y ${munis[1].loc} concentran ${top2 / tot > 0.6 ? 'casi dos de cada tres' : `el ${r0(pct(top2, tot))}% de los`} registros.` : `${munis.length} municipios participan del sistema.`
    const rows = munis.map(m => {
      const p = pct(m.con_eval, m.ninos)
      return `<div class="mrow"><div class="mname"><b>${esc(m.loc)}</b><small>${fmt(m.evals)} evaluaciones</small></div><div class="mbar"><i style="width:${Math.max(1, pct(m.ninos, maxN)).toFixed(1)}%"></i></div><div class="mnum">${fmt(m.ninos)}</div><span class="pill ${p < 90 ? 'warm' : ''}">${r0(p)}% evaluados</span></div>`
    }).join('')
    const ratio = munis.filter(m => m.ninos > 0).map(m => ({ loc: m.loc, r: m.evals / m.ninos })).sort((a, b) => b.r - a.r)
    const tk = ratio.length >= 2 && ratio[0].r - ratio[ratio.length - 1].r >= 0.3
      ? take(`En ${esc(ratio[0].loc)} hay ${dec(ratio[0].r)} evaluaciones por niño o niña; en ${esc(ratio[ratio.length - 1].loc)}, ${dec(ratio[ratio.length - 1].r)}.`) : ''
    out.push(`<section class="sec">${eyebrow('Participación')}<h2>Participación por municipio</h2><p class="lead">${lead}</p>
      <div class="card">${rows}</div>
      <p class="src">Niños y niñas registrados por municipio (número a la derecha de cada barra).${sinMuniFila ? ` Además hay ${sinMuniFila.ninos} registro${sinMuniFila.ninos > 1 ? 's' : ''} sin municipio cargado.` : ''} Total: ${fmt(d.total_ninos)} niños y niñas y ${fmt(d.total_pruebas)} evaluaciones.</p>${tk}</section>`)
  }

  /* ---------- resultados ---------- */
  {
    const base = d.ninos_con_prueba || 1
    const okOn = r0(pAprob / 10)
    out.push(`<section class="sec">${eyebrow('Resultados')}<h2>Resultados de la pesquisa</h2>
    <p class="lead">${conRes ? `En su última evaluación, ${decena(okOn, 10)} niños y niñas aprobó.` : 'Todavía no hay resultados cargados.'}</p>
    <div class="card"><div class="picto-row">
      <div class="picto" role="img" aria-label="${okOn} de cada 10 aprobó">${pictos(okOn, 'p-ok', 'p-bad')}</div>
      <div class="big c-ok">${r0(pAprob)}%<small>aprobó</small></div><div class="big c-bad">${r0(100 - pAprob)}%<small>no aprobó</small></div></div>
      <div class="stack" style="margin-top:22px" role="img" aria-label="Aprobado ${r0(pct(res.aprobado, base))}%, no aprobado ${r0(pct(res.no_aprobado, base))}%, sin resultado ${r0(pct(res.sin_resultado, base))}%">
        <i class="s-ok" style="width:${pct(res.aprobado, base).toFixed(1)}%"></i><i class="s-bad" style="width:${pct(res.no_aprobado, base).toFixed(1)}%"></i><i class="s-nd" style="width:${pct(res.sin_resultado, base).toFixed(1)}%"></i></div>
      <div class="keys"><span><i class="s-ok"></i><b>Aprobado</b> ${fmt(res.aprobado)} · ${r0(pct(res.aprobado, base))}%</span>
        <span><i class="s-bad"></i><b>No aprobado</b> ${fmt(res.no_aprobado)} · ${r0(pct(res.no_aprobado, base))}%</span>
        <span><i class="s-nd"></i><b>Sin resultado cargado</b> ${fmt(res.sin_resultado)} · ${r0(pct(res.sin_resultado, base))}%</span></div>
      <p class="src">Última evaluación de ${fmt(d.ninos_con_prueba)} niños y niñas. El ${r0(pAprob)}% y el ${r0(100 - pAprob)}% se calculan sobre quienes tienen resultado cargado (${fmt(conRes)}).</p></div>
    <div class="grid g2" style="margin-top:14px">
      ${tile(fmt(res.requieren_derivacion), 'niños y niñas con las dos últimas evaluaciones sin aprobar: <strong>requieren derivación a PRUNAPE</strong>', 'warm')}
      ${tile(fmt(res.no_aprobado_una_sola), 'no aprobaron y tienen una sola evaluación: <strong>conviene volver a evaluarlos</strong>', 'bad')}</div>
    ${note('«No aprobado» significa que el niño o la niña necesita seguimiento. <b>No es un diagnóstico.</b>')}</section>`)
  }

  /* ---------- evolución ---------- */
  {
    const anios = d.por_anio.filter(a => a.anio >= anio - 2)
    const tiles = anios.map(a => tile(fmt(a.n), a.anio === anio ? `evaluaciones en lo que va de ${anio}` : `evaluaciones en ${a.anio}`, a.anio === anio ? 'warm' : '')).join('')
    const completos = d.por_mes.filter(m => m.mes < mesActual)
    const mx = Math.max(1, ...completos.map(m => m.n))
    const core = completos.filter(m => m.n >= mx * 0.25)
    const avg = core.length ? r0(core.reduce((s, m) => s + m.n, 0) / core.length) : 0
    const coreSet = new Set(core.map(m => m.mes))
    const rows: Row[] = d.por_mes.map(m => ({
      label: MESES[m.mes - 1], sub: m.mes === mesActual ? `al ${hoyCorto}` : undefined, v: m.n,
      cls: coreSet.has(m.mes) ? 'bar' : m.mes === mesActual ? 'bar-faded' : 'bar-muted', tip: `${MESES[m.mes - 1]} ${anio}: ${m.n} evaluaciones`,
    }))
    const lead = evalsPrev > 0 && evalsAnio > evalsPrev * 1.5
      ? `El uso creció en ${anio}: ${evalsAnio > evalsPrev * 2 ? 'más del doble de evaluaciones' : 'más evaluaciones'} que en ${anio - 1}.`
      : `En ${anio} se registraron ${fmt(evalsAnio)} evaluaciones${evalsPrev ? ` (${fmt(evalsPrev)} en ${anio - 1})` : ''}.`
    const cap = core.length >= 2
      ? `Desde ${MESES_LARGO[core[0].mes - 1]} se hacen entre ${Math.min(...core.map(m => m.n))} y ${Math.max(...core.map(m => m.n))} evaluaciones por mes`
      : `Evaluaciones por mes en ${anio}`
    out.push(`<section class="sec">${eyebrow('Evolución')}<h2>Evolución del uso del sistema</h2><p class="lead">${lead}</p>
      <div class="grid g3" style="margin-bottom:14px">${tiles}</div>
      ${rows.length ? `<figure class="card"><figcaption><b>${cap}</b><span>${avg ? `Línea punteada: promedio de los meses completos (${avg} por mes)` : ' '}</span></figcaption>
        ${barsV(rows, { aria: `Evaluaciones por mes en ${anio}`, ref: avg || undefined, twoLine: true, H: 300 })}
        <p class="src">Evaluaciones vigentes de ${anio}. El mes en curso es parcial (al ${hoyCorto}).</p></figure>` : ''}</section>`)
  }

  /* ---------- hitos ---------- */
  if (d.hitos.length) {
    const hs = d.hitos.map(h => ({ label: h.txt, tag: AREA_LABEL(h.cat), cls: AREA_CLS[h.cat] ?? 'bar', v: pct(h.f, h.t), f: h.f, t: h.t, tip: `${h.txt}: ${h.f} de ${h.t} respuestas «no pasa»` }))
      .sort((a, b) => b.v - a.v)
    const cats = [...new Set(hs.map(h => h.tag))]
    const legCls: Record<string, string> = { Lenguaje: 'i-a', Psicosocial: 'i-w', 'Motriz fino': 'i-t', 'Motriz grueso': 'i-m' }
    const tCls = ['', 'warm', 'teal']
    const tiles = areas.map((a, i) => tile(`${dec(a.rate)}%`, AREA_LABEL(a.cat), tCls[i] ?? '')).join('')
    out.push(`<section class="sec">${eyebrow('Hitos')}<h2>Hitos con más dificultad</h2>
      <p class="lead">Los hitos donde más respuestas fueron «no pasa» son ${hs.slice(0, 2).map(h => `«${esc(h.label)}»`).join(' y ')}.</p>
      <figure class="card"><figcaption><b>${esc(hs[0].label)}: ${r0(hs[0].v)}% no lo logra</b><span>Porcentaje de respuestas «no pasa» en los ${hs.length} hitos con más casos</span></figcaption>
      <div class="legend">${cats.map(c => `<span><i class="${legCls[c] ?? 'i-m'}"></i>${esc(c)}</span>`).join('')}</div>
      ${barsH(hs, { max: Math.max(20, Math.ceil(hs[0].v / 10) * 10), valW: 124, aria: 'Porcentaje de respuestas no pasa por hito', fmtVal: r => `${r0(r.v)}% <tspan class="lbl2">(${(r as unknown as { f: number }).f} de ${fmt((r as unknown as { t: number }).t)})</tspan>` })}
      <p class="src">Respuestas de evaluaciones vigentes, al ${hoy}.</p></figure>
      <div class="grid g4" style="margin-top:14px">${tiles}</div>
      ${take('Cada hito se pregunta solo en los formularios que corresponden a su edad. Los porcentajes de las áreas son de respuestas «no pasa».')}</section>`)
  }

  /* ---------- perfil ---------- */
  {
    const fs = d.formularios
    const fTot = fs.reduce((s, f) => s + f.n, 0)
    const rows: Row[] = [0, 1, 2, 3, 4, 5, 6].map(b => {
      const f = fs.find(x => x.bin === b)
      return { ...FORM_LABEL[b], v: f?.n ?? 0, cls: b === 4 || b === 5 ? undefined : 'bar-muted', tip: `${FORM_LABEL[b].label} (${FORM_LABEL[b].sub}): ${f?.n ?? 0} niños y niñas` }
    })
    const f45 = (fs.find(x => x.bin === 4)?.n ?? 0) + (fs.find(x => x.bin === 5)?.n ?? 0)
    const gv = d.genero.find(g => g.g === 'Varon')?.n ?? 0, gm = d.genero.find(g => g.g === 'Mujer')?.n ?? 0, gs = d.genero.find(g => g.g === 'Sin dato')?.n ?? 0
    const gt = gv + gm + gs || 1
    out.push(`<section class="sec">${eyebrow('Perfil')}<h2>Perfil de los niños y niñas evaluados</h2>
      <p class="lead">${fTot ? `${r0(pct(f45, fTot))}% se evaluó con los Formularios 4 y 5 (30 a 71 meses).` : 'Todavía no hay evaluaciones.'}</p>
      <figure class="card"><figcaption><b>Niños y niñas por formulario en su última evaluación</b><span>${fmt(f45)} de ${fmt(fTot)} tienen entre 30 y 71 meses</span></figcaption>
      ${barsV(rows, { aria: 'Niños y niñas por formulario', twoLine: true, H: 290 })}
      <p class="src">${fmt(fTot)} niños y niñas con al menos una evaluación, al ${hoy}. Formulario según la edad en la última evaluación: del 1 (6 a 11 meses) al 5 (48 a 71 meses).</p></figure>
      <div class="card" style="margin-top:14px"><figcaption><b>Género</b></figcaption>
      <div class="stack" role="img" aria-label="Varones ${r0(pct(gv, gt))}%, mujeres ${r0(pct(gm, gt))}%"><i class="s-a" style="width:${pct(gv, gt).toFixed(1)}%"></i><i class="s-w" style="width:${pct(gm, gt).toFixed(1)}%"></i><i class="s-nd" style="width:${pct(gs, gt).toFixed(1)}%"></i></div>
      <div class="keys"><span><i class="s-a"></i><b>Varones</b> ${fmt(gv)} · ${r0(pct(gv, gt))}%</span><span><i class="s-w"></i><b>Mujeres</b> ${fmt(gm)} · ${r0(pct(gm, gt))}%</span>${gs ? `<span><i class="s-nd"></i><b>Sin dato</b> ${fmt(gs)}</span>` : ''}</div></div></section>`)
  }

  /* ---------- adultos ---------- */
  {
    const madre = d.parentesco.find(p => p.p === 'Madre')?.n ?? 0, padre = d.parentesco.find(p => p.p === 'Padre')?.n ?? 0
    const pt = d.parentesco.reduce((s, p) => s + p.n, 0) || 1
    const orden = ['Primaria', 'Secundaria incompleta', 'Secundaria completa', 'Terciaria o universitaria']
    const nt = d.nivel.reduce((s, x) => s + x.n, 0)
    const nivRows: Row[] = orden.map(g => {
      const v = pct(d.nivel.find(x => x.g === g)?.n ?? 0, nt)
      return { label: g === 'Primaria' ? 'Primaria (completa o incompleta)' : g, v, cls: v === Math.max(...orden.map(o => pct(d.nivel.find(x => x.g === o)?.n ?? 0, nt))) ? 'bar' : 'bar-muted', tip: `${g}: ${r0(v)}%` }
    })
    const sec = pct((d.nivel.find(x => x.g === 'Secundaria completa')?.n ?? 0) + (d.nivel.find(x => x.g === 'Terciaria o universitaria')?.n ?? 0), nt)
    const mOn = r0(pct(madre, pt) / 10), sOn = r0(sec / 10)
    out.push(`<section class="sec">${eyebrow('Adultos')}<h2>Adultos responsables</h2>
      <p class="lead">${decena(mOn, 10)} son madres${nt ? `, y ${decena(sOn, 10)} completó al menos el secundario` : ''}.</p>
      <div class="grid g2"><div class="card"><div class="picto-row"><div class="picto" role="img" aria-label="${mOn} de cada 10 adultos responsables son madres">${pictos(mOn, 'p-w', 'p-off')}</div>
        <div class="big c-w">${r0(pct(madre, pt))}%<small>son madres (${fmt(madre)}); ${r0(pct(padre, pt))}% son padres (${fmt(padre)})</small></div></div></div>
      ${nt ? `<div class="card"><div class="picto-row"><div class="picto" role="img" aria-label="${sOn} de cada 10 completó al menos el secundario">${pictos(sOn, 'p-a', 'p-off')}</div>
        <div class="big c-a">${r0(sec)}%<small>completó al menos el secundario</small></div></div></div>` : ''}</div>
      ${nt ? `<figure class="card" style="margin-top:14px"><figcaption><b>Nivel educativo del adulto responsable</b><span>Porcentaje de niños y niñas, entre quienes tienen dato (${fmt(nt)})</span></figcaption>
        ${barsH(nivRows, { max: 50, valW: 70, rowH: 50, aria: 'Nivel educativo del adulto responsable', fmtVal: r => `${r0(r.v)}%` })}
        <p class="src">Terciaria o universitaria incluye estudios completos e incompletos. ${d.nivel_sin_dato ? `En ${fmt(d.nivel_sin_dato)} casos (${r0(pct(d.nivel_sin_dato, nt + d.nivel_sin_dato))}%) no se cargó el nivel educativo. ` : ''}El ${r0(pct(madre, pt))}% de los adultos son madres.</p></figure>` : ''}</section>`)
  }

  /* ---------- espacios ---------- */
  {
    const eTot = d.espacios.reduce((s, e) => s + e.n, 0) || 1
    const rows: Row[] = d.espacios.map(e => ({ label: e.g, v: e.n, cls: e.g.startsWith('Sala de') ? 'bar' : e.g === 'Sin dato' ? 'bar-faded' : 'bar-muted', tip: `${e.g}: ${e.n} evaluaciones` }))
    const salas = d.espacios.filter(e => e.g.startsWith('Sala de')).reduce((s, e) => s + e.n, 0)
    out.push(`<section class="sec">${eyebrow('Espacios')}<h2>Espacios de cuidado</h2>
      <p class="lead">${salas / eTot >= 0.4 ? `${salas / eTot >= 0.5 ? 'La mitad' : 'Gran parte'} de las evaluaciones se hizo en salas de 3, 4 y 5 años.` : 'Evaluaciones según el espacio de cuidado donde se realizaron.'}</p>
      <figure class="card"><figcaption><b>Evaluaciones por espacio de cuidado</b><span>${fmt(eTot)} en total</span></figcaption>
      ${barsH(rows, { valW: 104, aria: 'Evaluaciones por espacio de cuidado', fmtVal: r => `${fmt(r.v)} <tspan class="lbl2">(${r0(pct(r.v, eTot))}%)</tspan>` })}
      <p class="src">Evaluaciones vigentes, al ${hoy}.</p></figure>
      ${note('El campo mezcla el nivel de sala (Sala de 3, 4 o 5) con el tipo de institución (jardín, CCI).')}</section>`)
  }

  /* ---------- subgrupos ---------- */
  {
    const bars: Row[] = formsRes.map(f => ({ ...FORM_LABEL[f.bin], v: f.rate, cls: f === formTop ? 'bar-bad' : 'bar-muted', tip: `${FORM_LABEL[f.bin].label} (${FORM_LABEL[f.bin].sub}): ${f.no} de ${f.con_res} no aprobaron` }))
    const totRes = formsRes.reduce((s, f) => s + f.con_res, 0)
    let html = `<section class="sec long">${eyebrow('Subgrupos')}<h2>Diferencias entre subgrupos</h2>
      <p class="lead">${hayMuestra ? (sigEsp || sigNiv ? 'La edad es lo que más pesa; además, algunos subgrupos se apartan de lo esperable.' : 'La edad es lo que más pesa. Una vez considerada, no hay diferencias significativas por escolaridad del adulto ni por espacio de cuidado.') : 'La edad es lo que más pesa. Con pocos casos, las comparaciones entre otros subgrupos no son confiables todavía.'}</p>
      <h3>1 · Por formulario (franja de edad)</h3>`
    if (bars.length) {
      html += `<figure class="card"><figcaption><b>${formTop ? `En el Formulario ${formTop.bin}, ${r0(formTop.rate)}% no aprobó` : 'No aprobó por formulario'}</b><span>Porcentaje de niños y niñas que no aprobó en su última evaluación</span></figcaption>
        ${barsV(bars, { aria: 'Porcentaje que no aprobó por formulario', twoLine: true, H: 290, max: Math.max(20, Math.ceil(Math.max(...bars.map(b => b.v)) / 10) * 10), fmtVal: v => `${r0(v)}%` })}
        <p class="src">${fmt(totRes)} niños y niñas con resultado en las franjas de los formularios 1 a 5. Se muestran las franjas con al menos 10 casos.</p></figure>`
    }
    if (hayMuestra) {
      if (dEsp.length >= 2) html += `<h3>2 · Por espacio de cuidado</h3><figure class="card"><figcaption><b>${sigEsp ? 'Aun considerando la edad, hay diferencias entre espacios' : 'Al considerar la edad, las diferencias entre espacios se reducen'}</b><span>Porcentaje de niños y niñas que no aprobó en su última evaluación</span></figcaption>
        <div class="legend"><span><i class="i-m"></i>Sin ajustar</span><span><i class="i-a"></i>Ajustado por la edad (franja del formulario)</span></div>${dumbbell(dEsp, overall)}
        <p class="src">${fmt(d.ajustado_esp.reduce((s, g) => s + g.n, 0))} niños y niñas con espacio de cuidado y resultado en la última evaluación. Se muestran los espacios con al menos ${MIN_GRUPO} casos.</p></figure>
        ${take('Las salas funcionan como grupos de edad, por eso conviene mirar siempre el valor ajustado por la edad.', sigEsp ? 'warm' : '')}`
      if (dNiv.length >= 2) html += `<h3>3 · Por nivel educativo del adulto</h3><figure class="card"><figcaption><b>${sigNiv ? 'Hay diferencias según el nivel educativo del adulto' : `Los niveles dan resultados parecidos: entre ${r0(Math.min(...dNiv.map(r => r.crude)))}% y ${r0(Math.max(...dNiv.map(r => r.crude)))}%`}</b><span>Porcentaje de niños y niñas que no aprobó en su última evaluación</span></figcaption>
        <div class="legend"><span><i class="i-m"></i>Sin ajustar</span><span><i class="i-a"></i>Ajustado por la edad (franja del formulario)</span></div>${dumbbell(dNiv, overall)}
        <p class="src">${fmt(d.ajustado_nivel.reduce((s, g) => s + g.n, 0))} niños y niñas con nivel educativo del adulto y resultado en la última evaluación.</p></figure>
        ${take(sigNiv ? 'Las diferencias superan lo esperable por azar: conviene revisarlas con el equipo.' : 'Las diferencias están dentro de lo esperable por azar: el nivel educativo del adulto no se asocia con el resultado.', sigNiv ? 'warm' : 'ok')}`
      const otros: string[] = []
      const gV = d.ajustado_genero.find(g => g.g === 'Varon'), gM = d.ajustado_genero.find(g => g.g === 'Mujer')
      if (gV && gM && gV.n >= MIN_GRUPO && gM.n >= MIN_GRUPO)
        otros.push(tile(`${r0(pct(gV.obs, gV.n))}% · ${r0(pct(gM.obs, gM.n))}%`, `<strong>Género:</strong> varones y mujeres que no aprobaron. ${sigGen ? 'La diferencia supera lo esperable por azar.' : 'Diferencia chica, dentro de lo esperable.'}`, sigGen ? 'warm' : ''))
      if (varios) otros.push(tile('<span style="font-size:22px;line-height:1.5">' + (sigMuni ? 'A revisar' : 'Sin brecha') + '</span>', `<strong>Municipio:</strong> ${sigMuni ? 'hay diferencias entre municipios aun considerando la edad.' : 'las diferencias iniciales se explican por la edad de los niños y niñas evaluados.'}`, sigMuni ? 'warm' : ''))
      if (prem && noPrem && prem.n >= 5)
        otros.push(tile(`${r0(pct(prem.obs, prem.n))}% · ${r0(pct(noPrem.obs, noPrem.n))}%`, `<strong>Prematuridad:</strong> ${prem.obs} de ${prem.n} prematuros no aprobaron, contra ${r0(pct(noPrem.obs, noPrem.n))}% del resto.${prem.n < 30 ? ` Señal para seguir: hay solo ${prem.n} casos.` : ''}`, 'warm'))
      if (otros.length) html += `<h3>4 · Otras comparaciones</h3><div class="grid g3">${otros.join('')}</div>`
    } else {
      html += note(`Hay ${fmt(d.ajustado_total.n)} niños y niñas con resultado. Para comparar espacios de cuidado, escolaridad del adulto u otros subgrupos hacen falta al menos ${MIN_COMPARAR}: con menos casos las diferencias serían engañosas.`)
    }
    out.push(html + '</section>')
  }

  /* ---------- variables disponibles ---------- */
  {
    const c = d.cobertura, N = d.total_ninos || 1
    const estado = (p: number): [string, string, string] => (p >= 85 ? ['', 'Sí', ''] : p >= 40 ? ['warm', 'Parcial', 'warm'] : ['bad', 'No', 'bad'])
    const vc = (t: string, p: number, txt: string, extra = '', forceGray = false) => {
      const [cls, lbl] = estado(p)
      const k = forceGray ? 'gray' : cls
      return `<div class="vc ${k}"><h4>${t}</h4><div class="cov">Con dato: ${r0(p)}%${extra}</div><span class="pill ${k}">${forceGray ? 'Todavía no' : lbl}</span><p>${txt}</p></div>`
    }
    const difTxt = (sig: boolean, ok: string, bad: string) => (hayMuestra ? (sig ? bad : ok) : 'Pocos casos para comparar.')
    const cards = [
      vc('Formulario (edad)', 100, formTop ? `${r0(Math.min(...formsRes.map(f => f.rate)))}% a ${r0(formTop.rate)}% no aprobó según la franja.` : 'Es la variable que más pesa.'),
      vc('Género del niño o niña', pct(c.genero, N), difTxt(sigGen, 'Diferencia chica, dentro de lo esperable.', 'Diferencia que conviene revisar.')),
      varios ? vc('Municipio', pct(c.municipio, N), difTxt(sigMuni, 'Las diferencias se explican por la edad.', 'Hay diferencias aun considerando la edad.')) : '',
      vc('Nivel educativo del adulto', pct(c.nivel, N), difTxt(sigNiv, 'Sin diferencias significativas.', 'Hay diferencias que conviene revisar.')),
      vc('Espacio de cuidado', pct(c.esp, d.total_pruebas || 1), difTxt(sigEsp, 'Sin diferencias significativas al considerar la edad.', 'Hay diferencias aun considerando la edad.')),
      vc('Prematuridad', pct(c.prematuro, N), `${fmt(c.prematuro_si)} casos «sí».${prem && prem.n >= 5 ? ` ${r0(pct(prem.obs, prem.n))}% de los prematuros no aprobó.` : ''}`, ` (${fmt(c.prematuro_si)} casos «sí»)`, c.prematuro_si < 30),
      vc('Peso al nacer', pct(c.peso, N), 'Con pocos datos no se puede comparar.', '', pct(c.peso, N) < 85),
      vc('Semanas de gestación, origen de la familia, otro idioma', pct(Math.max(c.semanas, c.origen, c.idioma), N), 'Casi sin cargar.'),
      vc('Encuesta socioeconómica del hogar', pct(c.hogares, N), `${fmt(c.hogares)} hogares cargados.`),
    ].join('')
    out.push(`<section class="sec long">${eyebrow('Datos disponibles')}<h2>Variables para comparar subgrupos</h2>
      <p class="lead">Qué se puede comparar hoy con los datos cargados y qué necesita más información.</p><div class="vcards">${cards}</div></section>`)
  }

  /* ---------- recomendaciones ---------- */
  {
    const q = d.calidad, c = d.cobertura
    const rec: [string, string][] = []
    if (q.pruebas_sin_resultado > 0) rec.push(['Cargar el resultado de cada evaluación', `${fmt(q.pruebas_sin_resultado)} evaluaciones (${r0(pct(q.pruebas_sin_resultado, d.total_pruebas))}%) no tienen resultado; en ${fmt(res.sin_resultado)} niños y niñas es la última.`])
    if (q.ninos_sin_evaluacion > 0) rec.push(['Evaluar a quienes aún no tienen ninguna evaluación', `Son ${fmt(q.ninos_sin_evaluacion)} niños y niñas registrados.`])
    if (q.duplicados > 0) rec.push(['Revisar posibles duplicados', `${fmt(q.duplicados)} casos con más de una evaluación del mismo niño o niña en la misma fecha.`])
    if (q.antes_de_nacer + q.fecha_futura > 0) rec.push(['Controlar las fechas', [q.antes_de_nacer && `${q.antes_de_nacer} evaluaciones con fecha anterior al nacimiento`, q.fecha_futura && `${q.fecha_futura} con fecha futura`].filter(Boolean).join(' y ') + '.'])
    const faltan = [q.sin_genero && `${q.sin_genero} niños y niñas sin género`, q.sin_municipio && `${q.sin_municipio} sin municipio`, q.sin_espacio && `${q.sin_espacio} evaluaciones sin espacio de cuidado`].filter(Boolean)
    if (faltan.length) rec.push(['Completar los datos que faltan', faltan.join(', ') + '.'])
    if (d.espacios.some(e => e.g.startsWith('Sala de'))) rec.push(['Unificar el espacio de cuidado', 'Cargar por separado el nivel de sala (Sala de 3, 4 o 5) y el tipo de institución.'])
    if (pct(c.prematuro, d.total_ninos || 1) < 85 || pct(c.peso, d.total_ninos || 1) < 85) rec.push(['Cargar prematuridad y peso al nacer', `Hoy hay datos para el ${r0(pct(c.prematuro, d.total_ninos || 1))}% y el ${r0(pct(c.peso, d.total_ninos || 1))}%; completarlos permitiría nuevas comparaciones.`])
    out.push(`<section class="sec">${eyebrow('Próximos pasos')}<h2>Recomendaciones para la carga de datos</h2>
      <p class="lead">${rec.length ? `${NUM[rec.length] ?? rec.length} ajuste${rec.length > 1 ? 's' : ''} mejorarían la calidad de los números.` : 'No se detectaron problemas de carga para corregir.'}</p>
      <div class="cards2">${rec.map((r, i) => `<div class="rec"><div class="n">${i + 1}</div><div><b>${r[0]}</b><span>${r[1]}</span></div></div>`).join('')}</div></section>`)
  }

  /* ---------- metodología ---------- */
  out.push(`<section class="sec">${eyebrow('Metodología')}<h2>Notas metodológicas</h2><ul class="notes">
    <li><b>Fecha de corte:</b> ${hoy}. Las cifras se calculan en el momento de abrir el informe.</li>
    <li><b>Alcance:</b> ${esc(alcanceTexto)}.</li>
    <li><b>Qué se cuenta:</b> niños y niñas activos; no se incluyen registros anulados${d.alcance === 'todas' ? ' ni los de prueba del sistema' : ''}.</li>
    <li><b>Última evaluación:</b> la de fecha más reciente de cada niño o niña; las anuladas no cuentan.</li>
    <li><b>Requieren derivación a PRUNAPE:</b> las dos últimas evaluaciones están sin aprobar.</li>
    <li><b>Hitos:</b> porcentaje de respuestas «no pasa» sobre las veces que se preguntó cada hito, que depende de la edad.</li>
    <li><b>Edades:</b> a la fecha de la última evaluación, en las franjas de los formularios.</li>
    <li><b>Pesquisa:</b> el resultado orienta el seguimiento; no es un diagnóstico.</li>
    <li><b>Criterio de aprobación:</b> cada formulario tiene el suyo.</li>
    <li><b>Comparación entre subgrupos:</b> cada grupo se compara con lo esperable según su formulario (franja de edad), tomando como referencia las tasas de todo el sistema; una diferencia es significativa si supera lo que se espera por azar (confianza del 95%). Se muestran subgrupos con al menos ${MIN_GRUPO} casos y solo si hay ${MIN_COMPARAR} niños y niñas con resultado.</li>
  </ul></section>`)

  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Panorama Pre-PRUNAPE · ${esc(alcanceTexto)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>${css}</style></head><body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="person" viewBox="0 0 24 24"><circle cx="12" cy="6.5" r="4.2"/><path d="M3.5 22v-2.6A6.4 6.4 0 0 1 9.9 13h4.2a6.4 6.4 0 0 1 6.4 6.4V22z"/></symbol></svg>
<header class="hero"><div class="wrap">
  <div class="brand"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><polyline points="3.5 11.5 8 11.5 10 8 14 14 16 10 20.5 11.5"/></svg>Sistema Pre-PRUNAPE</div>
  <h1>Panorama general del desarrollo infantil</h1>
  <p class="sub">${esc(alcanceTexto)} · ${MESES_LARGO[fecha.getMonth()][0].toUpperCase() + MESES_LARGO[fecha.getMonth()].slice(1)} ${anio} · Datos al ${hoy}</p>
</div></header>
<main class="wrap"><div class="kpis">${kpis}</div>${out.join('\n')}
<footer>Fuente: Sistema Pre-PRUNAPE · Datos al ${hoy} · Cifras agregadas, sin datos personales de niños, niñas ni adultos.</footer></main></body></html>`
}
