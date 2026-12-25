'use client'

import { useQuery } from '@tanstack/react-query'
import { api } from './api'

/** Whether the studio has published work or posts, so empty pages aren't linked. */
export function usePublished() {
  const portfolio = useQuery({ queryKey: ['portfolio', 'published'], queryFn: () => api.portfolio.list() })
  const posts = useQuery({ queryKey: ['posts', 'public'], queryFn: () => api.posts.list() })
  return { hasPortfolio: !!portfolio.data?.length, hasPosts: !!posts.data?.length }
}
