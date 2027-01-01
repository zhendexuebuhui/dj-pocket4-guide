export default defineAppConfig({
  pages: ['pages/cards/index', 'pages/learn/index', 'pages/tools/index', 'pages/detail/index', 'pages/chapter/index'],
  window: {
    navigationBarTitleText: 'Pocket 随身拍摄指南',
    navigationBarBackgroundColor: '#0A0B0E',
    navigationBarTextStyle: 'white',
    backgroundColor: '#0A0B0E',
  },
  tabBar: {
    custom: true,
    backgroundColor: '#12151C',
    color: '#98A2B3',
    selectedColor: '#FF6A2B',
    borderStyle: 'black',
    list: [
      { pagePath: 'pages/cards/index', text: '快速示例', iconPath: 'icons/cards.png', selectedIconPath: 'icons/cards-on.png' },
      { pagePath: 'pages/learn/index', text: '系统学习', iconPath: 'icons/learn.png', selectedIconPath: 'icons/learn-on.png' },
      { pagePath: 'pages/tools/index', text: '现场工具', iconPath: 'icons/tools.png', selectedIconPath: 'icons/tools-on.png' },
    ],
  },
})
