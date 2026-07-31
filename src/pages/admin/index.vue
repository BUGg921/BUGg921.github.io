<script setup lang="ts">
import { Icon } from '@iconify/vue'
import {
  AdminApiError,
  createAdminLink,
  createAdminNowItem,
  createAdminService,
  deleteAdminLink,
  deleteAdminNowItem,
  deleteAdminService,
  getAdminLinks,
  getAdminNowItems,
  getAdminServices,
  getLinkCategories,
  loginAdmin,
  updateAdminLink,
  updateAdminNowItem,
  updateAdminService,
} from '~/api/admin'
import type {
  AdminLink,
  AdminLinkInput,
  AdminNowItem,
  AdminNowItemInput,
  AdminServiceItem,
  AdminServiceItemInput,
  AdminSession,
  LinkCategoryOption,
} from '~/api/admin'

useHead({
  title: '内容管理｜BUGg921',
  meta: [
    { name: 'robots', content: 'noindex, nofollow' },
    { name: 'description', content: 'BUGg921 本地内容管理台。' },
  ],
})

type AdminTab = 'links' | 'services' | 'now'
type DeleteKind = 'link' | 'service' | 'now'

const SESSION_KEY = 'bugg-site-admin-session'
const activeTab = ref<AdminTab>('links')
const session = ref<AdminSession | null>(null)
const username = ref('BUGg921')
const password = ref('')
const loading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const categories = ref<LinkCategoryOption[]>([])
const links = ref<AdminLink[]>([])
const services = ref<AdminServiceItem[]>([])
const nowItems = ref<AdminNowItem[]>([])
const deleteConfirmation = ref<{
  kind: DeleteKind
  id: number
  label: string
} | null>(null)

const editingLinkId = ref<number | null>(null)
const linkTagsText = ref('')
const linkDraft = reactive<AdminLinkInput>(emptyLink())

const editingServiceId = ref<number | null>(null)
const serviceDraft = reactive<AdminServiceItemInput>(emptyService())

const editingNowId = ref<number | null>(null)
const nowDraft = reactive<AdminNowItemInput>(emptyNow())

const dashboardCounts = computed(() => [
  { id: 'links' as const, label: '链接', value: links.value.length, icon: 'carbon:link' },
  { id: 'services' as const, label: '服务', value: services.value.length, icon: 'carbon:shopping-bag' },
  { id: 'now' as const, label: 'Now', value: nowItems.value.length, icon: 'carbon:time' },
])

function emptyLink(): AdminLinkInput {
  return {
    publicId: '',
    categoryCode: 'mine',
    name: '',
    description: '',
    url: '',
    displayUrl: '',
    icon: 'carbon:link',
    tags: [],
    accent: '#a7f3d0',
    external: true,
    sortOrder: 10,
    enabled: true,
  }
}

function emptyService(): AdminServiceItemInput {
  return {
    publicId: '',
    name: '',
    label: 'SERVICE / CHANNEL',
    description: '',
    href: '',
    icon: 'carbon:shopping-bag',
    action: '查看详情',
    note: '可用',
    external: true,
    status: 'available',
    sortOrder: 10,
  }
}

function emptyNow(): AdminNowItemInput {
  return {
    publicId: '',
    displayIndex: String(nowItems.value.length + 1).padStart(2, '0'),
    title: '',
    description: '',
    icon: 'carbon:tools',
    accent: '#93c5fd',
    status: 'active',
    startedOn: new Date().toISOString().slice(0, 10),
    sortOrder: (nowItems.value.length + 1) * 10,
  }
}

function clearFeedback() {
  errorMessage.value = ''
  successMessage.value = ''
}

function showSuccess(message: string) {
  errorMessage.value = ''
  successMessage.value = message
}

