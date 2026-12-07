import { getRequestURL, getRouterParam, proxyRequest, setResponseHeader } from 'h3'

export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)

  setResponseHeader(event, 'Cache-Control', 'private, no-store')

  const upstreamBaseUrl = new URL(config.public.apiBaseUrl)
  const upstreamUrl = new URL(`/${getRouterParam(event, 'path') ?? ''}`, upstreamBaseUrl)
  if (upstreamUrl.origin !== upstreamBaseUrl.origin) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid API path.',
    })
  }
  upstreamUrl.search = getRequestURL(event).search

  return proxyRequest(event, upstreamUrl.toString(), {
    headers: {
      cookie: '',
    },
  })
})
