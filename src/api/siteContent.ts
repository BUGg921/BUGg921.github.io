import type { LinkCategory, LinkCategoryId, LinkDefinition } from '~/config/links'
import type { NowFocus } from '~/config/about'
import type { ServiceChannel, ServiceChannelId } from '~/config/services'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '')
const REQUEST_TIMEOUT_MS = 3000
const LINK_CATEGORY_IDS: LinkCategoryId[] = ['mine', 'learning', 'daily']
const SERVICE_CHANNEL_IDS: ServiceChannelId[] = ['xianyu', 'github']

interface LinksContent {
  categories: LinkCategory[]
  links: LinkDefinition[]
}

interface ApiListResponse {
  data: unknown[]
  updatedAt: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string')
}

function hasString(record: Record<string, unknown>, key: string) {
  return typeof record[key] === 'string'
}

function parseApiListResponse(value: unknown): ApiListResponse | null {
  if (!isRecord(value) || !Array.isArray(value.data) || typeof value.updatedAt !== 'string')
    return null

  return {
    data: value.data,
    updatedAt: value.updatedAt,
  }
}

function isLinkCategoryId(value: unknown): value is LinkCategoryId {
  return typeof value === 'string' && LINK_CATEGORY_IDS.includes(value as LinkCategoryId)
}

function isServiceChannelId(value: unknown): value is ServiceChannelId {
  return typeof value === 'string' && SERVICE_CHANNEL_IDS.includes(value as ServiceChannelId)
}

export function parseLinksContent(value: unknown): LinksContent | null {
  const response = parseApiListResponse(value)
  if (!response)
    return null

  const categories: LinkCategory[] = []
  const links: LinkDefinition[] = []

  for (const rawCategory of response.data) {
    if (
      !isRecord(rawCategory)
      || !isLinkCategoryId(rawCategory.id)
      || !hasString(rawCategory, 'name')
      || !hasString(rawCategory, 'label')
      || !hasString(rawCategory, 'description')
      || !Array.isArray(rawCategory.links)
    )
      return null

    categories.push({
      id: rawCategory.id,
      name: rawCategory.name as string,
      label: rawCategory.label as string,
      description: rawCategory.description as string,
    })

    for (const rawLink of rawCategory.links) {
      if (
        !isRecord(rawLink)
        || !hasString(rawLink, 'id')
        || !hasString(rawLink, 'name')
        || !hasString(rawLink, 'description')
        || !hasString(rawLink, 'url')
        || !hasString(rawLink, 'displayUrl')
        || !hasString(rawLink, 'icon')
        || !isStringArray(rawLink.tags)
        || !hasString(rawLink, 'accent')
        || typeof rawLink.external !== 'boolean'
      )
        return null

      links.push({
        id: rawLink.id as string,
        category: rawCategory.id,
        name: rawLink.name as string,
        description: rawLink.description as string,
        url: rawLink.url as string,
        displayUrl: rawLink.displayUrl as string,
        icon: rawLink.icon as string,
        tags: rawLink.tags,
        accent: rawLink.accent as string,
        external: rawLink.external,
      })
    }
  }

  return { categories, links }
}

export function parseServicesContent(value: unknown): ServiceChannel[] | null {
  const response = parseApiListResponse(value)
  if (!response)
    return null

  const services: ServiceChannel[] = []

  for (const rawService of response.data) {
    if (
      !isRecord(rawService)
      || !isServiceChannelId(rawService.id)
      || !hasString(rawService, 'name')
      || !hasString(rawService, 'label')
      || !hasString(rawService, 'description')
      || !hasString(rawService, 'href')
      || !hasString(rawService, 'icon')
      || !hasString(rawService, 'action')
      || !hasString(rawService, 'note')
      || typeof rawService.external !== 'boolean'
      || typeof rawService.available !== 'boolean'
    )
      return null

    services.push({
      id: rawService.id,
      name: rawService.name as string,
      label: rawService.label as string,
      description: rawService.description as string,
      href: rawService.href as string,
      icon: rawService.icon as string,
      action: rawService.action as string,
      note: rawService.note as string,
      external: rawService.external,
      available: rawService.available,
    })
  }

  return services
}

export function parseNowContent(value: unknown): NowFocus[] | null {
  const response = parseApiListResponse(value)
  if (!response)
    return null

  const items: NowFocus[] = []

  for (const rawItem of response.data) {
    if (
      !isRecord(rawItem)
      || !hasString(rawItem, 'id')
      || !hasString(rawItem, 'index')
      || !hasString(rawItem, 'title')
      || !hasString(rawItem, 'description')
      || !hasString(rawItem, 'icon')
      || !hasString(rawItem, 'accent')
    )
      return null

    items.push({
      id: rawItem.id as string,
      index: rawItem.index as string,
      title: rawItem.title as string,
      description: rawItem.description as string,
      icon: rawItem.icon as string,
      accent: rawItem.accent as string,
    })
  }

  return items
}

async function requestContent<T>(
  path: string,
  parser: (value: unknown) => T | null,
): Promise<T | null> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(API_BASE_URL ? `${API_BASE_URL}${path}` : path, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    if (!response.ok)
      return null

    return parser(await response.json())
  }
  catch {
    return null
  }
  finally {
    window.clearTimeout(timeout)
  }
}

export function fetchLinksContent() {
  return requestContent('/api/v1/links', parseLinksContent)
}

export function fetchServicesContent() {
  return requestContent('/api/v1/services', parseServicesContent)
}

export function fetchNowContent() {
  return requestContent('/api/v1/now', parseNowContent)
}
