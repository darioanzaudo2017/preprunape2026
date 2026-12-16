import { useEffect, useState } from 'react'
import { createBrowserRouter, Navigate, Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { useUserRole } from '../hooks/useUserRole'
import LoginPage from '../pages/Login'
import RegisterPage from '../pages/Register'
import ForgotPasswordPage from '../pages/ForgotPassword'
import UpdatePasswordPage from '../pages/UpdatePassword'
import DashboardPage from '../pages/Dashboard'
import NinosPage from '../pages/Ninos'
import NuevoNinoPage from '../pages/NuevoNino'
import NinoDetailPage from '../pages/NinoDetail'
import NuevaPruebaPage from '../pages/NuevaPrueba'
import ConfigPage from '../pages/ConfigPage'
import EvaluacionesPage from '../pages/Evaluaciones'
import MapaPage from '../pages/Mapa'
import InstitucionesPage from '../pages/Instituciones'
import InstitucionDetailPage from '../pages/InstitucionDetail'
import DashboardIndicadoresPage from '../pages/DashboardIndicadores'
import PendienteAprobacion from '../pages/PendienteAprobacion'
import EncuestaPublica from '../pages/EncuestaPublica'
import DashboardExternoPage from '../pages/DashboardExterno'
import ConsultaFamiliar from '../pages/ConsultaFamiliar'
import InformesPage from '../pages/Informes'
import InformeSituacionPage from '../pages/InformeSituacion'
import InstallAppButton from '../components/shared/InstallAppButton'
import NovedadesButton from '../components/shared/NovedadesButton'
import { LayoutDashboard, Users, MapPin, LogOut, HeartPulse, ShieldCheck, Settings, Network, BarChart2, FileText, Menu, X } from 'lucide-react'

// ProtectedRoute Component
function ProtectedRoute() {
  const { session, loading } = useAuthStore()
  const { isPending } = useUserRole()


  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-brand-slate">
        <div className="flex flex-col items-center gap-4">
          <HeartPulse className="h-12 w-12 animate-pulse text-brand-teal" />
          <span className="font-display font-medium text-brand-navy">Cargando aplicación...</span>
        </div>
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" replace />
  }

  if (isPending) {
    return <Navigate to="/pendiente" replace />
  }

  return <Layout />
}

const ROL_LABELS: Record<string, string> = {
  admin: 'Administrador',
  coordinador: 'Coordinador',
  agente_municipio: 'Agente Municipio',
}

const ROL_COLORS: Record<string, string> = {
  admin: 'bg-rose-500/20 text-rose-300',
  coordinador: 'bg-sky-500/20 text-sky-300',
  agente_municipio: 'bg-emerald-500/20 text-emerald-300',
}

