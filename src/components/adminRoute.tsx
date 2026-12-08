import { useQuery } from '@tanstack/react-query'
import { Navigate, Outlet } from 'react-router-dom'
import { supabase } from '@/api/supabaseClient'

export const AdminRoute = () => {
  const { data: profile, isLoading } = useQuery({
    queryKey: ['current-profile-role'],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return null

      const { data } = await supabase.from('profiles').select('role').eq('id', user.id).single()
      return data
    },
  })

  if (isLoading) return <div className="p-8 text-center">Проверка на золотушность...</div>

  // Если профиль не загрузился или роль не админ - выкидываем на главную
  if (!profile || profile.role !== 'admin') {
    return <Navigate to="/profile" replace />
  }

  return <Outlet />
}
