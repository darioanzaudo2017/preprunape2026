import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { InformeData } from './buildInforme'

/** Cifras del informe según el acceso del usuario (la base filtra por rol y localidades). */
export function useInformePanorama(localidad: string | null) {
  return useQuery({
    queryKey: ['informe-panorama', localidad],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc('get_informe_panorama', { p_localidad: localidad })
      if (error) throw error
      return data as InformeData
    },
    staleTime: 60_000,
  })
}