// Layout with Sidebar and Navigation
function Layout() {
  const { user, signOut } = useAuthStore()
  const { rol, localidad, displayName, isAdmin } = useUserRole()
  const location = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  // Cerrar el menú lateral (celular) al cambiar de pantalla
  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  const handleSignOut = async () => {
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (err) {
      console.error('Error handling signout redirection:', err)
    }
  }

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, visible: true },
    { name: 'Niños (NNyA)', path: '/ninos', icon: Users, visible: true },
    { name: 'Indicadores', path: '/indicadores', icon: BarChart2, visible: true },
    { name: 'Instituciones Red PI', path: '/instituciones', icon: Network, visible: true },
    { name: 'Informe de situación', path: '/informe-situacion', icon: FileText, visible: true },
    { name: 'Informe panorama (12/11)', path: '/informes', icon: FileText, visible: isAdmin },
    { name: 'Configuración', path: '/config', icon: Settings, visible: isAdmin },
  ].filter((item) => item.visible)

  return (
    <div className="flex h-screen w-screen bg-brand-slate overflow-hidden">
      {/* Fondo oscuro del menú en celular */}
      {menuOpen && (
        <div
          className="no-print fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar: fija en escritorio, cajón deslizable en celular */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-brand-navy text-white flex flex-col justify-between shadow-lg overflow-y-auto transition-transform duration-200 lg:static lg:translate-x-0 lg:shrink-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Header */}
          <div className="p-4 border-b border-brand-navy-light flex items-center gap-2">
            <img
              src="/logo-primeros-pasos.png"
              alt="Primeros Pasos - Sistema de Datos para el Monitoreo de los Primeros Años"
              className="flex-1 min-w-0 h-auto"
            />
            <button
              onClick={() => setMenuOpen(false)}
              className="lg:hidden p-1 rounded-md text-slate-300 hover:bg-brand-navy-light shrink-0"
              aria-label="Cerrar menú"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive =
                item.path === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.path)

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-brand-teal text-white shadow-md'
                      : 'text-slate-300 hover:bg-brand-navy-light hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.name}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Footer User Profile & SignOut */}
        <div className="p-4 border-t border-brand-navy-light space-y-3">
          <InstallAppButton variant="dark" />
          <NovedadesButton />

          <div className="flex items-start gap-3 px-2">
            <div className="h-10 w-10 rounded-full bg-brand-teal flex items-center justify-center font-display font-semibold text-white shrink-0">
              {(displayName || user?.email || 'U')[0].toUpperCase()}
            </div>
            <div className="overflow-hidden flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{displayName || user?.email || 'Usuario'}</p>
              {localidad && (
                <p className="text-[10px] text-slate-400 truncate flex items-center gap-1 mt-0.5">
                  <MapPin className="h-2.5 w-2.5 shrink-0" />{localidad}
                </p>
              )}
              {rol && (
                <span className={`inline-flex items-center gap-0.5 mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${ROL_COLORS[rol] ?? 'bg-slate-500/20 text-slate-300'}`}>
                  <ShieldCheck className="h-2.5 w-2.5" />
                  {ROL_LABELS[rol] ?? rol}
                </span>
              )}
            </div>
          </div>

          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-rose-300 hover:bg-rose-950/30 hover:text-rose-200 transition-colors"
          >
            <LogOut className="h-5 w-5" />
            Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-brand-slate-border flex items-center justify-between gap-3 px-4 sm:px-8 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-brand-navy hover:bg-slate-100"
              aria-label="Abrir menú"
            >
              <Menu className="h-6 w-6" />
            </button>
            <span className="font-display font-medium text-brand-navy text-sm truncate">
              {new Date().toLocaleDateString('es-AR', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="hidden sm:inline text-xs text-brand-slate-text font-medium">Supabase Conectado</span>
          </div>
        </header>

        {/* Scrollable Page Container */}
        <div className="flex-1 overflow-y-auto bg-brand-slate">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

// Router configuration
export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
  {
    path: '/forgot-password',
    element: <ForgotPasswordPage />,
  },
  {
    path: '/update-password',
    element: <UpdatePasswordPage />,
  },
  {
    path: '/pendiente',
    element: <PendienteAprobacion />,
  },
  {
    path: '/encuesta/:token',
    element: <EncuestaPublica />,
  },
  {
    path: '/consulta',
    element: <ConsultaFamiliar />,
  },
  {
    path: '/org',
    element: <DashboardExternoPage />,
  },
  {
    path: '/org/:token',
    element: <DashboardExternoPage />,
  },
  {
    path: '/',
    element: <ProtectedRoute />,
    children: [
      {
        path: '',
        element: <DashboardPage />,
      },
      {
        path: 'ninos',
        element: <NinosPage />,
      },
      {
        path: 'ninos/nuevo',
        element: <NuevoNinoPage />,
      },
      {
        path: 'ninos/:id',
        element: <NinoDetailPage />,
      },
      {
        path: 'ninos/:id/nueva-prueba',
        element: <NuevaPruebaPage />,
      },
      {
        path: 'config',
        element: <ConfigPage />,
      },
      {
        path: 'evaluaciones',
        element: <EvaluacionesPage />,
      },
      {
        path: 'mapa',
        element: <MapaPage />,
      },
      {
        path: 'instituciones',
        element: <InstitucionesPage />,
      },
      {
        path: 'instituciones/:id',
        element: <InstitucionDetailPage />,
      },
      {
        path: 'indicadores',
        element: <DashboardIndicadoresPage />,
      },
      {
        path: 'informes',
        element: <InformesPage />,
      },
      {
        path: 'informe-situacion',
        element: <InformeSituacionPage />,
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])
