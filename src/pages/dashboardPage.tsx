export const DashboardPage = () => {
  return (
    // Главный контейнер: на мобилке колонка (flex-col), на десктопе строка (md:flex-row)
    <div className="max-w-4xl mx-auto flex flex-col md:flex-row gap-6 md:gap-10 items-center justify-center w-full p-4">
      {/* Левая колонка (текст) */}
      <div className="w-full md:w-1/2 max-w-md md:max-h-[80vh] flex flex-col justify-center">
        <h1 className="text-2xl font-bold mb-4">Настало время великого пушения</h1>
        <p className="text-muted-foreground">
          Я не умею в пафосные мотивирующие тексты, у меня лапки. Сделайте вид, что вы
          смотивированы, спасибо.
        </p>
      </div>

      {/* Правая колонка (картинка) */}
      <div className="w-full md:w-1/2 flex justify-center md:justify-end">
        <img
          src="/main.png"
          alt="Мы или пишем или едим и торт уже кончился"
          className="w-full max-h-[40vh] md:max-h-[80vh] object-cover rounded-xl"
        />
      </div>
    </div>
  )
}
