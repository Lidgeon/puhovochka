declare const Deno: any;
// @ts-ignore
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
// @ts-ignore
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
// @ts-ignore
import bcrypt from 'https://esm.sh/bcryptjs@2.4.3'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { nickname, securityAnswer, newPassword } = await req.json()

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // 1. Находим профиль по никнейму
    const { data: profile, error } = await supabaseAdmin
      .from('profiles')
      .select('id, security_answer_hash')
      .eq('nickname', nickname)
      .single()

    if (error || !profile) throw new Error('Пользователь не найден')

    // 2. Сверяем ответ (сравниваем сырой ответ с хэшем из базы)
    const isValid = await bcrypt.compare(securityAnswer.trim().toLowerCase(), profile.security_answer_hash)
    if (!isValid) throw new Error('Неверный ответ на секретный вопрос')

    // 3. Меняем пароль
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
      profile.id,
      { password: newPassword }
    )
    if (updateError) throw updateError

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})