function handleError(error: unknown) {
  successMessage.value = ''
  if (error instanceof AdminApiError) {
    errorMessage.value = error.message
    if (error.status === 401 && session.value)
      logout()
    return
  }
  errorMessage.value = '无法连接管理 API，请确认 SSH 隧道和后端服务正在运行。'
}

function saveSession(value: AdminSession) {
  session.value = value
  window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(value))
}

function logout() {
  session.value = null
  password.value = ''
  window.sessionStorage.removeItem(SESSION_KEY)
}

async function login() {
  clearFeedback()
  loading.value = true
  try {
    const value = await loginAdmin(username.value, password.value)
    saveSession(value)
    password.value = ''
    await loadDashboard()
    showSuccess('管理台已连接服务器数据库')
  }
  catch (error) {
    handleError(error)
  }
  finally {
    loading.value = false
  }
}

async function loadDashboard() {
  if (!session.value)
    return
  const token = session.value.token
  const [categoryData, linkData, serviceData, nowData] = await Promise.all([
    getLinkCategories(token),
    getAdminLinks(token),
    getAdminServices(token),
    getAdminNowItems(token),
  ])
  categories.value = categoryData
  links.value = linkData
  services.value = serviceData
  nowItems.value = nowData
}

function resetLink() {
  editingLinkId.value = null
  Object.assign(linkDraft, emptyLink())
  if (categories.value.length)
    linkDraft.categoryCode = categories.value[0].code
  linkTagsText.value = ''
}

function editLink(item: AdminLink) {
  clearFeedback()
  editingLinkId.value = item.id
  Object.assign(linkDraft, {
    publicId: item.publicId,
    categoryCode: item.categoryCode,
    name: item.name,
    description: item.description,
    url: item.url,
    displayUrl: item.displayUrl,
    icon: item.icon,
    tags: [...item.tags],
    accent: item.accent,
    external: item.external,
    sortOrder: item.sortOrder,
    enabled: item.enabled,
  })
  linkTagsText.value = item.tags.join(', ')
}

async function saveLink() {
  if (!session.value)
    return
  clearFeedback()
  loading.value = true
  linkDraft.tags = linkTagsText.value
    .split(/[,，]/)
    .map(tag => tag.trim())
    .filter(Boolean)

  try {
    if (editingLinkId.value)
      await updateAdminLink(session.value.token, editingLinkId.value, { ...linkDraft })
    else
      await createAdminLink(session.value.token, { ...linkDraft })
    links.value = await getAdminLinks(session.value.token)
    showSuccess(editingLinkId.value ? '链接已更新' : '链接已创建')
    resetLink()
  }
  catch (error) {
    handleError(error)
  }
  finally {
    loading.value = false
  }
}

async function removeLink(item: AdminLink) {
  if (!session.value)
    return
  clearFeedback()
  try {
    await deleteAdminLink(session.value.token, item.id)
    links.value = await getAdminLinks(session.value.token)
    if (editingLinkId.value === item.id)
      resetLink()
    showSuccess('链接已删除')
  }
  catch (error) {
    handleError(error)
  }
}

function resetService() {
  editingServiceId.value = null
  Object.assign(serviceDraft, emptyService())
}

function editService(item: AdminServiceItem) {
  clearFeedback()
  editingServiceId.value = item.id
  Object.assign(serviceDraft, {
    publicId: item.publicId,
    name: item.name,
    label: item.label,
    description: item.description,
    href: item.href,
    icon: item.icon,
    action: item.action,
    note: item.note,
    external: item.external,
    status: item.status,
    sortOrder: item.sortOrder,
  })
}

async function saveService() {
  if (!session.value)
    return
  clearFeedback()
  loading.value = true
  try {
    if (editingServiceId.value) {
      await updateAdminService(
        session.value.token,
        editingServiceId.value,
        { ...serviceDraft },
      )
    }
    else {
      await createAdminService(session.value.token, { ...serviceDraft })
    }
    services.value = await getAdminServices(session.value.token)
    showSuccess(editingServiceId.value ? '服务已更新' : '服务已创建')
    resetService()
  }
  catch (error) {
    handleError(error)
  }
  finally {
    loading.value = false
  }
}

