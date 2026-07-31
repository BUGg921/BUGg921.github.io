const ADMIN_API_BASE_URL = (
  import.meta.env.VITE_ADMIN_API_BASE_URL
    || 'http://127.0.0.1:18080/api/v1'
).replace(/\/$/, '')

interface ApiResult<T> {
  success: boolean
  data: T
  message: string | null
}

interface ProblemDetail {
  detail?: string
  title?: string
}

export class AdminApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'AdminApiError'
    this.status = status
  }
}

export interface AdminSession {
  token: string
  tokenType: string
  expiresAt: string
  username: string
}

export interface LinkCategoryOption {
  id: number
  code: string
  name: string
}

export interface AdminLink {
  id: number
  publicId: string
  categoryId: number
  categoryCode: string
  categoryName: string
  name: string
  description: string
  url: string
  displayUrl: string
  icon: string
  tags: string[]
  accent: string
  external: boolean
  sortOrder: number
  enabled: boolean
  updatedAt: string
}

export type AdminLinkInput = Omit<
  AdminLink,
  'id' | 'categoryId' | 'categoryName' | 'updatedAt'
>

export interface AdminServiceItem {
  id: number
  publicId: string
  name: string
  label: string
  description: string
  href: string
  icon: string
  action: string
  note: string
  external: boolean
  status: 'available' | 'paused' | 'draft'
  sortOrder: number
  updatedAt: string
}

export type AdminServiceItemInput = Omit<AdminServiceItem, 'id' | 'updatedAt'>

export interface AdminNowItem {
  id: number
  publicId: string
  displayIndex: string
  title: string
  description: string
  icon: string
  accent: string
  status: 'active' | 'paused' | 'archived'
  startedOn: string | null
  sortOrder: number
  updatedAt: string
}

export type AdminNowItemInput = Omit<AdminNowItem, 'id' | 'updatedAt'>

async function parseError(response: Response) {
  try {
    const problem = await response.json() as ProblemDetail
    return problem.detail || problem.title || `请求失败（${response.status}）`
  }
  catch {
    return `请求失败（${response.status}）`
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (options.body)
    headers.set('Content-Type', 'application/json')
  if (token)
    headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${ADMIN_API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  if (!response.ok)
    throw new AdminApiError(response.status, await parseError(response))

  const result = await response.json() as ApiResult<T>
  if (!result.success)
    throw new AdminApiError(response.status, result.message || '操作失败')
  return result.data
}

export function loginAdmin(username: string, password: string) {
  return request<AdminSession>('/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
}

export function getLinkCategories(token: string) {
  return request<LinkCategoryOption[]>('/admin/link-categories', {}, token)
}

export function getAdminLinks(token: string) {
  return request<AdminLink[]>('/admin/links', {}, token)
}

export function createAdminLink(token: string, item: AdminLinkInput) {
  return request<AdminLink>('/admin/links', {
    method: 'POST',
    body: JSON.stringify(item),
  }, token)
}

export function updateAdminLink(token: string, id: number, item: AdminLinkInput) {
  return request<AdminLink>(`/admin/links/${id}`, {
    method: 'PUT',
    body: JSON.stringify(item),
  }, token)
}

export function deleteAdminLink(token: string, id: number) {
  return request<null>(`/admin/links/${id}`, { method: 'DELETE' }, token)
}

export function getAdminServices(token: string) {
  return request<AdminServiceItem[]>('/admin/services', {}, token)
}

export function createAdminService(token: string, item: AdminServiceItemInput) {
  return request<AdminServiceItem>('/admin/services', {
    method: 'POST',
    body: JSON.stringify(item),
  }, token)
}

export function updateAdminService(
  token: string,
  id: number,
  item: AdminServiceItemInput,
) {
  return request<AdminServiceItem>(`/admin/services/${id}`, {
    method: 'PUT',
    body: JSON.stringify(item),
  }, token)
}

export function deleteAdminService(token: string, id: number) {
  return request<null>(`/admin/services/${id}`, { method: 'DELETE' }, token)
}

export function getAdminNowItems(token: string) {
  return request<AdminNowItem[]>('/admin/now', {}, token)
}

export function createAdminNowItem(token: string, item: AdminNowItemInput) {
  return request<AdminNowItem>('/admin/now', {
    method: 'POST',
    body: JSON.stringify(item),
  }, token)
}

export function updateAdminNowItem(
  token: string,
  id: number,
  item: AdminNowItemInput,
) {
  return request<AdminNowItem>(`/admin/now/${id}`, {
    method: 'PUT',
    body: JSON.stringify(item),
  }, token)
}

export function deleteAdminNowItem(token: string, id: number) {
  return request<null>(`/admin/now/${id}`, { method: 'DELETE' }, token)
}
