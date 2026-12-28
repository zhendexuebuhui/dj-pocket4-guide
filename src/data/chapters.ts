import type { ChapterSection, DeviceModel, FocalUnit, LearningChapter } from '../types/guide'
import { formatFocalText } from './deviceProfiles'

export const LEARNING_CHAPTERS: readonly LearningChapter[] = [
  {
    id: 'ch-01', chapterNo: '01', title: '认识你的 Osmo Pocket 4P 双摄版',
    subtitle: '第一次开机，拍出一组能接起来的镜头', badge: '机身入门', readingMinutes: 5,
    summary: '摸清屏下按键，拍一条街景，再补一条人物反应。收机前确认两段都录到了声音。',
    widget: 'anatomy', relatedCardIds: ['p1-dolly-in', 'dc-tele-candid'],
    sections: [
      {
        id: '01-optics', title: '先告诉观众在哪，再告诉他看谁',
        universalPrinciple: '广角能交代人与环境的关系，中焦能排除两侧干扰。先拍车站全貌，再拍旅客抬头找站牌，观众就能把目光和地点连起来。',
        pocket4pPractice: '用 1 英寸 LOFIC 主摄拍 20mm 全景。需要收掉路人时试主摄 40mm 无损裁切。等旅客停步，切到独立的 1/1.28 英寸 60mm 中焦，拍下眼睛转动。',
        aiEditTakeaway: '一条带站名的全景加一条有表情的特写，自动选片时就有了明确的开场与反应镜头。',
        keyPoints: ['1× 找地点', '2× 收画面', '3× 找表情'],
        comparison: {
          headings: ['20mm 广角主摄', '60mm 光学中焦'],
          rows: [
            { label: '光圈', left: '固定 f/2.0', right: '固定 f/1.8' },
            { label: '站位', left: '靠近前景，留环境', right: '后退，留出对焦距离' },
            { label: '先检查', left: '边缘有没有杂物', right: '焦点有没有落在眼睛' },
          ],
        },
      },
      {
        id: '01-control', title: '眼睛看人物，拇指管构图',
        universalPrinciple: '一次只改一个变量。先定画幅，再调方向，最后决定景别。这样能分清是机位偏了，还是取景太宽。',
        pocket4pPractice: '转动 2.0 英寸触摸屏，确认横竖画幅。轻推 5D 摇杆修正构图。普通录像时，左侧 Zoom 键从 1× 单击到 3×，再按回 1×，要 2× 可长按变焦到位松手。右侧 C 键先查映射，按支持项练习单击切摇杆模式、双击回中、三击锁云台。',
        menuPath: '屏幕下滑 → 自定义按键 → 核对单击 / 双击 / 三击',
        aiEditTakeaway: '先停录再换景别，等画面稳定后另录一条。能减少自动选片把变焦过程误当成动作高潮的机会。',
        keyPoints: ['先试按再盲操', '切镜后等合焦'],
      },
      {
        id: '01-kit', title: '把能拍多久、能否收声查清楚',
        universalPrinciple: '高帧率会消耗更多存储和电量。出门前试录一次，用相机显示的剩余分钟数安排拍摄，比只看容量可靠。',
        pocket4pPractice: '4P 内置 103GB，另支持最高 1TB microSD。约 200 分钟续航是低负载参考，4K 要留余量。合适的 PD 快充约 18 分钟可充至 80%。日间备双摄磁吸 ND，采访直连兼容 DJI Mic。收机等云台自动锁定再装包。',
        aiEditTakeaway: '试录时边说场次边拍手，回放确认声音和掌心合拢同步。分开导入麦克风备录时，这个峰值很容易定位。',
        keyPoints: ['看剩余分钟', '试录再回放', '等云台归位'],
      },
    ],
  },
  {
    id: 'ch-02', chapterNo: '02', title: '曝光铁三角与 Pocket 4P 实操',
    subtitle: '从一只挥动的手看懂快门、ISO 与光圈', badge: '手动曝光', readingMinutes: 7,
    summary: '在同一束光下试三档快门，观察拖影和噪点。学会用距离控制虚化，用 ND 控制进光。',
    widget: 'exposure-triangle', relatedCardIds: ['p1-dolly-zoom', 'st-tabletop-orbit'],
    sections: [
      {
        id: '02-shutter', title: '让动作带一点拖影',
        universalPrinciple: '帧率决定一秒采样几次，快门决定每次收光多久。180° 快门让曝光占一帧时间的一半，挥手时指尖略有拖影，连续播放就显得自然。',
        pocket4pPractice: '锁 25fps，先以 1/50s 拍朋友挥手，再换 1/250s。第二条曝光时间只剩五分之一，补足光再比较。想看清飞起的沙粒可以主动用快门换清晰度。',
        menuPath: '选帧率 → 左滑 → Pro → 曝光 M → 快门',
        aiEditTakeaway: '同一组跟拍保持相近的快门角度，剪在一起动作质感更连贯。需要定格抽帧时另拍一条高速快门。',
        keyPoints: ['24p 约 1/50s', '30p 用 1/60s', '60p 用 1/120s'],
        comparison: {
          headings: ['1/50s · 25p', '1/250s · 25p'],
          rows: [
            { label: '手指边缘', left: '有短促拖影', right: '轮廓更清楚' },
            { label: '同光圈进光', left: '基准', right: '只剩 1/5' },
          ],
        },
      },
      {
        id: '02-iso', title: '先把光送到脸上，再提 ISO',
        universalPrinciple: '信噪比可以理解为有效细节相对随机杂点的强弱。提高 ISO 会改变记录亮度，却无法增加到达传感器的光子。昏暗处脸上收到的光太少，提亮后噪点就更显眼。',
        pocket4pPractice: '室内先摘 ND，让人转向窗户。若原本用 60p、1/120s，改拍原速 30p、1/60s 可多收一档光。然后从当前模式最低可用 ISO 往上调，放大看发丝和暗部。',
        menuPath: 'Pro → 曝光 M → ISO',
        aiEditTakeaway: '暗部保留真实纹理，人物分割更容易跟住发丝。先看原片再决定降噪强度，避免皮肤被抹平。',
        keyPoints: ['摘滤镜', '挪到亮处', '最后调增益'],
      },
      {
        id: '02-depth', title: '光圈固定，也能把背景化开',
        universalPrinciple: '同条件下光圈数值越小，单位面积收到的光越多，景深也越浅。主体靠近相机、背景远离主体，背景的点光源更容易散成光斑。',
        pocket4pPractice: '20mm f/2.0 拍咖啡杯，靠近杯沿点按对焦，把灯串放到几米外。换 60mm f/1.8 拍人，后退到肩部入画，再让人往前离开墙。两枚镜头都不能收光圈，f/1.8 比 f/2.0 约亮 1/3 档。',
        aiEditTakeaway: '清晰的杯沿和模糊的灯光能帮自动重构图识别主体。录一条焦点稳定的版本，留给竖屏裁切。',
        keyPoints: ['人离墙', '镜头近主体', '点眼睛对焦'],
      },
      {
        id: '02-nd', title: '烈日下给两枚镜头一起戴墨镜',
        universalPrinciple: 'ND 是中性减光镜。每减一档，透光量减半。ND16 透过 1/16 的光，等于减 4 档，ND64 则减 6 档。',
        pocket4pPractice: '锁定 25p、1/50s 和低 ISO 后，若要到 1/800s 才正常曝光，差了 16 倍。装上双摄磁吸 ND16，回到 1/50s，再分别看两枚镜头的白衣纹理。仍过亮就加大减光量，必要时优先保高光。',
        aiEditTakeaway: '同一动作前后拖影一致，自动踩点换镜时不容易突然出现一段生硬的跳动。',
        keyPoints: ['先定快门', '按倍数选 ND', '两端都复查'],
      },
    ],
  },
  {
    id: 'ch-03', chapterNo: '03', title: '帧率、双摄焦段与 D-Log 2 色彩科学',
    subtitle: '从交付帧率倒推拍法，把两枚镜头的肤色接上', badge: '帧率与色彩', readingMinutes: 8,
    summary: '算清慢放比例，分辨同机位裁切和后退取景。练一次从灰片到正常肤色的还原。',
    widget: 'dual-lens-compare', relatedCardIds: ['mo-240fps-whip', 'ct-neon-glide', 'dc-tele-candid'],
    sections: [
      {
        id: '03-fps', title: '先定成片速度，再拍升格',
        universalPrinciple: '原速叙事可用 24p，日常口播可用 30p。逐帧慢放时，播放速度等于时间线帧率除以拍摄帧率。60fps 放到 24p 时间线，速度就是 40%。',
        pocket4pPractice: '对白用常规录像，转身或甩衣角用 4K/60fps。阳光下拍水花再选 1× 广角的 4K/240fps，180° 对应 1/480s。60mm 的 4K 慢动作最高 200fps，慢动作模式不提供 2× 裁切。',
        menuPath: '拍摄模式 → 录像 / 慢动作 → 分辨率与帧率',
        aiEditTakeaway: '先看文件实际播放帧率。机内已生成慢放的片段不要再减速一次，另录一条原速现场声给慢镜铺底。',
        keyPoints: ['说话按原速', '爆发动作才升格'],
        comparison: {
          headings: ['24p 时间线', '30p 时间线'],
          rows: [
            { label: '60fps', left: '40% · 慢 2.5 倍', right: '50% · 慢 2 倍' },
            { label: '240fps', left: '10% · 慢 10 倍', right: '12.5% · 慢 8 倍' },
          ],
        },
      },
      {
        id: '03-log', title: '窗外有云，窗内也要看清人脸',
        universalPrinciple: '动态范围描述能同时记录的明暗跨度，10-bit 描述亮度与色彩的分级精度。Log 把较大的明暗跨度压进文件，直接看通常会偏灰。',
        pocket4pPractice: '1× 广角的 1 英寸 LOFIC 主摄配合 10-bit D-Log 2，动态范围最高约 17 档。窗边先保住云层纹理，再用白板给脸补光。D-Log 2 仅支持 1×，自动曝光从 ISO 400 起，注意复查 ND 强度。直出选 Normal，做 HDR 时先确认相机与交付链都支持 10-bit HLG。',
        menuPath: '普通录像 1× → 左滑 → Pro → 色彩 → D-Log 2',
        aiEditTakeaway: '先指定正确输入色彩空间，或套一次对应的 D-Log 2 转 Rec.709 LUT。检查软件是否已自动还原，再调白平衡、曝光与肤色，最后统一风格。',
        keyPoints: ['高光留纹', '脸上补光', '只还原一次'],
      },
      {
        id: '03-match', title: '切到 60mm 时，让脸保持同一种颜色',
        universalPrinciple: '构图一变，自动白平衡可能把暖墙或绿树当成新的参考。固定色温能减轻漂移，固定机位换焦段只改变取景范围，后退保持同景别才会改变透视。',
        pocket4pPractice: '双摄连拍先统一 Normal。在人物脸旁举灰卡，日光从 5600K 试起并锁定。先录 20mm，停录后按 Zoom 到 60mm，再看灰卡与脸。若中焦略亮，优先把 ISO 降约 1/3 档并复查。',
        menuPath: 'Pro → 白平衡 → 手动 K 值',
        aiEditTakeaway: '每种光下各留两秒灰卡，按机位分组校正后再让软件匹配镜头。最后对照两段的额头与脸颊，避免整批偏色。',
        keyPoints: ['同色彩模式', '锁 K 值', '切镜复测'],
      },
      {
        id: '03-flicker', title: '灯下先拍白墙，找出滚动条纹',
        universalPrinciple: '人工灯具可能周期性变化。快门覆盖完整的亮暗周期时，条纹通常更少。LED 调光与屏幕刷新可能有独立频率。',
        pocket4pPractice: '50Hz 环境试 25p、1/50s 或 50p、1/100s。60Hz 环境试 30p、1/60s 或 60p、1/120s。锁定曝光后慢摇过白墙，回放检查，仍闪就换光源。',
        aiEditTakeaway: '频闪会干扰亮度匹配。先录三秒样片，逐帧看亮暗，再决定是否在这盏灯下拍慢动作。',
        keyPoints: ['先匹配灯频', '再考虑 180°'],
      },
    ],
  },
  {
    id: 'ch-04', chapterNo: '04', title: '云台模式、忍者步与 ActiveTrack 8.0 运镜美学',
    subtitle: '让镜头跟着动作走，停在有信息的地方', badge: '稳定运镜', readingMinutes: 7,
    summary: '用栏杆练视差，用地砖练步幅，再让朋友从身边走过，练习中焦跟拍与丢失后的恢复。',
    relatedCardIds: ['p1-hero-orbit', 'ct-parallax-truck', 'nt-pedestal-reveal'],
    sections: [
      {
        id: '04-move', title: '从落幅倒推该怎么走',
        universalPrinciple: '推近强调发现，拉远交代处境。原地摇镜改变视线，横移则让近物掠过远景，产生视差。跟拍陪人物走，升降揭示遮挡后的信息，环绕展示主体与空间关系。',
        pocket4pPractice: '找一段栏杆，用 20mm 先定好终点能看到的景物。退回起点，让栏杆占左侧三分之一，横移两步露出人物。再绕人物走四分之一圈，保持人与镜头距离，比较背景移动速度。',
        aiEditTakeaway: '先指定这一条是“揭示人物”还是“介绍环境”。起点和落点都能独立成画，软件才有两个可用的剪切位置。',
        keyPoints: ['先找终点', '近物造视差', '一镜一个动作'],
      },
      {
        id: '04-modes', title: '让不需要动的轴安静下来',
        universalPrinciple: '云台补偿转动，模式决定哪些方向跟着手柄变化。跟随越快越容易抢拍，越慢越容易让起幅和刹停平顺。',
        pocket4pPractice: '带观众抬头看塔用 Follow，沿街平移用 Tilt Locked。滑行转弯可短用 FPV，穿过门洞时用全锁保持朝向。先把跟随速度调慢，转身结束后等云台停稳再停录。',
        menuPath: '下滑 → 云台模式 / 跟随速度 → 慢',
        aiEditTakeaway: '同组素材保持地平线一致。把有意倾斜的 FPV 单独标记，避免自动稳定把设计好的转弯拉平。',
        keyPoints: ['慢起慢收', '全锁留意机械限位'],
        comparison: {
          headings: ['跟随方向', '适合动作'],
          rows: [
            { label: 'Follow', left: '水平、俯仰', right: '从鞋摇到脸' },
            { label: '俯仰锁定', left: '只跟水平', right: '平路并肩走' },
            { label: 'FPV', left: '含横滚倾斜', right: '短促压弯' },
            { label: '全锁', left: '朝向保持', right: '直线穿门' },
          ],
        },
      },
      {
        id: '04-step', title: '用膝盖吸收每一步的高低差',
        universalPrinciple: '走路时身体上下移动，近景会相对远景跳动。三轴云台不能消除这种 Z 轴起伏，后期裁边也很难同时对齐前后两层。',
        pocket4pPractice: '试一次忍者步。双膝微屈，步幅减半，脚跟轻落后滚向前掌，双肘贴身。沿地砖直走五米，保持手柄离地高度。回看门框顶边，若每一步都点头，就再缩小步幅。',
        aiEditTakeaway: '先录平稳的中段，再补静止起落幅。后期只需轻微增稳，能给自动横转竖保留更多边缘。',
        keyPoints: ['小步低重心', '用门框验收'],
      },
      {
        id: '04-track', title: '60mm 跟人，先站稳再跟转',
        universalPrinciple: '中焦视野窄，同样的转腕会让人物在画面里移动更远。追踪负责构图，对焦负责清晰，两项都要检查。',
        pocket4pPractice: '先用 20mm 预演路线，再切 60mm。靠墙双手持机，框选人物启动 ActiveTrack 8.0，等框稳定后用腰转动。树干挡脸时保持原方向，等人物出来再框选，丢失时切回广角找人。',
        menuPath: '普通录像 → 3× → 框选人物 → 确认跟踪框',
        aiEditTakeaway: '用一条广角连续镜头兜底。若中焦中途失焦，可以在遮挡处切回广角，保留动作连续性。',
        keyPoints: ['腰带手转', '眼睛要清楚', '广角保底'],
      },
    ],
  },
  {
    id: 'ch-05', chapterNo: '05', title: '构图、光线与 OsmoAudio 声音采集',
    subtitle: '拍一次傍晚街访，让人看得清也听得清', badge: '画面与声音', readingMinutes: 6,
    summary: '用门框、路沿和侧光突出人物。练习双路收声，在风起前留下一段干净的环境音。',
    relatedCardIds: ['p2-ots-arc', 'ct-neon-glide', 'dc-tele-candid'],
    sections: [
      {
        id: '05-frame', title: '把观众的视线引向眼睛',
        universalPrinciple: '三分法让主体偏离正中，给视线留空间。路沿等引导线把目光带向人物，门窗形成的前景框则能挡住无关的亮点。',
        pocket4pPractice: '20mm 把眼睛放在上三分线附近，脸避开广角边缘，检查路灯有没有从头顶冒出。换 60mm 后退，保持同样的半身大小，远处招牌会显得更大、更靠近人物。',
        menuPath: '设置 → 网格线 → 九宫格',
        aiEditTakeaway: '准备竖屏版本时，让脸、手和关键物件落在横幅中央可裁区域。字幕所在的下方尽量留一块干净背景。',
        keyPoints: ['眼前留空间', '边缘不放脸', '下方留字幕'],
      },
      {
        id: '05-light', title: '同一个街角，拍两种时间感',
        universalPrinciple: '日落前的黄金时刻，低角度光能勾出发丝和肩线。落日后的蓝调时刻，天空还有层次，暖色店灯开始成为人物主光。',
        pocket4pPractice: '先让人物背向斜阳，20mm 拍街角，用浅色墙反光补脸。等招牌亮起，摘 ND，改用 60mm 拍侧脸。分时段锁白平衡，别让自动色温把暖光全抵消。',
        aiEditTakeaway: '两个时段都拍一条同构图空镜。剪辑时用招牌亮起做时间过渡，保留从暖到冷的自然变化。',
        keyPoints: ['日落前勾边', '日落后找灯'],
        comparison: {
          headings: ['黄金时刻', '蓝调时刻'],
          rows: [
            { label: '主光', left: '低角度阳光', right: '橱窗或招牌' },
            { label: '先检查', left: '发丝是否过曝', right: '肤色与灯光频闪' },
          ],
        },
      },
      {
        id: '05-audio', title: '把说话声和街声分开留',
        universalPrinciple: '麦克风越靠近嘴，直达声相对环境声越突出。风吹振膜会产生低频轰声，录音一旦削波，后期很难补回丢失的字音。',
        pocket4pPractice: '用 OsmoAudio 直连两支兼容 DJI Mic，一人一支，距嘴约一掌并装毛套。启用可用的四通道收音，确认两路人声和机身环境声的轨道分配。支持内录的两支发射器都开备录，轮流说话看电平，响句峰值先留到约 −12dBFS。',
        menuPath: '无线麦克风 → 通道与增益 → 试录回放',
        aiEditTakeaway: '导入后先独听各轨，用近讲人声生成字幕与说话人标签。另录 10 秒无人说话的街声，铺在删句留下的接缝下。',
        keyPoints: ['一人一路', '毛套防风', '两路备录'],
      },
    ],
  },
  {
    id: 'ch-06', chapterNo: '06', title: '为 AI 剪辑而生：高潜力素材拍摄法',
    subtitle: '用六个景别讲完一次街角买咖啡', badge: '素材覆盖', readingMinutes: 7,
    summary: '把一条长跟拍拆成六段，每段留足剪切余量。用同一个递杯动作测试两种景别能否自然接上。',
    widget: 'six-shot-coverage', relatedCardIds: ['in-object-wipe', 'p2-ots-arc', 'st-tabletop-orbit'],
    sections: [
      {
        id: '06-six', title: '黄金 6 镜法则，给每条素材分个工',
        universalPrinciple: '十条相似的背影依旧缺少地点、动作和反应。剪辑需要不同的信息，才能回答谁来了、做了什么、结果怎样。',
        pocket4pPractice: '拍买咖啡，依次收齐 20mm 门店远景、40mm 点单中景、60mm 出杯特写、20mm 伸手 POV、60mm 过肩回应和低机位离店。每条只拍一个能说清的动作。',
        aiEditTakeaway: '按“店外、点单、出杯、接杯、回应、离店”命名。自动粗剪缺少上下文时，先用这六个动词和场景词排顺序。',
        keyPoints: ['交代地点', '动作拆开', '补拍反应'],
        comparison: {
          headings: ['只拍长跟镜', '补齐六个镜头'],
          rows: [
            { label: '开场', left: '观众猜地点', right: '门头给出答案' },
            { label: '删对白', left: '人物位置突跳', right: '切杯口遮住接缝' },
            { label: '收尾', left: '停在手抖处', right: '脚步出画落幕' },
          ],
        },
      },
      {
        id: '06-handles', title: '前后 2 秒留白法则（Handles）',
        universalPrinciple: '留白指动作前后的稳定余量。转场、音画错位和重新定时都需要额外帧。按下录制立刻动作，最容易丢掉起势。',
        pocket4pPractice: '开始录像，默数两秒，让店员用四秒完成递杯，手停住再等两秒。全程保持同一构图和收声，等计时到八秒再按停。留白期间也别低头看机器。',
        aiEditTakeaway: '自动踩点可以把触杯瞬间移到重拍上。前后余量还能接叠化，或让下一句声音提前进入。',
        keyPoints: ['2s 稳住', '4s 动作', '2s 收尾'],
      },
      {
        id: '06-axis', title: '20mm + 60mm，同机位拍两遍递杯',
        universalPrinciple: '两人之间有一条假想动作轴线。镜头留在同侧，递杯就能一直从左向右。换机位越过轴线，观众可能误以为杯子被递了回去。',
        pocket4pPractice: '先锁色温并统一 Normal，用 20mm 拍完整递杯。脚不动，停录后切 60mm，重新对焦，让店员以同一只手、同一方向再递一次。第二遍也要拍完整，记住杯把朝向。',
        aiEditTakeaway: '以两只手第一次碰杯的帧为锚点，前半用全景，后半接特写。回看手指有没有反向或突然跳位。',
        keyPoints: ['机位同侧', '方向统一', '动作重复'],
      },
      {
        id: '06-voice', title: '把一句话录成可剪的声音单元',
        universalPrinciple: '人声信噪比越高，语音和背景越容易区分。自然的句间停顿能保留语气，也能提供干净的剪切位置。',
        pocket4pPractice: '避开磨豆机，DJI Mic 别在领口外。一次说一句，停半秒再接下一句。单独补录落杯声和几秒安静底噪，检查备录没有被衣服摩擦盖住。',
        aiEditTakeaway: '先用人声轨转字幕，校对店名，再轻度去气口。保留转折前的呼吸，把杯底碰桌的瞬间对齐音乐重拍。',
        keyPoints: ['先校字幕', '保留语气', '动作声踩点'],
      },
    ],
  },
  {
    id: 'ch-07', chapterNo: '07', title: '开机前 30 秒检查清单 & 6 大翻车急救',
    subtitle: '把试录、回放和补拍变成固定动作', badge: '现场质控', readingMinutes: 5,
    summary: '按三个十秒检查机身、曝光与收声。遇到条纹、失焦或风噪，查明原因再重拍一条。',
    widget: 'troubleshooting', relatedCardIds: ['ct-neon-glide', 'p1-dolly-in'],
    sections: [
      {
        id: '07-ready', title: '00–10 秒，先排除硬件问题',
        universalPrinciple: '镜头污渍、存储写满和没电都会直接影响整场。先查影响所有镜头的项目，再调单个场景的参数。',
        pocket4pPractice: '看电量、剩余时长和写入位置。擦净两枚镜头，确认双摄磁吸 ND 贴合，摇杆轻推后让云台回中。看一眼收音连接图标。',
        aiEditTakeaway: '拍场次牌或说出场景名，方便回去按地点整理素材，同时检查麦克风有没有反应。',
        keyPoints: ['电量', '容量', '镜片', '连接'],
      },
      {
        id: '07-picture', title: '10–20 秒，两枚镜头各看一眼',
        universalPrinciple: '快速质检优先保护后期难恢复的信息，如高光纹理、焦点和运动连续性。曝光读数正常也要看主体本身。',
        pocket4pPractice: '核对帧率与快门，锁定主光下的色温。由 20mm 切 60mm，看白衣、眼睛和墙面条纹。若变亮就降 ISO 或换 ND，若脸发绿就离开混合光区。',
        menuPath: 'Pro → 曝光 / 白平衡 → Zoom 切镜复查',
        aiEditTakeaway: '预先匹配色温和肤色，减少自动调色给每条片段单独纠偏造成的闪变。',
        keyPoints: ['白衣有纹', '眼睛清楚', '墙面不闪'],
        comparison: {
          headings: ['现场重拍', '可留后期'],
          rows: [
            { label: '画面', left: '焦点丢失、大片死白', right: '轻微偏暖、边缘杂物' },
            { label: '声音', left: '爆音、风声盖字', right: '句间停顿过长' },
          ],
        },
      },
      {
        id: '07-review', title: '20–30 秒，录一句再听一遍',
        universalPrinciple: '监听录下的文件能发现电平表看不出的摩擦、串音和失真。一次短回放往往能省下一整段返工。',
        pocket4pPractice: '让人物边走边说最响的一句，录五秒后立刻回放。看眼睛和水平线，听清最后一个字。遇到异常按下方急救卡处理，修好后再试。收工分两处备份，抽查后再清卡。',
        aiEditTakeaway: '临走前按六镜表找缺口。缺一条反应或环境声，趁人还在、光线没变就补齐。',
        keyPoints: ['听清尾字', '问题就地复测', '双份备份'],
      },
    ],
  },
  {
    id: 'ch-08', chapterNo: '08', title: '高阶创意技法：慢门美学、盗梦旋转与延时摄影',
    subtitle: '让霓虹流过肩头，让建筑绕着画面中心旋转', badge: '创意大片', readingMinutes: 8,
    summary: '从夜市的一个回头练起，拍慢门、旋焦和滚转推拉。最后算一算，剪出 8 秒车流需要在桥上等多久。',
    relatedCardIds: ['cr-wkw-slow', 'cr-spin-blur', 'cr-inception-push', 'cr-hyperlapse-walk'],
    sections: [
      {
        id: '08-slow-shutter', title: '打破 180° 法则：1/12s 电影慢门与王家卫抽帧',
        universalPrinciple: '24fps 配 180° 快门，每帧曝光约 1/48s。放慢到 1/12s，一次曝光跨过两个帧周期，移动的招牌会拖出光带。文件仍可按 24fps 播放，相邻帧却可能重复。慢门决定拖影长度，抽帧决定动作停顿的节奏。',
        menuPath: '普通录像 → 24fps → Pro → 曝光 M → 快门',
        pocket4pPractice: '两款机型的普通录像 M 档最慢可到 1/4s。夜市里用 20mm，从 1/12s、低 ISO 试起，锁住店灯下的色温。与朋友并肩走四步，让脸留在同一格。遇到霓虹招牌时请他停步回头。再试 1/8s，若眉眼糊成一片就退回 1/12s，补一条正常快门作保险。',
        aiEditTakeaway: '在 24fps 时间线上逐帧看回头动作。若每帧都不同，隔帧取样到 12fps，每张保留两帧，维持原速。已有成对重复帧就直接用，关闭光流补帧。让脚步声连续，回头那一拍切到清晰近景。',
        keyPoints: ['先看重复帧', '脸稳灯动', '留一条清晰版'],
        comparison: {
          headings: ['1/12s · 24fps', '1/8s · 24fps'],
          rows: [
            { label: '曝光跨度', left: '约 2 帧周期', right: '约 3 帧周期' },
            { label: '适用动作', left: '并肩走、回头', right: '停步看人流' },
            { label: '失败信号', left: '灯带短，换近景光源', right: '五官重影，缩短曝光' },
          ],
        },
      },
      {
        id: '08-spin-blur', title: '超级旋焦：1/12s 慢门腰部仰拍自转',
        universalPrinciple: '让镜头和脸保持相对静止，身后的点光源就会在曝光期间扫过画面。仰拍时，树梢和灯串围绕人物拉出放射状的星轨。脸在画面里滑得越远，五官的拖影越明显。',
        pocket4pPractice: '找一块平整空地，先看清一圈落脚点。用 20mm 自拍，手柄抵在腰前，镜头仰拍上半身，双肘夹紧。设 24fps、1/12s，先试转 90°，确认脸没有出格。日间先装 ND32 或 ND64，仍过曝就进阴影。稳住两秒，用四到六秒小步匀速自转 360°，停稳再录两秒。',
        aiEditTakeaway: '先标出双眼最稳定的一圈，从中剪出一到两秒。用路灯掠过肩膀的一帧接下一场同方向的亮光。若自动增稳把脸拉歪，关闭透视校正，改用轻微位置跟踪。',
        keyPoints: ['腰位仰拍', '相机随身体转', '先试四分之一圈'],
        comparison: {
          headings: ['看回放', '下一条怎么改'],
          rows: [
            { label: '脸也糊', left: '眼睛偏离中央格', right: '收肘，减慢转速' },
            { label: '光轨弱', left: '背景只有一面墙', right: '换到有灯串的空地' },
          ],
        },
      },
      {
        id: '08-inception', title: '盗梦空间：SpinShot / FPV 轴向滚转推拉',
        universalPrinciple: '对准走廊消失点向前走，门框向四角扩张。此时让画面绕中心旋转，观众会感觉空间在翻转。偏离中轴时，左右门框的移动速度不同，很容易暴露横向晃动。',
        menuPath: '普通录像 → 智能云台 → SpinShot → 选择角度与方向',
        pocket4pPractice: '用 20mm 把尽头的灯放在正中，沿地砖中线小步前推。竖握用 90°，横滚轴从一侧 45° 转到另一侧。要 180° 就用手电筒握姿，利用平移轴完成旋转。先走稳再启动，旋转结束后继续直走两步。FPV 可随手腕小幅倾斜，先预演，避开限位、手指和地面影子。',
        aiEditTakeaway: '要做 360°，拍两段同向 180°，让第二段在剪辑中旋转 180°，对齐门框后在遮挡处拼接。速度曲线两端保留原速，中段加速，切点两侧保持相同转速。后拉版用同一中轴构图，先确认退路并请同伴看路。',
        keyPoints: ['中心点不漂', '开转前走稳', '两段拼一圈'],
        comparison: {
          headings: ['SpinShot', 'FPV'],
          rows: [
            { label: '节奏', left: '机内匀速旋转', right: '手腕带动倾斜' },
            { label: '取景', left: '对称走廊前推', right: '贴弯转入街巷' },
          ],
        },
      },
      {
        id: '08-timelapse', title: '静态、轨迹与移动延时全攻略',
        universalPrinciple: '静态延时 Timelapse 固定机位与朝向，轨迹延时 Motionlapse 固定机位、让云台沿预设点转动，移动延时 Hyperlapse 则带着相机走。总帧数 = 成片秒数 × 输出帧率。拍摄分钟数 = 总帧数 × 间隔秒数 ÷ 60。',
        pocket4pPractice: '拍 8 秒、25fps 的车流，需要 200 帧。每秒一帧，架机约 3 分 20 秒。固定白平衡、焦点和曝光，先试 1/4s–1/8s 让车灯拉线，天亮时加 ND。回看十秒样片，灯牌忽明忽暗就换快门或避开频闪光源。拍云先预演起止点，步行则选远处地标，脚步等距，机内按速度倍率设置。',
        aiEditTakeaway: '按拍摄顺序导入序列，先按目标帧率合成，再检查曝光跳变，必要时做去闪烁。移动延时先对齐地标再裁边，另录十秒现场声铺底。用现场工具的「延时速算」反推到场时间。',
        keyPoints: ['锁色温防漂移', '先试拍查闪烁', '多留起止余量'],
        comparison: {
          headings: ['间隔起点', '8 秒成片 · 25fps'],
          rows: [
            { label: '车流', left: '1s · 固定', right: '3 分 20 秒' },
            { label: '流云', left: '2s · 轨迹', right: '6 分 40 秒' },
            { label: '日落', left: '4s · 固定', right: '13 分 20 秒' },
            { label: '步行', left: '等效 1s · 移动', right: '约 3 分 20 秒，按倍率复核' },
          ],
        },
      },
    ],
  },
]