async function removeService(item: AdminServiceItem) {
  if (!session.value)
    return
  clearFeedback()
  try {
    await deleteAdminService(session.value.token, item.id)
    services.value = await getAdminServices(session.value.token)
    if (editingServiceId.value === item.id)
      resetService()
    showSuccess('服务已删除')
  }
  catch (error) {
    handleError(error)
  }
}

function resetNow() {
  editingNowId.value = null
  Object.assign(nowDraft, emptyNow())
}

function editNow(item: AdminNowItem) {
  clearFeedback()
  editingNowId.value = item.id
  Object.assign(nowDraft, {
    publicId: item.publicId,
    displayIndex: item.displayIndex,
    title: item.title,
    description: item.description,
    icon: item.icon,
    accent: item.accent,
    status: item.status,
    startedOn: item.startedOn,
    sortOrder: item.sortOrder,
  })
}

async function saveNow() {
  if (!session.value)
    return
  clearFeedback()
  loading.value = true
  try {
    if (editingNowId.value) {
      await updateAdminNowItem(
        session.value.token,
        editingNowId.value,
        { ...nowDraft },
      )
    }
    else {
      await createAdminNowItem(session.value.token, { ...nowDraft })
    }
    nowItems.value = await getAdminNowItems(session.value.token)
    showSuccess(editingNowId.value ? 'Now 内容已更新' : 'Now 内容已创建')
    resetNow()
  }
  catch (error) {
    handleError(error)
  }
  finally {
    loading.value = false
  }
}

async function removeNow(item: AdminNowItem) {
  if (!session.value)
    return
  clearFeedback()
  try {
    await deleteAdminNowItem(session.value.token, item.id)
    nowItems.value = await getAdminNowItems(session.value.token)
    if (editingNowId.value === item.id)
      resetNow()
    showSuccess('Now 内容已删除')
  }
  catch (error) {
    handleError(error)
  }
}

function requestDelete(kind: DeleteKind, id: number, label: string) {
  deleteConfirmation.value = { kind, id, label }
}

async function confirmDelete() {
  const target = deleteConfirmation.value
  deleteConfirmation.value = null
  if (!target)
    return

  if (target.kind === 'link') {
    const item = links.value.find(item => item.id === target.id)
    if (item)
      await removeLink(item)
    return
  }
  if (target.kind === 'service') {
    const item = services.value.find(item => item.id === target.id)
    if (item)
      await removeService(item)
    return
  }
  const item = nowItems.value.find(item => item.id === target.id)
  if (item)
    await removeNow(item)
}

