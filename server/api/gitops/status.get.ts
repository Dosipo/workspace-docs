import { defineEventHandler } from 'h3'
import { getGitOpsStatus } from '../../utils/gitops'

export default defineEventHandler(async (event) => {
  const status = await getGitOpsStatus(event)
  return status
})
