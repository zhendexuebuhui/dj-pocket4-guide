import type { CategoryGroup, PortraitId, ShotCategoryId } from '../types/guide'

export const CATEGORY_GROUPS: readonly CategoryGroup[] = [
  { id: 'new-year', label: '跨年 · 新年', shortLabel: '跨年', badge: 'HOT' },
  {
    id: 'portrait', label: '主角人物', shortLabel: '人物',
    children: [
      { id: 'portrait-1', label: '单人 · 1人' },
      { id: 'portrait-2', label: '双人 · 2人' },
      { id: 'portrait-group', label: '多人 · 3人+' },
    ],
  },
  { id: 'city', label: '城市街景', shortLabel: '城市' },
  { id: 'nature', label: '自然景观', shortLabel: '自然' },
  { id: 'documentary', label: '人文纪实', shortLabel: '纪实' },
  { id: 'indoor', label: '室内空间', shortLabel: '室内' },
  { id: 'dynamic', label: '动态物体', shortLabel: '动态' },
  { id: 'static', label: '静态物体', shortLabel: '静物' },
  { id: 'creative', label: '创意与延时', shortLabel: '创意' },
]

export function isPortraitCategory(id: ShotCategoryId): id is PortraitId {
  return id.startsWith('portrait-')
}

export function getCategoryLabel(id: ShotCategoryId): string {
  for (const group of CATEGORY_GROUPS) {
    if (group.id === id) return group.label
    const child = group.children?.find((item) => item.id === id)
    if (child) return child.label
  }
  return id
}