onMounted(async () => {
  const stored = window.sessionStorage.getItem(SESSION_KEY)
  if (!stored)
    return

  try {
    const value = JSON.parse(stored) as AdminSession
    if (new Date(value.expiresAt).getTime() <= Date.now()) {
      logout()
      return
    }
    session.value = value
    username.value = value.username
    loading.value = true
    await loadDashboard()
  }
  catch (error) {
    logout()
    handleError(error)
  }
  finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="admin-page">
    <header class="admin-hero">
      <div>
        <p>LOCAL CONTROL / PRIVATE API</p>
        <h1>内容管理台</h1>
      </div>
      <div class="connection-note">
        <Icon icon="carbon:locked" />
        <span>仅通过本机 SSH 隧道连接</span>
      </div>
    </header>

    <div v-if="errorMessage || successMessage" class="feedback" :class="{ error: errorMessage }" aria-live="polite">
      <Icon :icon="errorMessage ? 'carbon:warning-alt' : 'carbon:checkmark-outline'" />
      <span>{{ errorMessage || successMessage }}</span>
    </div>

    <form v-if="!session" class="login-card" @submit.prevent="login">
      <div class="login-copy">
        <span>ADMIN ACCESS</span>
        <h2>连接服务器内容库</h2>
        <p>先运行 <code>pnpm admin</code> 建立 SSH 隧道，再使用管理员账号登录。</p>
      </div>

      <label>
        <span>管理员账号</span>
        <input v-model.trim="username" name="username" autocomplete="username" required>
      </label>
      <label>
        <span>管理员密码</span>
        <input
          v-model="password"
          name="password"
          type="password"
          autocomplete="current-password"
          required
        >
      </label>
      <button class="primary-button" type="submit" :disabled="loading">
        <Icon :icon="loading ? 'carbon:circle-dash' : 'carbon:login'" />
        {{ loading ? '正在连接' : '登录管理台' }}
      </button>
    </form>

    <template v-else>
      <section class="dashboard-bar">
        <div class="account">
          <span class="status-dot" />
          <div>
            <strong>{{ session.username }}</strong>
            <span>SERVER DATABASE CONNECTED</span>
          </div>
        </div>
        <button type="button" @click="logout">
          <Icon icon="carbon:logout" />
          退出
        </button>
      </section>

      <nav class="admin-tabs" aria-label="内容类型">
        <button
          v-for="item in dashboardCounts"
          :key="item.id"
          type="button"
          :class="{ active: activeTab === item.id }"
          @click="activeTab = item.id"
        >
          <Icon :icon="item.icon" />
          <span>{{ item.label }}</span>
          <strong>{{ item.value.toString().padStart(2, '0') }}</strong>
        </button>
      </nav>

      <div v-if="loading" class="loading-line">
        <span />
      </div>

      <section v-if="activeTab === 'links'" class="manager-layout">
        <form class="editor-card" @submit.prevent="saveLink">
          <header>
            <div>
              <span>LINK EDITOR</span>
              <h2>{{ editingLinkId ? '编辑链接' : '新建链接' }}</h2>
            </div>
            <button v-if="editingLinkId" type="button" class="ghost-button" @click="resetLink">
              取消编辑
            </button>
          </header>

          <div class="form-grid">
            <label>
              <span>内容 ID</span>
              <input v-model.trim="linkDraft.publicId" placeholder="my-link" required>
            </label>
            <label>
              <span>分类</span>
              <select v-model="linkDraft.categoryCode" required>
                <option v-for="item in categories" :key="item.code" :value="item.code">
                  {{ item.name }}
                </option>
              </select>
            </label>
            <label>
              <span>名称</span>
              <input v-model.trim="linkDraft.name" required>
            </label>
            <label>
              <span>排序</span>
              <input v-model.number="linkDraft.sortOrder" type="number" required>
            </label>
            <label class="full">
              <span>描述</span>
              <textarea v-model.trim="linkDraft.description" rows="3" required />
            </label>
            <label class="full">
              <span>目标地址（https:// 或 / 开头）</span>
              <input v-model.trim="linkDraft.url" placeholder="https://example.com" required>
            </label>
            <label>
              <span>显示地址</span>
              <input v-model.trim="linkDraft.displayUrl" placeholder="example.com" required>
            </label>
            <label>
              <span>Iconify 图标</span>
              <input v-model.trim="linkDraft.icon" placeholder="carbon:link" required>
            </label>
            <label>
              <span>标签（逗号分隔）</span>
              <input v-model="linkTagsText" placeholder="工具, 站内">
            </label>
            <label>
              <span>强调色</span>
              <input v-model.trim="linkDraft.accent" type="color" required>
            </label>
          </div>

          <div class="toggle-row">
            <label><input v-model="linkDraft.external" type="checkbox"> 外部链接</label>
            <label><input v-model="linkDraft.enabled" type="checkbox"> 公开显示</label>
          </div>

          <button class="primary-button" type="submit" :disabled="loading">
            <Icon icon="carbon:save" />
            {{ editingLinkId ? '保存修改' : '创建链接' }}
          </button>
        </form>

        <div class="item-list">
          <article v-for="item in links" :key="item.id" class="content-item">
            <div class="item-icon" :style="{ color: item.accent }">
              <Icon :icon="item.icon" />
            </div>
            <div class="item-copy">
              <span>{{ item.categoryName }} · {{ item.publicId }}</span>
              <h3>{{ item.name }}</h3>
              <p>{{ item.description }}</p>
              <small>{{ item.enabled ? '公开' : '已隐藏' }} · 排序 {{ item.sortOrder }}</small>
            </div>
            <div class="item-actions">
              <button type="button" @click="editLink(item)">
                <Icon icon="carbon:edit" /> 编辑
              </button>
              <button type="button" class="danger" @click="requestDelete('link', item.id, item.name)">
                <Icon icon="carbon:trash-can" /> 删除
              </button>
            </div>
          </article>
        </div>
      </section>

      <section v-if="activeTab === 'services'" class="manager-layout">
        <form class="editor-card" @submit.prevent="saveService">
          <header>
            <div>
              <span>SERVICE EDITOR</span>
              <h2>{{ editingServiceId ? '编辑服务' : '新建服务' }}</h2>
            </div>
            <button v-if="editingServiceId" type="button" class="ghost-button" @click="resetService">
              取消编辑
            </button>
          </header>

          <div class="form-grid">
            <label>
              <span>内容 ID</span>
              <input v-model.trim="serviceDraft.publicId" placeholder="xianyu" required>
            </label>
            <label>
              <span>名称</span>
              <input v-model.trim="serviceDraft.name" required>
            </label>
            <label>
              <span>英文标签</span>
              <input v-model.trim="serviceDraft.label" required>
            </label>
            <label>
              <span>状态</span>
              <select v-model="serviceDraft.status">
                <option value="available">可用</option>
                <option value="paused">暂停</option>
                <option value="draft">草稿</option>
              </select>
            </label>
            <label class="full">
              <span>描述</span>
              <textarea v-model.trim="serviceDraft.description" rows="3" required />
            </label>
            <label class="full">
              <span>服务地址</span>
              <input v-model.trim="serviceDraft.href" required>
            </label>
            <label>
              <span>Iconify 图标</span>
              <input v-model.trim="serviceDraft.icon" required>
            </label>
            <label>
              <span>按钮文案</span>
              <input v-model.trim="serviceDraft.action" required>
            </label>
            <label>
              <span>状态短句</span>
              <input v-model.trim="serviceDraft.note" required>
            </label>
            <label>
              <span>排序</span>
              <input v-model.number="serviceDraft.sortOrder" type="number" required>
            </label>
          </div>

          <div class="toggle-row">
            <label><input v-model="serviceDraft.external" type="checkbox"> 外部链接</label>
          </div>

          <button class="primary-button" type="submit" :disabled="loading">
            <Icon icon="carbon:save" />
            {{ editingServiceId ? '保存修改' : '创建服务' }}
          </button>
        </form>

        <div class="item-list">
          <article v-for="item in services" :key="item.id" class="content-item">
            <div class="item-icon">
              <Icon :icon="item.icon" />
            </div>
            <div class="item-copy">
              <span>{{ item.label }} · {{ item.publicId }}</span>
              <h3>{{ item.name }}</h3>
              <p>{{ item.description }}</p>
              <small>{{ item.status }} · 排序 {{ item.sortOrder }}</small>
            </div>
            <div class="item-actions">
              <button type="button" @click="editService(item)">
                <Icon icon="carbon:edit" /> 编辑
              </button>
              <button type="button" class="danger" @click="requestDelete('service', item.id, item.name)">
                <Icon icon="carbon:trash-can" /> 删除
              </button>
            </div>
          </article>
        </div>
      </section>

      <section v-if="activeTab === 'now'" class="manager-layout">
        <form class="editor-card" @submit.prevent="saveNow">
          <header>
            <div>
              <span>NOW EDITOR</span>
              <h2>{{ editingNowId ? '编辑 Now' : '新建 Now' }}</h2>
            </div>
            <button v-if="editingNowId" type="button" class="ghost-button" @click="resetNow">
              取消编辑
            </button>
          </header>

          <div class="form-grid">
            <label>
              <span>内容 ID</span>
              <input v-model.trim="nowDraft.publicId" placeholder="current-focus" required>
            </label>
            <label>
              <span>显示序号</span>
              <input v-model.trim="nowDraft.displayIndex" placeholder="01" required>
            </label>
            <label class="full">
              <span>标题</span>
              <input v-model.trim="nowDraft.title" required>
            </label>
            <label class="full">
              <span>描述</span>
              <textarea v-model.trim="nowDraft.description" rows="4" required />
            </label>
            <label>
              <span>Iconify 图标</span>
              <input v-model.trim="nowDraft.icon" required>
            </label>
            <label>
              <span>强调色</span>
              <input v-model.trim="nowDraft.accent" type="color" required>
            </label>
            <label>
              <span>状态</span>
              <select v-model="nowDraft.status">
                <option value="active">进行中</option>
                <option value="paused">暂停</option>
                <option value="archived">归档</option>
              </select>
            </label>
            <label>
              <span>开始日期</span>
              <input v-model="nowDraft.startedOn" type="date">
            </label>
            <label>
              <span>排序</span>
              <input v-model.number="nowDraft.sortOrder" type="number" required>
            </label>
          </div>

          <button class="primary-button" type="submit" :disabled="loading">
            <Icon icon="carbon:save" />
            {{ editingNowId ? '保存修改' : '创建 Now' }}
          </button>
        </form>

        <div class="item-list">
          <article v-for="item in nowItems" :key="item.id" class="content-item">
            <div class="item-icon" :style="{ color: item.accent }">
              <Icon :icon="item.icon" />
            </div>
            <div class="item-copy">
              <span>{{ item.displayIndex }} · {{ item.publicId }}</span>
              <h3>{{ item.title }}</h3>
              <p>{{ item.description }}</p>
              <small>{{ item.status }} · {{ item.startedOn || '未设置日期' }}</small>
            </div>
            <div class="item-actions">
              <button type="button" @click="editNow(item)">
                <Icon icon="carbon:edit" /> 编辑
              </button>
              <button type="button" class="danger" @click="requestDelete('now', item.id, item.title)">
                <Icon icon="carbon:trash-can" /> 删除
              </button>
            </div>
          </article>
        </div>
      </section>
    </template>

    <div v-if="deleteConfirmation" class="dialog-backdrop" role="presentation">
      <section class="delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-dialog-title">
        <Icon icon="carbon:warning-alt" />
        <div>
          <span>DANGER ZONE</span>
          <h2 id="delete-dialog-title">
            确定删除“{{ deleteConfirmation.label }}”吗？
          </h2>
          <p>删除后会立即影响服务器数据库，且不能在管理台内撤销。</p>
        </div>
        <div class="dialog-actions">
          <button type="button" class="ghost-button" @click="deleteConfirmation = null">
            取消
          </button>
          <button type="button" class="delete-button" @click="confirmDelete">
            确认删除
          </button>
        </div>
      </section>
    </div>
  </section>
</template>

<style scoped>
.admin-page {
  position: relative;
  z-index: 1;
  width: min(100%, 1120px);
  margin: 0 auto;
}

.admin-hero,
.login-card,
.dashboard-bar,
.admin-tabs,
.editor-card,
.content-item,
.feedback {
  border: 1px solid var(--card-border);
  background: var(--card--bg);
  box-shadow: var(--ui-main-box-shadow);
}

.admin-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  border-radius: 18px;
  background: linear-gradient(rgb(255 255 255 / 2.5%) 1px, transparent 1px),
    linear-gradient(90deg, rgb(255 255 255 / 2.5%) 1px, transparent 1px),
    var(--card--bg);
  background-size: 24px 24px;
  padding: clamp(26px, 5vw, 52px);
}

.admin-hero p,
.login-copy > span,
.editor-card header span,
.item-copy > span,
.item-copy small,
.account span,
label > span {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.08em;
}

.admin-hero p {
  margin: 0 0 10px;
  color: #8b949e;
}

.admin-hero h1 {
  margin: 0;
  font-size: clamp(42px, 8vw, 78px);
  font-weight: 950;
  letter-spacing: -0.07em;
  line-height: 0.94;
}

.connection-note {
  display: flex;
  align-items: center;
  gap: 8px;
  border: 1px solid #3fb950;
  border-radius: 999px;
  color: #3fb950;
  padding: 8px 12px;
  font-size: 11px;
}

.feedback {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
  border-color: rgb(63 185 80 / 60%);
  border-radius: 12px;
  color: #3fb950;
  padding: 12px 14px;
}

.feedback.error {
  border-color: rgb(248 81 73 / 60%);
  color: #f85149;
}

.login-card {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 18px;
  margin-top: 12px;
  border-radius: 18px;
  padding: clamp(24px, 5vw, 52px);
}

.login-copy {
  grid-row: span 3;
  padding-right: clamp(12px, 5vw, 64px);
}

.login-copy > span,
.editor-card header span,
.item-copy > span,
.item-copy small,
.account span,
label > span {
  color: #8b949e;
}

.login-copy h2,
.editor-card h2 {
  margin: 8px 0 12px;
  font-size: clamp(28px, 5vw, 42px);
  font-weight: 950;
  letter-spacing: -0.05em;
}

.login-copy p {
  margin: 0;
  opacity: 0.58;
  line-height: 1.8;
}

.login-copy code {
  border: 1px solid var(--card-border);
  border-radius: 5px;
  padding: 2px 5px;
}

label {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 7px;
}

input,
select,
textarea {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  border: 1px solid #30363d;
  border-radius: 9px;
  outline: 0;
  background: #0d1117;
  color: #e6edf3;
  padding: 11px 12px;
  font: inherit;
}

input:focus,
select:focus,
textarea:focus {
  border-color: #58a6ff;
  box-shadow: 0 0 0 3px rgb(56 139 253 / 14%);
}

input[type='color'] {
  min-height: 43px;
  padding: 5px;
}

textarea {
  resize: vertical;
}

button {
  font: inherit;
}

.primary-button,
.ghost-button,
.dashboard-bar button,
.item-actions button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid #30363d;
  border-radius: 9px;
  cursor: pointer;
}

