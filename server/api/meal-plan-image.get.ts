import { createError, getQuery, setResponseHeaders } from 'h3'
import { createStepTimer, formatBytes, logMealPlanImage, newRequestId, toServerTiming, warnMealPlanImage } from '../utils/mealPlanImage/log'
import { MealPlanImageOptionsError, parseMealPlanImageOptions } from '../utils/mealPlanImage/options'
import { renderMealPlanImage } from '../utils/mealPlanImage/render'

export default defineEventHandler(async (event) => {
  setResponseHeaders(event, { 'Cache-Control': 'private, no-store' })

  const requestId = newRequestId()
  const timer = createStepTimer(requestId)

  try {
    const query = getQuery(event)
    logMealPlanImage(requestId, 'request received')

    let options: ReturnType<typeof parseMealPlanImageOptions>
    try {
      options = parseMealPlanImageOptions(
        Object.fromEntries(
          Object.entries(query).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value?.toString()]),
        ),
      )
    } catch (error) {
      if (error instanceof MealPlanImageOptionsError) throw createError({ statusCode: 400, statusMessage: error.message })
      throw error
    }

    const { png, timings, cache } = await renderMealPlanImage(event, options, requestId)

    // Steps of the render itself are only measured for the request that actually rendered.
    const serverTiming = toServerTiming({ ...timer.timings, ...(cache === 'miss' ? timings : {}) })
    setResponseHeaders(event, {
      'Content-Type': 'image/png',
      'Content-Disposition': `${options.inline ? 'inline' : 'attachment'}; filename="speiseplan-${options.date}.png"`,
      'Server-Timing': `${serverTiming ? `${serverTiming}, ` : ''}total;dur=${timer.totalMs()}`,
      'X-Meal-Plan-Image-Request': requestId,
    })
    logMealPlanImage(requestId, `responded in ${timer.totalMs()}ms (cache ${cache}, ${formatBytes(png.byteLength)})`)
    return Buffer.from(png)
  } catch (error) {
    const statusCode = (error as { statusCode?: number }).statusCode ?? 500
    warnMealPlanImage(requestId, `failed after ${timer.totalMs()}ms with HTTP ${statusCode}: ${error instanceof Error ? error.message : String(error)}`)
    throw error
  }
})
