export const READER_FONT_SIZES = [14, 16, 18, 20, 22, 24] as const
export type ReaderFontSize = (typeof READER_FONT_SIZES)[number]

export const getReaderFontSize = (): ReaderFontSize => {
  const saved = Number(localStorage.getItem('readerFontSize'))
  return READER_FONT_SIZES.includes(saved as ReaderFontSize)
    ? (saved as ReaderFontSize)
    : 18
}

export const setReaderFontSize = (size: ReaderFontSize) => {
  localStorage.setItem('readerFontSize', String(size))
}