.primary-button {
  min-height: 44px;
  align-self: end;
  background: #f0f6fc;
  color: #0d1117;
  padding: 10px 16px;
  font-weight: 900;
}

.primary-button:disabled {
  cursor: wait;
  opacity: 0.55;
}

.dashboard-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 12px;
  border-radius: 14px;
  padding: 14px 16px;
}

.account {
  display: flex;
  align-items: center;
  gap: 10px;
}

.account > div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #3fb950;
  box-shadow: 0 0 10px rgb(63 185 80 / 65%);
}

.dashboard-bar button,
.ghost-button,
.item-actions button {
  background: transparent;
  color: var(--text-color);
  padding: 8px 10px;
}

.admin-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  margin-top: 12px;
  border-radius: 14px;
  padding: 6px;
}

.admin-tabs button {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 9px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  color: var(--text-color);
  padding: 12px;
  cursor: pointer;
  text-align: left;
}

.admin-tabs button.active {
  border-color: #30363d;
  background: #161b22;
}

.admin-tabs strong {
  color: #8b949e;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 10px;
}

.loading-line {
  height: 2px;
  overflow: hidden;
  margin: 8px 0 -10px;
  border-radius: 99px;
  background: #21262d;
}

.loading-line span {
  display: block;
  width: 35%;
  height: 100%;
  animation: loading 1.1s infinite ease-in-out;
  background: #58a6ff;
}

