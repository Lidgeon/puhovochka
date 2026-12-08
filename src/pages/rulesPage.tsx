import { TabContainer } from '@/components/tabContainer'
import { RulesContent } from '@/components/rulesContent'

export const RulesPage = () => {
  return (
    <TabContainer title="Правила">
      <div className="max-w-4xl mx-auto py-8 px-4">
        <RulesContent />
      </div>
    </TabContainer>
  )
}
