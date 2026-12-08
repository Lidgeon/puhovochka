import { type ReactNode } from 'react'

interface TabContainerProps {
  title: string
  children: ReactNode
}

export const TabContainer = ({ children }: TabContainerProps) => {
  return <div className="mb-6">{children}</div>
}