.manager-layout {
  display: grid;
  grid-template-columns: minmax(320px, 0.88fr) minmax(0, 1.12fr);
  align-items: start;
  gap: 12px;
  margin-top: 12px;
}

.editor-card {
  position: sticky;
  top: 92px;
  border-radius: 18px;
  padding: clamp(20px, 3vw, 28px);
}

.editor-card header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid var(--card-border);
  padding-bottom: 18px;
}

.editor-card h2 {
  margin-bottom: 0;
  font-size: 30px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 12px;
  margin-top: 20px;
}

.form-grid .full {
  grid-column: 1 / -1;
}

.toggle-row {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin: 18px 0;
}

.toggle-row label {
  flex-direction: row;
  align-items: center;
  gap: 7px;
  font-size: 12px;
}

.toggle-row input {
  width: auto;
}

.editor-card > .primary-button {
  width: 100%;
}

.item-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.content-item {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr) auto;
  align-items: start;
  gap: 14px;
  border-radius: 14px;
  padding: 18px;
}

.item-icon {
  display: grid;
  width: 46px;
  height: 46px;
  place-items: center;
  border: 1px solid #30363d;
  border-radius: 10px;
  background: #0d1117;
  font-size: 22px;
}

.item-copy h3 {
  margin: 3px 0 6px;
  font-size: 20px;
  letter-spacing: -0.03em;
}

