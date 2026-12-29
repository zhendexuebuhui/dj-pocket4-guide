import Taro from '@tarojs/taro'

type Reader = 'detail' | 'chapter'
export const readerPath = (page: Reader, id: string) => '/pages/' + page + '/index?id=' + encodeURIComponent(id)

export function openReader(page: Reader, id: string, extra = '', replace = false) {
  const url = readerPath(page, id) + extra
  // Cross-links can alternate indefinitely. Leave room to return to the originating tab.
  if (replace || Taro.getCurrentPages().length >= 9) return Taro.redirectTo({ url })
  return Taro.navigateTo({ url })
}
