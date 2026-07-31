import { describe, expect, it } from 'vitest'
import {
  parseLinksContent,
  parseNowContent,
  parseServicesContent,
} from '../src/api/siteContent'

const updatedAt = '2026-07-26T10:00:00Z'

describe('site API response validation', () => {
  it('normalizes link categories and assigns each link category', () => {
    const content = parseLinksContent({
      data: [
        {
          id: 'mine',
          name: '我的空间',
          label: 'MY SPACE',
          description: '个人入口',
          links: [
            {
              id: 'toolbox',
              name: '开发者工具箱',
              description: '本地处理工具',
              url: '/tools',
              displayUrl: 'bugg921.github.io/tools',
              icon: 'carbon:tools',
              tags: ['工具', '站内'],
              accent: '#a7f3d0',
              external: false,
            },
          ],
        },
      ],
      updatedAt,
    })

    expect(content?.categories[0].id).toBe('mine')
    expect(content?.links[0]).toMatchObject({
      id: 'toolbox',
      category: 'mine',
      external: false,
    })
  })

  it('accepts known public service channels', () => {
    const content = parseServicesContent({
      data: [
        {
          id: 'xianyu',
          name: '闲鱼',
          label: 'SERVICE / MARKET',
          description: '先咨询再下单',
          href: 'https://m.tb.cn/example',
          icon: 'carbon:shopping-bag',
          action: '查看闲鱼商品',
          note: '先咨询再下单',
          external: true,
          available: true,
          status: 'available',
        },
      ],
      updatedAt,
    })

    expect(content).toHaveLength(1)
    expect(content?.[0]).toMatchObject({ id: 'xianyu', available: true })
  })

  it('accepts current Now items and drops API-only fields', () => {
    const content = parseNowContent({
      data: [
        {
          id: 'personal-site',
          index: '01',
          title: '完善这个数字空间',
          description: '继续建设网站',
          icon: 'carbon:application-web',
          accent: '#a7f3d0',
          status: 'active',
          startedOn: '2026-07-01',
        },
      ],
      updatedAt,
    })

    expect(content).toEqual([
      {
        id: 'personal-site',
        index: '01',
        title: '完善这个数字空间',
        description: '继续建设网站',
        icon: 'carbon:application-web',
        accent: '#a7f3d0',
      },
    ])
  })

  it('rejects malformed responses so pages can keep local fallback content', () => {
    expect(parseLinksContent({ data: [], updatedAt: 123 })).toBeNull()
    expect(parseServicesContent({ data: [{ id: 'unknown' }], updatedAt })).toBeNull()
    expect(parseNowContent({ data: [{ id: 'missing-fields' }], updatedAt })).toBeNull()
  })
})