// A change of optics affects the exercise itself, beyond the focal length labels.
const standardSections: Record<string, Partial<ChapterSection>> = {
  '01-optics': {
    pocket4pPractice: '用 1 英寸主摄拍 20mm 全景。单击 Zoom 到 40mm 无损裁切，等旅客停步再靠近拍表情。光线充足时可试 4× 数码变焦，放大回看眼睛细节。',
    keyPoints: ['20mm 找地点', '40mm 收画面', '走近拍表情'],
    comparison: {
      headings: ['20mm 广角主摄', '40mm 无损裁切'],
      rows: [
        { label: '光圈', left: '固定 f/2.0', right: '仍为 f/2.0' },
        { label: '取景', left: '留站名和人流', right: '收掉边缘路人' },
        { label: '先检查', left: '边缘有没有杂物', right: '眼睛是否清晰' },
      ],
    },
  },
  '01-control': {
    pocket4pPractice: '转动触摸屏确认横竖画幅，用 5D 摇杆微调方向。普通录像时，Zoom 键单击在 20mm 和 40mm 之间切换，双击到 4× 数码变焦。先核对 C 键映射，再练回中和锁云台。',
  },
  '01-kit': {
    pocket4pPractice: 'Pocket 4 内置 107GB，开拍前核对写入位置和剩余时长。日间备单摄磁吸 ND，采访直连兼容 DJI Mic。收机时等云台自动锁定再装包。',
  },
  '02-depth': {
    pocket4pPractice: '用 20mm 靠近杯沿点按对焦，把灯串放到几米外。让人物离开墙面，走近后再用 40mm 无损裁切收紧画面。两档共用 f/2.0 主摄，裁切本身不会改变景深。',
  },
  '02-nd': {
    title: '烈日下给主摄戴墨镜',
    pocket4pPractice: '锁定 25p、1/50s 和低 ISO。若要到 1/800s 才正常曝光，差了 16 倍。装上单摄磁吸 ND16，回到 1/50s，再看白衣纹理。仍过亮就加强减光。',
  },
  '03-fps': {
    pocket4pPractice: '对白用常规录像，转身或甩衣角用 4K/60fps。阳光下拍水花试 20mm 广角的 4K/240fps，180° 对应 1/480s。慢动作不支持数码变焦，提前走到合适距离。',
  },
  '03-log': {
    pocket4pPractice: '1 英寸主摄配合 10-bit D-Log，动态范围最高约 14 档。窗边先保住云层纹理，再用白板给脸补光。需要直接交片就选 Normal。',
  },
  '03-match': {
    pocket4pPractice: '在人物脸旁举灰卡，日光从 5600K 试起并锁定。先录 20mm，停录后按 Zoom 到 40mm，再看灰卡与脸。裁切后光圈仍为 f/2.0，保持手动曝光一致。',
  },
  '07-ready': {
    pocket4pPractice: '看电量、剩余时长和写入位置。擦净主摄，确认单摄磁吸 ND 贴合，摇杆轻推后让云台回中。看一眼收音连接图标。',
  },
  '07-picture': { title: '10–20 秒，广角和裁切各看一眼' },
}

