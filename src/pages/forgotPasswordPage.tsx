import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getSecurityQuestion, resetPassword } from '@/api/authApi'
import { SECURITY_QUESTIONS } from '@/constants/securityQuestions'

export const ForgotPasswordPage = () => {
  const [step, setStep] = useState<1 | 2>(1)
  const [nickname, setNickname] = useState('')
  const [questionId, setQuestionId] = useState<number | null>(null)
  const [answer, setAnswer] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleNext = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const id = await getSecurityQuestion(nickname)
      setQuestionId(id)
      setStep(2)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка поиска пользователя')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSuccess(false)
    setLoading(true)

    try {
      await resetPassword({
        nickname,
        securityAnswer: answer,
        newPassword,
      })
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка восстановления пароля')
    } finally {
      setLoading(false)
    }
  }

  const questionText = SECURITY_QUESTIONS.find((q) => q.id === questionId)?.text ?? ''

  return (
    <div className="max-w-4xl mx-auto p-8">
      <h1 className="text-xl font-bold">Восстановление пароля</h1>
      {step === 1 ? (
        <form className="mt-4 flex flex-col gap-3" onSubmit={handleNext}>
          <Input
            placeholder="Никнейм"
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            maxLength={32}
            required
          />
          {error && <p className="text-destructive text-sm">{error}</p>}
          <Button type="submit" disabled={loading}>
            {loading ? 'Поиск...' : 'Далее'}
          </Button>
        </form>
      ) : (
        <form className="mt-4 flex flex-col gap-3" onSubmit={handleSubmit}>
          <p className="text-muted-foreground">{questionText}</p>
          <Input
            placeholder="Ответ на секретный вопрос"
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            maxLength={32}
            required
          />
          <Input
            type="password"
            placeholder="Новый пароль"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            maxLength={32}
            required
          />
          {error && <p className="text-destructive text-sm">{error}</p>}
          {success && <p className="text-basetext-green-600">Пароль успешно изменён</p>}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setStep(1)
                setError(null)
              }}
            >
              Назад
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Отправка...' : 'Сбросить пароль'}
            </Button>
          </div>
        </form>
      )}
      <div className="mt-4 text-m">
        <Link to="/login" className="text-primary hover:underline">
          Вернуться ко входу
        </Link>
      </div>
    </div>
  )
}
