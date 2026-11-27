import { defineEventHandler, deleteCookie, sendRedirect } from 'h3'

export default defineEventHandler((event) => {
  deleteCookie(event, 'kb_token', { path: '/' })
  return sendRedirect(event, '/')
})
