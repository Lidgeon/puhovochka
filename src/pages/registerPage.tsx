import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SECURITY_QUESTIONS } from '@/constants/securityQuestions'
import { loginUser, registerUser } from '@/api/authApi'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export const RegisterPage = () => {
  const navigate = useNavigate()
  const [nickname, setNickname] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [vkGuessName, setVkGuessName] = useState('')
  const [securityQuestionId, setSecurityQuestionId] = useState<number>(SECURITY_QUESTIONS[0].id)
  const [securityAnswer, setSecurityAnswer] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [nicknameError, setNicknameError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setNicknameError(null)
    setLoading(true)

    if (nickname === '') {
      setNicknameError('Введите никнейм')
      setLoading(false)
      return
    }

    try {
      await registerUser({
        nickname,
        password,
        displayName,
        vkGuessName,
        securityQuestionId,
        securityAnswer,
      })
      try {
        await loginUser(nickname, password)
        navigate('/profile')
      } catch {
        navigate('/login')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка регистрации')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto my-8 px-4 sm:px-6">
      <h1 className="text-xl font-bold text-center">Регистрация в орден пушочков</h1>
      <form className="mt-4 flex flex-col gap-3" onSubmit={handleSubmit}>
        <Input
          placeholder="Никнейм"
          value={nickname}
          onChange={(event) => setNickname(event.target.value.replace(/\s/g, ''))}
          maxLength={32}
        />
        {nicknameError && <p className="text-destructive text-sm">{nicknameError}</p>}
        <Input
          type="password"
          placeholder="Пароль"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          maxLength={32}
        />
        <Input
          placeholder="Отображаемое имя"
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          maxLength={32}
        />
        <Input
          placeholder="Имя для идентификации (вк имя подойдет)"
          value={vkGuessName}
          onChange={(event) => setVkGuessName(event.target.value)}
          maxLength={32}
        />
        <Select
          value={String(securityQuestionId)}
          onValueChange={(value) => setSecurityQuestionId(Number(value))}
        >
          <SelectTrigger className="h-8 w-full rounded-lg border border-input bg-secondary px-2.5 py-1 text-base text-foreground focus:ring-ring/50">
            <SelectValue placeholder="Выберите вопрос" />
          </SelectTrigger>
          <SelectContent>
            {SECURITY_QUESTIONS.map((question) => (
              <SelectItem key={question.id} value={String(question.id)}>
                {question.text}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          placeholder="Ответ на секретный вопрос"
          value={securityAnswer}
          onChange={(event) => setSecurityAnswer(event.target.value)}
          maxLength={32}
        />
        {error && <p className="text-destructive">{error}</p>}
        <Button type="submit" disabled={loading} className="h-10 text-base font-semibold mt-2">
          {loading ? 'Проверка пушочности...' : 'Запушочиться!'}
        </Button>
      </form>
      <div className="mt-6 text-m">
        Вы уже пушочек? {''}
        <Link to="/login" className="text-primary hover:underline font-bold">
          Войти
        </Link>
      </div>
    </div>
  )
}