.item-copy p {
  margin: 0 0 7px;
  font-size: 12px;
  line-height: 1.6;
  opacity: 0.58;
}

.item-actions {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.item-actions .danger {
  color: #f85149;
}

.dialog-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: grid;
  place-items: center;
  background: rgb(1 4 9 / 78%);
  padding: 20px;
  backdrop-filter: blur(8px);
}

.delete-dialog {
  display: grid;
  width: min(100%, 480px);
  grid-template-columns: auto 1fr;
  gap: 16px;
  border: 1px solid #f85149;
  border-radius: 16px;
  background: #0d1117;
  color: #f0f6fc;
  padding: 24px;
  box-shadow: 8px 8px 0 #010409;
}

.delete-dialog > svg {
  width: 28px;
  height: 28px;
  color: #f85149;
}

.delete-dialog span {
  color: #f85149;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.08em;
}

.delete-dialog h2 {
  margin: 5px 0 8px;
  font-size: 23px;
  letter-spacing: -0.03em;
}

.delete-dialog p {
  margin: 0;
  color: #8b949e;
  font-size: 12px;
  line-height: 1.6;
}

.dialog-actions {
  display: flex;
  grid-column: 1 / -1;
  justify-content: flex-end;
  gap: 8px;
}

.delete-button {
  border: 1px solid #f85149;
  border-radius: 9px;
  background: #f85149;
  color: white;
  padding: 8px 12px;
  cursor: pointer;
}

@keyframes loading {
  from {
    transform: translateX(-120%);
  }
  to {
    transform: translateX(390%);
  }
}

@media (max-width: 820px) {
  .login-card,
  .manager-layout {
    grid-template-columns: 1fr;
  }

  .login-copy {
    grid-row: auto;
    padding-right: 0;
  }

  .editor-card {
    position: static;
  }
}

@media (max-width: 620px) {
  .admin-hero {
    align-items: flex-start;
    flex-direction: column;
  }

  .admin-tabs button {
    grid-template-columns: 1fr;
    justify-items: center;
    text-align: center;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .form-grid .full {
    grid-column: auto;
  }

  .content-item {
    grid-template-columns: 42px minmax(0, 1fr);
  }

  .item-actions {
    grid-column: 1 / -1;
    flex-direction: row;
  }
}
</style>
