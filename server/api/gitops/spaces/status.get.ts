import { defineEventHandler } from 'h3'
import { getSpacesStatus } from '../../../utils/spacesSync'

export default defineEventHandler(async () => {
  const spaces = await getSpacesStatus()
  return {
    totalSpaces: spaces.length,
    spaces
  }
})
