import type { StoryWithStats } from '@/components/myResults'
import type { StoryListItem } from '@/types/story'

type Guess = { story_id: string; target_profile_id: string; guesser_id: string }
type Participant = { contest_id: string }
type Contest = { id: string; theme: string | null; is_active: boolean; current_phase: string }
type ContestStory = Pick<StoryListItem, 'id' | 'contest_id' | 'user_id'>

export function computeStoriesWithStats(
  myStories: StoryListItem[],
  allContestStories: ContestStory[],
  allGuesses: Guess[],
  guessingParticipants: Participant[],
  userId: string,
  contests: Contest[]
): StoryWithStats[] {
  const contestById = Object.fromEntries(contests.map((c) => [c.id, c]))
  const storyContestMap: Record<string, string> = {}
  const storyAuthorMap: Record<string, string> = {}

  allContestStories.forEach((s) => {
    if (s.contest_id) storyContestMap[s.id] = s.contest_id
    storyAuthorMap[s.id] = s.user_id
  })

  const correctByContest: Record<string, Record<string, number>> = {}
  const guessersByContest: Record<string, Set<string>> = {}

  allGuesses.forEach((g) => {
    const contestId = storyContestMap[g.story_id]
    if (!contestId) return
    if (!guessersByContest[contestId]) guessersByContest[contestId] = new Set()
    guessersByContest[contestId].add(g.guesser_id)
    
    if (!correctByContest[contestId]) correctByContest[contestId] = {}
    if (!(g.guesser_id in correctByContest[contestId])) {
      correctByContest[contestId][g.guesser_id] = 0
    }
    if (g.target_profile_id === storyAuthorMap[g.story_id]) {
      correctByContest[contestId][g.guesser_id] += 1
    }
  })

  const rankByContest: Record<string, Record<string, number>> = {}
  Object.entries(correctByContest).forEach(([contestId, counts]) => {
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
    const rankMap: Record<string, number> = {}
    let currentRank = 1
    let prevCount = -1
    sorted.forEach(([guesserId, count], idx) => {
      if (count !== prevCount) {
        currentRank = idx + 1
        prevCount = count
      }
      rankMap[guesserId] = currentRank
    })
    rankByContest[contestId] = rankMap
  })

  const guessersCountByContest: Record<string, number> = {}
  guessingParticipants.forEach((gp) => {
    guessersCountByContest[gp.contest_id] = (guessersCountByContest[gp.contest_id] || 0) + 1
  })

  return myStories.map((story) => {
    const contest = story.contest_id ? contestById[story.contest_id] : null
    const showResults = !!contest && (!contest.is_active || contest.current_phase === 'results')
    const contestId = story.contest_id

    const myGuessesList = allGuesses.filter((g) => g.guesser_id === userId)
    const myCorrectGuesses = myGuessesList.filter((g) => {
      const authorId = storyAuthorMap[g.story_id]
      return g.target_profile_id === authorId
    }).length
    const myTotalGuesses = myGuessesList.length
    const myGuessPercent =
      myTotalGuesses > 0 ? Math.round((myCorrectGuesses / myTotalGuesses) * 100) : 0

    const guessesOnMyStory = allGuesses.filter((g) => g.story_id === story.id)
    const correctGuesses = guessesOnMyStory.filter(
      (g) => g.target_profile_id === story.user_id
    ).length
    const totalGuesses = guessesOnMyStory.length
    const percent = totalGuesses > 0 ? Math.round((correctGuesses / totalGuesses) * 100) : 0

    const userPlace = contestId ? rankByContest[contestId]?.[userId] ?? null : null
    const totalGuessers = contestId ? guessersCountByContest[contestId] ?? 0 : 0

    return {
      story,
      theme: contest?.theme ?? null,
      showResults,
      myCorrectGuesses,
      myTotalGuesses,
      myGuessPercent,
      correctGuesses,
      totalGuesses,
      percent,
      userPlace,
      totalGuessers,
      reviewsCount: 0,
      reviewsChars: 0,
    }
  })
}