export function formatChapterText(text: string, device: DeviceModel, unit: FocalUnit) {
  const copy = device === 'pocket-4' ? text
    .replace('Pocket 4P 双摄版', 'Pocket 4 标准版')
    .replace('Pocket 4P', 'Pocket 4')
    .replace('双摄焦段', '主摄裁切')
    .replace('两枚镜头', '两个景别')
    .replaceAll('中焦', '裁切取景')
    .replaceAll('3×', '2×')
    .replaceAll('60mm', '40mm') : text
  const formatted = formatFocalText(copy, device, unit)
  return unit === 'mm' ? formatted.replace(/([1-4])×/g, (_, n) => `${Number(n) * 20}mm`) : formatted
}

export function getChapterSection(section: ChapterSection, device: DeviceModel, unit: FocalUnit): ChapterSection {
  const source = device === 'pocket-4' ? { ...section, ...standardSections[section.id] } : section
  const format = (text: string) => formatChapterText(text, device, unit)
  const table = source.comparison
  return {
    ...source,
    title: format(source.title),
    universalPrinciple: format(source.universalPrinciple),
    pocket4pPractice: format(source.pocket4pPractice),
    aiEditTakeaway: format(source.aiEditTakeaway),
    menuPath: source.menuPath && format(source.menuPath),
    keyPoints: source.keyPoints?.map(format),
    comparison: table && {
      headings: [format(table.headings[0]), format(table.headings[1])],
      rows: table.rows.map(row => ({ label: format(row.label), left: format(row.left), right: format(row.right) })),
    },
  }
}
