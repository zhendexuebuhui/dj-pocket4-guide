import type {
  CameraKeyframe, DiagramActor, DiagramSpec, LensChoice, ShotCard, ShotParams, ShotStep, SingleLens,
} from '../types/guide'

const wide = 'wide-20mm'
const crop = 'wide-40mm'
const tele = 'tele-60mm'
const dual = 'dual-20-60'
const lenses = {
  [wide]: '广角 20mm f/2.0', [crop]: '广角裁切 40mm 2× f/2.0',
  [tele]: '中焦 60mm f/1.8', [dual]: '广角 20mm f/2.0 → 中焦 60mm f/1.8',
}
const modes = { follow: '跟随', 'tilt-locked': '俯仰锁定', locked: '全锁定', fpv: 'FPV' }

// Exposure values are starting points. Keep numeric settings in sync with field labels.
// D-Log 2 is supported on the 1x wide camera; 2x/3x/dual shots default to Normal for consistent color matching.
function setup(
  lens: LensChoice, fps: number, iso: number, kelvin: number, ndStops: number,
  gimbalMode: ShotParams['gimbalMode'], followSpeed: ShotParams['followSpeed'],
  activeTrack = false, colorProfile: ShotParams['colorProfile'] = lens === wide ? 'D-Log 2' : 'Normal', shutter = fps * 2,
): ShotParams {
  return {
    lens, lensLabel: lenses[lens], resolution: '4K', fps,
    shutterLabel: `1/${shutter}s`, shutterSeconds: 1 / shutter, iso, isoLabel: String(iso),
    whiteBalanceK: kelvin, wbLabel: `${kelvin}K`, ndStops, ndLabel: ndStops ? `ND${2 ** ndStops}` : '无需 ND',
    gimbalMode, followSpeed, gimbalLabel: `${modes[gimbalMode]} · ${followSpeed}`, activeTrack, colorProfile,
  }
}

type Point = [x: number, y: number]
type Pose = Omit<CameraKeyframe, 'timeSec' | 'label'>

const dimensions: Record<DiagramActor['kind'], { z: number; height: number }> = {
  person: { z: 0, height: .86 }, vehicle: { z: 0, height: .15 },
  obstacle: { z: 0, height: .88 }, landmark: { z: 0, height: .95 },
  object: { z: .25, height: .12 }, light: { z: .85, height: .1 },
}

function actor(kind: DiagramActor['kind'], label: string, x: number, y: number, facingDeg = 0, ...route: Point[]): DiagramActor {
  return {
    id: label, ...dimensions[kind], kind, label, x, y, facingDeg,
    path: route.length ? [{ x, y }, ...route.map(([x, y]) => ({ x, y }))] : undefined,
  }
}

// Headings use pixels, since a square in normalized space is 320 × 190 on the monitor.
function aim(x: number, y: number, targetX: number, targetY: number, z: number, pitchDeg = 0, rollDeg = 0, lens?: SingleLens): Pose {
  const angle = Math.atan2((targetY - y) * 190, (targetX - x) * 320)
  return { x, y, z, pitchDeg, rollDeg, headingDeg: (angle * 180 / Math.PI + 360) % 360, lens }
}

type Beat = [duration: number, title: string, instruction: string, end: Pose, ...via: Pose[]]
interface Take extends Omit<ShotCard, 'steps' | 'diagram' | 'durationHint'> {
  scene: [description: string, height: string, actors: DiagramActor[], style?: DiagramSpec['pathStyle']]
  start: [title: string, instruction: string, pose: Pose]
  move: Beat
  beat?: Beat
  finish: [title: string, instruction: string]
}

// Each phase starts at a labelled keyframe. Extra waypoints divide its time evenly.
// Two stationary handles belong to the take and the rehearsal alike.
function shot({ scene, start, move, beat, finish, ...card }: Take): ShotCard {
  const [description, elevationNote, actors, pathStyle = 'linear'] = scene
  const camera: CameraKeyframe[] = [{ ...start[2], timeSec: 0, label: '起幅' }]
  const steps: ShotStep[] = [{ phase: '起幅', title: start[0], instruction: start[1], durationSec: 2 }]
  let time = 2
  let pose = start[2]
  function motion(phase: '运镜' | '节奏', [durationSec, title, instruction, end, ...via]: Beat) {
    steps.push({ phase, durationSec, title, instruction })
    camera.push({ ...pose, timeSec: time, label: phase })
    via.forEach((point, i) => camera.push({ ...point, timeSec: time + durationSec * (i + 1) / (via.length + 1) }))
    time += durationSec
    pose = end
  }
  motion('运镜', move)
  if (beat) motion('节奏', beat)
  steps.push({ phase: '落幅', title: finish[0], instruction: finish[1], durationSec: 2 })
  camera.push({ ...pose, timeSec: time, label: '落幅' }, { ...pose, timeSec: time + 2 })
  return {
    ...card, steps, durationHint: `${time + 2}s（含前后各 2s 剪辑留白）`,
    diagram: { view: 'overhead', description, elevationNote, pathStyle, actors, camera },
  }
}

export const SHOT_CARDS: readonly ShotCard[] = [
  shot({
    id: 'p1-dolly-in', categoryId: 'portrait-1', title: '电影感前推聚焦',
    summary: '从有环境的半身推到眼神，让一次抬眼成为情绪落点。',
    difficulty: '新手', aiRole: '情绪特写', tags: ['眼神', '人像', '慢推', '侧逆光'],
    params: setup(tele, 25, 100, 5200, 3, 'follow', '慢', true),
    scene: ['沿视线正面推近，窗光从人物左后方掠入。', '平视 145cm', [
      actor('person', '主角', .5, .32, 90), actor('light', '窗光', .77, .24),
    ]],
    start: ['框住近眼', '距人约 3 米，点选脸部跟踪，给头顶留一指空隙。', aim(.5,.85,.5,.32,.725,2)],
    move: [4, '脚跟轻落', '双肘收紧，用四小步前推约 1 米，视线一直压在上三分线。', aim(.5,.59,.5,.32,.725,2)],
    beat: [2, '等一次抬眼', '最后半步减速，示意主角抬眼看向镜头旁。', aim(.5,.52,.5,.32,.725,2)],
    finish: ['停在眼神', '重心落稳，保持目光方向，别急着低头看屏幕。'],
    pitfall: '镜头靠得太近容易丢焦，彩排时先在终点确认睫毛清晰。',
    editingTip: '让 AI 标记抬眼首帧，保留抬眼后半秒，再切到主角所见的景物。', relatedChapterIds: ['ch-03','ch-04'],
  }),
  shot({
    id: 'p1-lead-walk', categoryId: 'portrait-1', title: '倒退引导跟拍',
    summary: '人物迎面走来，身后的街道向两侧展开。',
    difficulty: '新手', aiRole: '叙事跟拍', tags: ['走路', '迎面', '倒退', 'ActiveTrack'],
    params: setup(wide, 50, 100, 5600, 4, 'follow', '默认', true),
    scene: ['摄影者在前，主角向右走，两人始终隔两臂。', '胸口 125cm', [
      actor('person','主角',.16,.52,0,[.6,.52]), actor('landmark','街角',.84,.28),
    ]],
    start: ['清空退路', '先走一遍平路，让同伴在身后引导，框选人物胸像。', aim(.41,.52,.16,.52,.625,3)],
    move: [6, '跟着脚步退', '听口令同时起步，屈膝小步倒退，用肩宽在画面中的占比校准距离。', aim(.85,.52,.6,.52,.625,3)],
    finish: ['同步刹停', '口令数到三一起停下，保留人物自然呼吸。'],
    pitfall: '无人看护或背后有台阶时，改拍同向背影。',
    editingTip: '让 AI 按脚步声找切点，在右脚落地时接同侧鞋子特写，脚步声延续到下一镜。', relatedChapterIds: ['ch-04','ch-05'],
  }),
  shot({
    id: 'p1-hero-orbit', categoryId: 'portrait-1', title: '迈克尔·贝式 180° 环绕',
    summary: '从膝高仰拍起步，绕过正面时一路抬到肩高，让背景飞转，主角稳在画心。',
    difficulty: '电影级', aiRole: '高光升格', tags: ['英雄', '半圆', '环拍', '仰拍'],
    params: setup(wide, 60, 100, 5600, 5, 'follow', '快', true),
    scene: ['从主角左侧低位起步，绕过正面，抬到右侧肩高。', '低 55cm → 抬升至 135cm', [
      actor('person','主角',.5,.43,90), actor('landmark','楼群',.78,.25),
    ], 'smooth'],
    start: ['膝高起幅', '在主角左侧约 1.8 米处屈膝，镜头降到 55cm，仰起 24° 框住上身。', aim(.25,.43,.5,.43,.28,24)],
    move: [3, '绕到正面，抬至腰高', '沿等距弧线并步，边走边伸膝。正对主角时抬到 105cm，仰角收至 10°。', aim(.5,.85,.5,.43,.52,10), aim(.323,.727,.5,.43,.39,17)],
    beat: [3, '继续抬至肩高', '主角迎光抬头时，绕完后半段弧线。平顺抬到 135cm，镜头回平，最后一步收速。', aim(.75,.43,.5,.43,.68,0), aim(.677,.727,.5,.43,.61,5)],
    finish: ['留住侧影', '双脚站稳，让发丝或衣角继续动两秒。'],
    pitfall: '交叉步会把起伏带进画面，先空手沿半圆练一次并步。',
    editingTip: '让 AI 把正脸出现的一拍降到 50% 速度，两侧弧线恢复原速，切点避开眨眼。', relatedChapterIds: ['ch-04','ch-06'],
  }),
  shot({
    id: 'p1-low-stride', categoryId: 'portrait-1', title: '低角度仰拍气场跟拍',
    summary: '让鞋跟从近处掠过，再沿步伐带出挺拔的身形。',
    difficulty: '进阶', aiRole: '节奏卡点', tags: ['低机位', '鞋跟', '步伐'],
    params: setup(wide, 50, 100, 5400, 5, 'tilt-locked', '默认'),
    scene: ['在人物右侧平行跟进，始终略落后半步。', '膝下 30cm · 仰拍', [
      actor('person','主角',.25,.38,0,[.82,.38]),
    ]],
    start: ['留出脚下', '蹲至膝下，斜仰约 20°，把鞋跟放在左下交点。', aim(.15,.74,.25,.38,.15,20)],
    move: [5, '贴着步频走', '保持约一米侧距，前臂贴身，和主角同脚起步，跟过三次落脚。', aim(.72,.74,.82,.38,.15,20)],
    finish: ['定住重心', '主角前脚踩稳摆好姿势，保持低机位拍全轮廓。'],
    pitfall: '广角边缘会拉长鞋子，让落脚点保持在画面中间三分之二区域。',
    editingTip: '让 AI 在每次鞋跟触地处打节拍标记，选最干净的一步对齐音乐重拍。', relatedChapterIds: ['ch-03','ch-04'],
  }),
  shot({
    id: 'p1-dolly-zoom', categoryId: 'portrait-1', title: '希区柯克眩晕变焦',
    summary: '一边后退一边变焦（20→60mm），让脸在画面里保持原来的大小，背景向前涌来。',
    difficulty: '电影级', aiRole: '无痕转场', tags: ['滑动变焦', 'Zoom', '推拉', '双镜头'],
    params: setup(dual, 25, 100, 5600, 4, 'locked', '慢'),
    scene: ['沿走廊中线后退，变焦倍数与拍摄距离同步增大。', '视平线 150cm', [
      actor('person','主角',.5,.31,90), actor('landmark','廊柱',.23,.26),
    ]],
    start: ['记住头顶和下巴', '在平地每米做标记，安排同伴引导。从 1 米处用 20mm 记住脸高。', aim(.5,.49,.5,.31,.75,0,0,wide)],
    move: [3, '退到 2 米', '沿中线匀退，同时用变焦键收到 40mm，以头顶和下巴校正速度。', aim(.5,.67,.5,.31,.75,0,0,crop)],
    beat: [3, '后退与变焦同步', '全程按 20→60mm 变焦，退到 3 米用初始焦距的三倍，若继续到四倍就退至 4 米。头顶和下巴始终贴住原来的网格线。', aim(.5,.85,.5,.31,.75,0,0,tele)],
    finish: ['查脸部比例', '在目标焦段停稳，主角保持表情，两端各截一帧核对脸高。'],
    pitfall: '后退太快会让脸变小。先锁白平衡，试拍一遍，发现构图跳动就分段录制。',
    editingTip: '让 AI 按双眼位置对齐分段素材，统一肤色，再在接缝前后做轻微缩放补偿。', relatedChapterIds: ['ch-03','ch-06'],
  }),
  shot({
    id: 'p2-side-truck', categoryId: 'portrait-2', title: '并肩同速侧面滑轨跟拍',
    summary: '跟住两人的步速，让侧脸在同一画面里交替露出。',
    difficulty: '进阶', aiRole: '叙事跟拍', tags: ['并排', '侧跟', '散步'],
    params: setup(crop, 50, 100, 5400, 4, 'tilt-locked', '默认'),
    scene: ['近侧人物错后半步，镜头对准两肩之间。', '胸口 130cm', [
      actor('person','甲',.28,.31,0,[.82,.31]), actor('person','乙',.17,.47,0,[.71,.47]),
    ]],
    start: ['错开肩线', '从侧面取到两人腰部以上，远侧的人向前站半步。', aim(.225,.82,.225,.39,.65,3)],
    move: [6, '平移不抢步', '以近侧腰带为高度参照，保持三米侧距，平行滑步跟进。', aim(.765,.82,.765,.39,.65,3)],
    finish: ['让目光相交', '两人停步相视，摄影者同步收住，拍到笑意散开。'],
    pitfall: '跟踪一个人会挤掉另一个人，关闭单人跟踪，手动守住双人中线。',
    editingTip: '让 AI 找两人相视的帧，先听到下一句对白，再切到说话者的近景。', relatedChapterIds: ['ch-04','ch-05'],
  }),
  shot({
    id: 'p2-ots-arc', categoryId: 'portrait-2', title: '60mm 双人对话过肩弧线切换',
    summary: '沿对话轴同侧绕行，用虚化的肩线框住接话的人。',
    difficulty: '电影级', aiRole: '情绪特写', tags: ['过肩镜头', '正反打', '对白', '轴线'],
    params: setup(tele, 25, 400, 4300, 0, 'follow', '慢'),
    scene: ['先越过甲肩看乙，再沿轴线下方绕至乙肩后看甲。', '肩高 140cm', [
      actor('person','甲',.36,.38,0), actor('person','乙',.64,.38,180),
    ], 'smooth'],
    start: ['从甲肩后看乙', '让甲肩只占左侧四分之一，点按乙的近眼合焦。', aim(.13,.51,.64,.38,.7,2)],
    move: [4, '带出两人', '留在两人连线同一侧，缓绕到正侧面，乙说完最后一个字。', aim(.5,.84,.5,.38,.7,2), aim(.28,.75,.64,.38,.7,2)],
    beat: [4, '把焦点交给甲', '甲接话时点按甲脸，沿弧继续，直到乙肩从右侧进入。', aim(.87,.51,.36,.38,.7,2), aim(.72,.75,.36,.38,.7,2)],
    finish: ['等反应', '停在乙肩后，多录甲说完后的眼神和呼吸。'],
    pitfall: '越过两人连线会颠倒视线方向，提前在地上标出半圈边界。',
    editingTip: '让 AI 分离两人对白，用 J 剪辑让甲的声音提前约 6 帧进入乙的反应镜头。', relatedChapterIds: ['ch-03','ch-05'],
  }),
  shot({
    id: 'p2-fg-reveal', categoryId: 'portrait-2', title: '前景遮挡引出双人',
    summary: '从墙后滑出，用一条移动的暗边揭开两人的相遇。',
    difficulty: '新手', aiRole: '无痕转场', tags: ['揭示', '柱子', '擦镜'],
    params: setup(wide, 25, 100, 5200, 3, 'tilt-locked', '慢'),
    scene: ['起点藏在墙角后，右移露出两人。', '胸口 120cm', [
      actor('person','甲',.54,.32,0), actor('person','乙',.71,.32,180), actor('obstacle','墙角',.32,.65,90),
    ]],
    start: ['用墙填满画面', '先在终点锁好人物曝光和焦点，再退回墙后，贴近暗墙。', aim(.22,.8,.625,.32,.6,4)],
    move: [3, '侧移揭开', '重心从左脚交给右脚，墙边划过画心时，轻转手腕把两人放在中间。', aim(.63,.8,.625,.32,.6,4)],
    finish: ['留一个动作', '停稳后示意两人击掌，手分开前保持构图。'],
    pitfall: '前景太亮会在露人时闪一下，先找背光的墙面。',
    editingTip: '让 AI 把前一镜末尾的暗墙和本镜起幅按亮度匹配，在满屏遮挡处硬切。', relatedChapterIds: ['ch-02','ch-06'],
  }),
  shot({
    id: 'p2-follow-pullout', categoryId: 'portrait-2', title: '背影跟拍转拉远留白',
    summary: '先跟两人同行，再停步放他们走进远景。',
    difficulty: '新手', aiRole: '叙事跟拍', tags: ['背影', '结尾', '留白'],
    params: setup(wide, 25, 200, 6000, 0, 'tilt-locked', '慢'),
    scene: ['沿路中央跟进，镜头减速后，两人再向前走一段。', '胸口 130cm', [
      actor('person','甲',.43,.61,270,[.43,.41],[.43,.22]), actor('person','乙',.57,.61,270,[.57,.41],[.57,.22]),
    ]],
    start: ['对正路心', '两人站在路的两侧三分线上，地平线压在上三分线。', aim(.5,.88,.5,.61,.65,-4)],
    move: [4, '同速跟四步', '镜头瞄准两人中间的缝隙，跟到预先选好的路面接缝。', aim(.5,.68,.5,.41,.65,-4)],
    beat: [4, '缓慢停步', '用一步卸力停下，两人继续走远，保持天空和道路的比例。', aim(.5,.64,.5,.22,.65,-4)],
    finish: ['给片尾留位置', '固定地平线，让两人的轮廓停在远处，上方留空。'],
    pitfall: '开着自动跟踪容易把空白重新填满，停步前保持固定构图。',
    editingTip: '让 AI 将片尾文字放在上方留白，脚步声做 L 剪辑，延续到下一镜黑场。', relatedChapterIds: ['ch-04','ch-06'],
  }),
  shot({
    id: 'p3-group-truck', categoryId: 'portrait-group', title: '20mm 宽广横移群像扫描',
    summary: '沿一排人横移，用接力挥手带观众依次认脸。',
    difficulty: '新手', aiRole: '开场建置', tags: ['合照', '团队', '横扫'],
    params: setup(wide, 50, 100, 5600, 5, 'tilt-locked', '默认'),
    scene: ['与队列平行移动，保持每张脸到镜头的距离相近。', '平视 150cm', [
      actor('person','甲',.18,.33,90), actor('person','乙',.39,.33,90),
      actor('person','丙',.61,.33,90), actor('person','丁',.82,.33,90),
    ]],
    start: ['排成浅弧', '让队伍两端略向内收，距第一人约两米，给挥手留上边距。', aim(.18,.8,.18,.33,.75)],
    move: [6, '依次点名', '沿队列走六小步，每个人到画心才挥手，镜头方向始终垂直队列。', aim(.82,.8,.82,.33,.75)],
    finish: ['最后一人收尾', '等最后一人挥完手，再让大家一起看向镜头。'],
    pitfall: '用手腕原地扫会让两头的人变小，保持机身朝向，靠脚步横移。',
    editingTip: '让 AI 按每次手掌进入画心分段，逐个叠加姓名，最后一拍切全员合照。', relatedChapterIds: ['ch-03','ch-05'],
  }),
  shot({
    id: 'p3-crowd-walk', categoryId: 'portrait-group', title: '穿梭人群中心建置',
    summary: '沿人群让出的空隙进入，把最后的视线落在领队身上。',
    difficulty: '进阶', aiRole: '开场建置', tags: ['穿越', '聚会', '人群'],
    params: setup(wide, 30, 400, 4500, 0, 'follow', '慢', true, 'Normal'),
    scene: ['从两排伙伴中间穿过，轻绕前景，靠近领队。', '胸口 135cm', [
      actor('person','左侧',.28,.61,0), actor('person','右侧',.72,.51,180),
      actor('person','领队',.54,.24,90), actor('person','同伴',.32,.31,45),
    ], 'smooth'],
    start: ['先找通道', '请同伴让出一米宽的走道，从两肩之间框选领队。', aim(.43,.87,.54,.24,.675,3)],
    move: [5, '穿过肩膀', '低头检查脚下后再出发，缓缓向右修正半步，让肩膀擦过画面两侧。', aim(.54,.47,.54,.24,.675,3), aim(.49,.67,.54,.24,.675,3)],
    finish: ['等招呼', '停在领队一臂之外，等对方挥手或说出第一句话。'],
    pitfall: '近处人脸会抢跟踪框，若丢失目标就停下重新框选领队。',
    editingTip: '让 AI 保留穿过人群的现场声，领队开口前一拍切到正面近景。', relatedChapterIds: ['ch-04','ch-05'],
  }),
  shot({
    id: 'p3-table-orbit', categoryId: 'portrait-group', title: '餐桌高位俯拍环视',
    summary: '从桌边高位绕过一角，让几双举杯的手在画心相遇。',
    difficulty: '进阶', aiRole: '节奏卡点', tags: ['聚餐', '碰杯', '高机位'],
    params: setup(wide, 50, 640, 3600, 0, 'follow', '慢', false, 'Normal'),
    scene: ['沿空出的桌角绕行，镜头始终俯向桌心。', '高举 180cm · 俯 45°', [
      { ...actor('object','桌心',.5,.51), z: 0.375, height: 0.05 }, actor('person','甲',.31,.37,30), actor('person','乙',.51,.24,90), actor('person','丙',.7,.43,160),
    ], 'smooth'],
    start: ['看清桌沿', '从空座旁举高机器，系好腕带，俯拍到三人的手和杯口。', aim(.23,.63,.5,.51,.9,-45)],
    move: [4, '绕过桌角', '以桌心为轴，沿空位走四小步，保持盘子大小不变。', aim(.72,.73,.5,.51,.9,-45), aim(.45,.88,.5,.51,.9,-45)],
    finish: ['等杯口相碰', '站稳后再喊举杯，等大家把杯子放回桌面。'],
    pitfall: '吊灯容易把机身影子投到菜上，先用空盘试一次走位。',
    editingTip: '让 AI 对齐碰杯声的波峰，在碰杯瞬间接侧面笑脸，保留声音尾韵。', relatedChapterIds: ['ch-02','ch-05'],
  }),
  shot({
    id: 'ct-parallax-truck', categoryId: 'city', title: '前景立柱视差横移',
    summary: '近处立柱快速掠过，远处楼塔几乎静止，拉开街景层次。',
    difficulty: '新手', aiRole: '无痕转场', tags: ['建筑', '街道', '柱廊'],
    params: setup(crop, 25, 100, 5600, 5, 'follow', '慢'),
    scene: ['沿柱廊内侧平移，视线钉在远塔。', '胸口 125cm', [
      actor('landmark','远塔',.5,.27), actor('obstacle','立柱',.45,.65,90), actor('obstacle','廊柱',.67,.65,90),
    ]],
    start: ['选定远点', '贴近柱廊内侧，把远塔尖对准网格交点并锁定焦点。', aim(.18,.81,.5,.27,.625,8)],
    move: [5, '让柱子滑过', '离柱子半米平行横移，肩膀轻转修正构图，始终盯住塔尖。', aim(.84,.81,.5,.27,.625,8), aim(.51,.81,.5,.27,.625,8)],
    finish: ['停在柱间', '最后一根立柱离开画面再停，让塔尖完整露出。'],
    pitfall: '自动对焦会追近柱，先对远塔锁焦再回到起点。',
    editingTip: '让 AI 标出立柱覆盖画心的帧，接另一条同方向横移的街景，保留相近的擦过速度。', relatedChapterIds: ['ch-03','ch-06'],
  }),
  shot({
    id: 'ct-skyline-tilt', categoryId: 'city', title: '摩天建筑低仰升格扫天',
    summary: '从楼脚仰摇到屋顶，把云层揭开的瞬间放慢。',
    difficulty: '进阶', aiRole: '高光升格', tags: ['仰摇', '楼宇', '天空', '慢动作'],
    params: setup(wide, 60, 100, 5600, 5, 'follow', '慢'),
    scene: ['机位固定，用摇杆沿楼体中轴向上仰摇。', '膝高 · 仰 10°→70°', [
      actor('landmark','楼体',.5,.32), actor('light','日光',.78,.27),
    ], 'static'],
    start: ['找准楼缝', '蹲在广场空地，让竖线穿过画心，先对天空测光并锁定。', aim(.5,.78,.5,.32,.27,10)],
    move: [4, '顺墙上摇', '双肘撑膝，用摇杆连续轻推俯仰，楼顶接近画心时逐渐回中。', aim(.5,.78,.5,.32,.27,70)],
    finish: ['留住云层', '屋顶落在下三分线，等云或飞鸟划过天空。'],
    pitfall: '从暗墙摇向亮天空时自动曝光会抽动，起拍前检查云层高光。',
    editingTip: '让 AI 在楼顶出现时渐变到半速，再按天空亮度匹配下一镜。', relatedChapterIds: ['ch-02','ch-04'],
  }),
  shot({
    id: 'ct-neon-glide', categoryId: 'city', title: '赛博霓虹暗光漫游',
    summary: '从湿路倒影滑向店招，让两块色光在画面中交班。',
    difficulty: '进阶', aiRole: '叙事跟拍', tags: ['夜景', '雨后', '低照度', '灯牌'],
    params: setup(wide, 25, 800, 3800, 0, 'follow', '慢', false, 'Normal'),
    scene: ['沿步行街斜进，从倒影引向右前方灯牌。', '腰位 · 俯 20°→平视', [
      { ...actor('object','倒影',.43,.54), z: 0, height: 0.01 }, actor('light','霓虹',.72,.27), actor('landmark','橱窗',.85,.49),
    ], 'smooth'],
    start: ['锁住招牌颜色', '先对最亮的灯字试曝光，再把镜头压低对准地面倒影。', aim(.26,.83,.43,.54,.45,-20)],
    move: [5, '顺着色带走', '避开积水，沿反光边缘小步前进，逐渐抬头让真灯牌接住倒影。', aim(.57,.51,.72,.27,.45,0), aim(.38,.67,.59,.38,.45,-10)],
    finish: ['等光色稳定', '站稳等一轮灯光变化结束，把店名完整拍清。'],
    pitfall: 'LED 横纹在小屏上不显眼，录一段放大回看，有条纹就试 1/100s。',
    editingTip: '让 AI 按蓝紫色相匹配下一个街口，保留固定白平衡，关闭逐镜自动校色。', relatedChapterIds: ['ch-02','ch-07'],
  }),
  shot({
    id: 'ct-overhead-crosswalk', categoryId: 'city', title: '十字路口上帝视角俯拍',
    summary: '从天桥锁住斑马线，等人流交叉成几何图形。',
    difficulty: '新手', aiRole: '节奏卡点', tags: ['天桥', '交通', '人流', '固定'],
    params: setup(tele, 50, 100, 5600, 5, 'locked', '默认'),
    scene: ['站在天桥护栏内，定住人流交汇点。', '天桥 · 俯 65°', [
      actor('person','行人',.18,.41,0,[.81,.41]), actor('person','对向',.81,.52,180,[.18,.52]),
      { ...actor('object','路心',.5,.46), z: 0, height: 0.01 },
    ], 'static'],
    start: ['框出条纹', '腕带套牢，机身留在栏杆内，取三到五条斑马线，等绿灯。', aim(.5,.84,.5,.46,.98,-65)],
    move: [8, '放人入画', '双肘抵住身体，保持画心不动，让两股人流从两端自行走入。', aim(.5,.84,.5,.46,.98,-65)],
    finish: ['留空路面', '等最后一双脚离开中线，保持同一构图多录空景。'],
    pitfall: '把手柄抵在振动的护栏上会将桥面震动传入画面。',
    editingTip: '让 AI 以人流最密处为变速中心，两端加速，中间恢复原速突出交错动作。', relatedChapterIds: ['ch-03','ch-06'],
  }),
  shot({
    id: 'nt-pedestal-reveal', categoryId: 'nature', title: '破晓草丛升降揭示',
    summary: '从虚化的草尖垂直升起，露出第一缕山脊晨光。',
    difficulty: '新手', aiRole: '开场建置', tags: ['日出', '升镜', '山景'],
    params: setup(wide, 25, 200, 5800, 0, 'tilt-locked', '慢'),
    scene: ['双脚不动，越过草丛垂直抬升，保持地平线水平。', '草尖 20→125cm', [
      actor('landmark','山脊',.5,.3), { ...actor('obstacle','草丛',.5,.62), z: 0, height: 0.24 }, actor('light','晨光',.72,.26),
    ], 'static'],
    start: ['先看山脊', '站直对远山锁焦测光，再蹲下，让草叶盖住山脊。', aim(.5,.82,.5,.3,.1)],
    move: [5, '用膝盖抬升', '保持手腕角度，缓缓伸膝站起，草尖滑到下三分线时减速。', aim(.5,.82,.5,.3,.625)],
    finish: ['稳住地平线', '双脚踩实，停在山脊与晨光都清楚的位置。'],
    pitfall: '临时抬腕会让地平线突然下坠，整段只改变高度。',
    editingTip: '让 AI 在山脊首次露出时淡入标题，把前两秒草叶声提前铺到片头。', relatedChapterIds: ['ch-02','ch-04'],
  }),
  shot({
    id: 'nt-forest-push', categoryId: 'nature', title: '林间光影慢推穿梭',
    summary: '从两棵树之间推向光斑，借明暗变化引导视线。',
    difficulty: '进阶', aiRole: '叙事跟拍', tags: ['树林', '逆光', '小路'],
    params: setup(wide, 25, 400, 5200, 0, 'follow', '慢'),
    scene: ['沿小径轻弯向前，始终看向林间亮处。', '胸口 120cm', [
      actor('landmark','树干',.27,.58), actor('landmark','松树',.71,.43), actor('light','林隙',.56,.23),
    ], 'smooth'],
    start: ['定好明部', '在亮处检查叶片纹理，锁曝光，退到两棵树框住小路的位置。', aim(.39,.86,.56,.23,.6,5)],
    move: [6, '沿林隙前进', '绕开树根，沿路向右挪半步再回中，让近树依次退出画面。', aim(.53,.45,.56,.23,.6,5), aim(.51,.68,.56,.23,.6,5)],
    finish: ['停在光边', '停在光斑前一步，等树叶投影在地上动一下。'],
    pitfall: '明暗交替会诱发曝光跳变，先试走最亮一段再锁参数。',
    editingTip: '让 AI 找出亮斑过画心的时刻，匹配切到同方向逆光下的叶片特写。', relatedChapterIds: ['ch-02','ch-04'],
  }),
  shot({
    id: 'nt-water-skim', categoryId: 'nature', title: '海岸溪流贴水低飞',
    summary: '从干岸低位掠过水纹，用近处浪花衬出远岸。',
    difficulty: '进阶', aiRole: '高光升格', tags: ['海浪', '溪水', '低飞', '岸边'],
    params: setup(wide, 60, 100, 5600, 5, 'tilt-locked', '默认'),
    scene: ['沿干燥岸线平移，斜向前方水纹，机身留在岸内。', '岸上 35cm', [
      { ...actor('object','水纹',.54,.43), z: 0, height: 0.01 }, { ...actor('landmark','远岸',.8,.24), z: 0, height: 0.4 },
    ]],
    start: ['找干燥落脚点', '在浪线外选平整岸段，套好腕带，屈膝让水面占画面下半。', aim(.15,.77,.54,.43,.175,-6)],
    move: [4, '平行掠过', '沿岸走三步，保持镜头高度，以约 45° 斜看水面反光。', aim(.62,.77,.8,.24,.175,-6)],
    finish: ['等一朵浪花', '脚步先停，保持水平，拍到一次浪涌再收机。'],
    pitfall: '飞溅水滴会毁掉整段高光，留出浪涌余量，机身始终远离水面。',
    editingTip: '让 AI 把浪花散开的部分放慢一半，另铺原速水声，避免变速后的低沉噪声。', relatedChapterIds: ['ch-04','ch-07'],
  }),
  shot({
    id: 'nt-motionlapse', categoryId: 'nature', title: '大范围轨迹延时',
    summary: '固定底座缓摇过山谷，把几分钟的云影压进八秒。',
    difficulty: '电影级', aiRole: '开场建置', tags: ['轨迹延时', '云海', '三脚架', '摇摄'],
    params: setup(wide, 25, 100, 5600, 6, 'locked', '慢', false, 'Normal', 5),
    scene: ['底座不移，设左峰、谷口、右峰三个朝向。演练按成片时间播放。', '脚架 120cm · 水平摇', [
      actor('landmark','左峰',.14,.34), { ...actor('landmark','谷口',.5,.26), z: 0, height: 0.44 }, actor('landmark','右峰',.86,.34),
    ], 'static'],
    start: ['固定左峰', '以下均为成片秒数。固定脚架，间隔 2 秒，按 25fps 单独采 50 帧左峰。', aim(.5,.81,.14,.34,.6)],
    move: [8, '设定三点', '轨迹延时设左峰经谷口到右峰，间隔 2 秒采 200 帧，实拍约 6 分 40 秒。', aim(.5,.81,.86,.34,.6), aim(.5,.81,.5,.26,.6)],
    finish: ['补右峰静幅', '保持结束角度，再采 50 帧固定右峰，合成后得到两秒尾幅。'],
    pitfall: '自动白平衡会让相邻帧变色，拍三段前统一锁定曝光和色温。',
    editingTip: '让 AI 将三段按 25fps 顺接并去闪烁，保留两端各 2 秒，另录一段连续山风作底声。', relatedChapterIds: ['ch-02','ch-06'],
  }),
  shot({
    id: 'dc-tele-candid', categoryId: 'documentary', title: '60mm 隐蔽抓拍推镜',
    summary: '征得同意后保持距离，用小幅前推捕捉专注的表情。',
    difficulty: '进阶', aiRole: '情绪特写', tags: ['纪实', '神态', '街头', '自然表情'],
    params: setup(tele, 25, 400, 5000, 0, 'follow', '慢', true),
    scene: ['从工作台侧面斜进，避开对方的操作区。', '视线下方 120cm', [
      actor('person','匠人',.61,.32,90), { ...actor('object','工作台',.62,.53), z: 0.4, height: 0.06 },
    ]],
    start: ['等对方投入', '先说明拍摄用途并取得同意，在约 4 米外框选侧脸，等手上动作恢复自然。', aim(.19,.8,.61,.32,.6,6)],
    move: [4, '只靠近一小步', '从工作台侧面向前挪半米，压住呼吸起伏，让双眼留在上三分线。', aim(.32,.64,.61,.32,.6,6)],
    finish: ['等眼神停顿', '等对方低头检查作品，拍完一次自然眨眼。'],
    pitfall: '长焦段会放大呼吸造成的抖动，让肘部贴住肋骨再移动。',
    editingTip: '让 AI 以低头动作为切点，接手部特写，上一镜工具声继续保留半秒。', relatedChapterIds: ['ch-03','ch-05'],
  }),
  shot({
    id: 'dc-detail-pull', categoryId: 'documentary', title: '手艺人细节 → 环境拉镜',
    summary: '从工具触点退到工作台全貌，把动作和所在空间连起来。',
    difficulty: '进阶', aiRole: '叙事跟拍', tags: ['手作', '工作台', '拉远', '环境'],
    params: setup(crop, 25, 400, 4600, 0, 'follow', '慢'),
    scene: ['沿工作台中轴后撤，视线从工具移到手艺人。', '俯 35°→平视', [
      actor('person','师傅',.5,.24,90), { ...actor('object','工具',.5,.43), z: 0.39, height: 0.06 }, actor('landmark','柜架',.76,.3),
    ]],
    start: ['找动作触点', '清好身后一步的空间，先对准刀尖或笔锋，拍到工具接触材料。', aim(.5,.59,.5,.43,.59,-35)],
    move: [5, '边退边抬', '由前弓步收回重心，缓慢后退一步，抬腕把手、脸和背景依次纳入。', aim(.5,.87,.5,.24,.7,0)],
    finish: ['等工序结束', '稳住台面水平线，等师傅放下工具，保留收手声。'],
    pitfall: '起幅离工具太近会虚焦，先放大检查材料纹理，模糊就后移。',
    editingTip: '让 AI 按工具触碰声接前一镜细节，拉远后再引入采访音轨，保留环境底声。', relatedChapterIds: ['ch-04','ch-05'],
  }),
  shot({
    id: 'dc-market-pov', categoryId: 'documentary', title: '第一人称逛集市沉浸漫游',
    summary: '从摊位之间走过，顺着叫卖声转向一筐鲜果。',
    difficulty: '新手', aiRole: '叙事跟拍', tags: ['POV', '市集', '第一视角', '环境音'],
    params: setup(wide, 25, 400, 4800, 0, 'fpv', '慢', false, 'Normal'),
    scene: ['沿过道直行，再朝右侧摊位转身。', '眼下 145cm', [
      { ...actor('obstacle','摊位',.23,.49,90), z: 0, height: 0.45 }, { ...actor('object','鲜果',.75,.38), z: 0.38, height: 0.09 }, actor('person','摊主',.76,.22,135),
    ], 'smooth'],
    start: ['听准方位', '征得摊主同意后站在通道边，把手柄举到下巴，先收两秒叫卖声。', aim(.45,.86,.45,.26,.725,0)],
    move: [4, '沿过道走', '保持头和手同向，沿空隙走三步，尽量让两侧招牌竖直。', aim(.45,.54,.51,.25,.725,-2)],
    beat: [2, '闻声转头', '放慢脚步，带动肩膀向右转，再微微俯向果筐。', aim(.52,.48,.75,.38,.725,-24)],
    finish: ['落在鲜果', '停在摊位外，等一只手拿起水果再收机。'],
    pitfall: 'FPV 会跟着手腕侧倾，转向时用腰带肩，双手保持水平。',
    editingTip: '让 AI 提取叫卖声作 J 剪辑，提前带入市集，再从拿起水果的动作切到称重。', relatedChapterIds: ['ch-04','ch-05'],
  }),
  shot({
    id: 'in-door-reveal', categoryId: 'indoor', title: '推门入场 · 门框遮挡揭示',
    summary: '从暗门框后探出，沿门缝推进到窗边的亮处。',
    difficulty: '新手', aiRole: '无痕转场', tags: ['窗框', '进门', '空间', '遮挡'],
    params: setup(wide, 25, 400, 4800, 0, 'follow', '慢'),
    scene: ['先挪到门洞正中，再穿过门框向窗边推进。', '胸口 125cm', [
      actor('obstacle','门框',.32,.64), actor('obstacle','右框',.77,.64), actor('light','窗光',.58,.25),
    ], 'smooth'],
    start: ['借暗边起幅', '先按室内亮度锁曝光，推开门并固定，贴近左侧门框遮住画面。', aim(.26,.78,.58,.25,.625)],
    move: [5, '过门槛', '横挪到门洞中央，确认脚下后向前两步，让窗户始终在画心附近。', aim(.55,.45,.58,.25,.625), aim(.51,.75,.58,.25,.625)],
    finish: ['摆正窗线', '停在屋内，检查窗框两条竖边，等待窗帘自然摆动。'],
    pitfall: '门框前临时改曝光会让暗部闪白，先按落幅亮度固定参数。',
    editingTip: '让 AI 把门锁声放在遮挡最深的一帧，与上一个关门镜头对切。', relatedChapterIds: ['ch-02','ch-06'],
  }),
  shot({
    id: 'in-depth-push', categoryId: 'indoor', title: '空间纵深中轴慢推',
    summary: '顺着地砖缝向消失点推进，让走廊两侧均匀展开。',
    difficulty: '新手', aiRole: '开场建置', tags: ['中轴线', '走廊', '对称', '室内建筑'],
    params: setup(wide, 25, 400, 4100, 0, 'locked', '慢', false, 'HLG'),
    scene: ['正对廊道尽头，沿地砖中缝直进。', '腰上 110cm', [
      actor('landmark','尽头',.5,.25), actor('obstacle','左墙',.26,.53,90), actor('obstacle','右墙',.74,.53,90),
    ]],
    start: ['对称构图', '把门楣中心对齐网格中线，比较左右墙面宽度，锁定云台。', aim(.5,.86,.5,.25,.55)],
    move: [6, '沿地缝滑行', '双手夹紧手柄，沿同一条砖缝走六小步，视线守住尽头门把手。', aim(.5,.46,.5,.25,.55)],
    finish: ['稳稳收脚', '最后一步缩短一半，停在两侧墙角对称的位置。'],
    pitfall: '机身轻微偏航就会破坏对称，起幅时同时检查天花和地面的中线。',
    editingTip: '让 AI 将 HLG 素材统一映射到交付色彩空间后，再和下一镜的对称门洞匹配切换。', relatedChapterIds: ['ch-02','ch-03'],
  }),
  shot({
    id: 'in-object-wipe', categoryId: 'indoor', title: '实体遮挡瞬移转场',
    summary: '贴着深色柜侧横移，让两个房间在全黑的一拍接起来。',
    difficulty: '进阶', aiRole: '无痕转场', tags: ['擦镜', '黑场', '场景切换'],
    params: setup(wide, 50, 400, 4000, 0, 'tilt-locked', '默认', false, 'Normal'),
    scene: ['从左向右掠过近处柜体，第二个房间复刻同方向动作。', '胸口 125cm', [
      actor('landmark','客厅',.25,.3), actor('obstacle','柜侧',.5,.7), actor('landmark','卧室',.75,.3),
    ]],
    start: ['记下速度', '从柜子左侧起拍，锁焦房间深处，先拍清家具布局。', aim(.22,.81,.22,.3,.625)],
    move: [2, '贴近遮满', '向右移半步，让深色柜侧完全挡住画面，留几帧纯色。', aim(.5,.81,.5,.3,.625)],
    beat: [2, '异地同向滑出', '换房间从相似柜侧后起拍，同高度同速度向右移，露出新空间。', aim(.78,.81,.78,.3,.625)],
    finish: ['守住新场景', '离开遮挡后锁住构图，给每条原片的遮挡端也补足两秒。'],
    pitfall: '两次横移方向相反会让画面弹回去，开拍前都念一遍“向右”。',
    editingTip: '让 AI 在两段最暗帧之间硬切，微调第二段速度，使两条柜边划过画面的用时一致。', relatedChapterIds: ['ch-05','ch-06'],
  }),
  shot({
    id: 'mo-240fps-whip', categoryId: 'dynamic', title: '4K/240fps 极速追焦甩拍',
    summary: '在固定站位横摇跟住滑板，把腾空的一瞬拉成长动作。',
    difficulty: '电影级', aiRole: '高光升格', tags: ['运动', '滑板', '高速', '慢动作', '横摇'],
    params: setup(wide, 240, 100, 5600, 3, 'follow', '快', false, 'Normal', 500),
    scene: ['机位在练习区外，原地转腰跟随滑板从左向右经过。', '腰位 90cm · 横摇', [
      { ...actor('vehicle','滑板',.14,.34,0,[.5,.34],[.86,.34]), z: 0, height: 0.06 },
    ], 'static'],
    start: ['预判腾空点', '在明亮日光下选好安全侧位，对起跳区预对焦，先朝来向留空。', aim(.5,.84,.14,.34,.45,-8)],
    move: [1, '转腰追上', '滑板入画就转腰横摇，让板头留在画面左半部，经过起跳点时追平。', aim(.5,.84,.5,.34,.45,-8)],
    beat: [1, '跟过落地', '保持转速跟至落地，再顺势甩向右侧空地。', aim(.5,.84,.86,.34,.45,-8)],
    finish: ['稳住出口', '让滑板离开右边缘，稳住背景，确认落地帧清晰。'],
    pitfall: '室内灯光下高速拍摄容易出现明暗条带，优先在充足自然光下试拍。',
    editingTip: '让 AI 将 240fps 原始帧按 30fps 解读为八倍慢放，若文件已慢放就跳过变速，落地恢复原速。', relatedChapterIds: ['ch-02','ch-06'],
  }),
  shot({
    id: 'mo-low-chase', categoryId: 'dynamic', title: '贴地同速 ActiveTrack 8.0 伴随追踪',
    summary: '与低速遥控车平行移动，让滚动的车轮贴着画面下沿。',
    difficulty: '进阶', aiRole: '叙事跟拍', tags: ['追车', '遥控车', '低机位', '跟踪'],
    params: setup(wide, 60, 100, 5600, 4, 'follow', '快', true),
    scene: ['在封闭平地分两条线走，机位落后车身半步。', '贴地 20cm', [
      { ...actor('vehicle','小车',.26,.35,0,[.85,.35]), z: 0, height: 0.12 },
    ]],
    start: ['试框车身', '设定步行速度，框选车身试跟一遍，若无法识别就手动保持车头位置。', aim(.14,.72,.26,.35,.1,-2)],
    move: [5, '平行跟轮', '与车道隔一米，手臂下垂并屈膝前行，车头前方留三分之一空间。', aim(.73,.72,.85,.35,.1,-2)],
    finish: ['同步收速', '约定标线处一起减速，等车轮完全停下。'],
    pitfall: '低位盯屏容易偏入车道，先划出两条平行线并安排同伴观察。',
    editingTip: '让 AI 追踪轮毂中心，接下一镜旋转物体时对齐圆心和转动方向。', relatedChapterIds: ['ch-04','ch-07'],
  }),
  shot({
    id: 'st-tabletop-orbit', categoryId: 'static', title: '60mm 美食与产品桌面环绕',
    summary: '贴近桌面绕过一道侧光，让杯沿高光从左滑到右。',
    difficulty: '进阶', aiRole: '情绪特写', tags: ['美食', '产品', '静物', '轨道', '贴地'],
    params: setup(tele, 25, 200, 5000, 0, 'follow', '慢'),
    scene: ['围绕杯子走等距短弧，柔光从侧后方进入。', '桌面上 8cm', [
      { ...actor('object','杯子',.5,.39), z: 0.375, height: 0.09 }, actor('light','柔光',.75,.25),
    ], 'smooth'],
    start: ['查最近焦点', '距杯子约一米，在杯沿高度点按杯标对焦，确认细字清楚。', aim(.28,.6,.5,.39,.415,-2)],
    move: [5, '沿杯沿走弧', '前臂轻撑桌面，沿等距弧线从左滑向右，让杯标始终落在画心。', aim(.72,.6,.5,.39,.415,-2), aim(.5,.82,.5,.39,.415,-2)],
    finish: ['等高光离开', '等亮边滑离杯标，停住让文字完整可读。'],
    pitfall: '近拍景深浅，直线横移会改变物距，先用细绳量出等距弧线。',
    editingTip: '让 AI 标记亮边经过杯口的帧，匹配切到同方向流下的饮料特写。', relatedChapterIds: ['ch-03','ch-05'],
  }),
  shot({
    id: 'st-overhead-push', categoryId: 'static', title: '静物俯拍旋转推入',
    summary: '俯拍压近唱片，让封面线条缓慢旋入正位。',
    difficulty: '进阶', aiRole: '节奏卡点', tags: ['顶拍', '旋转', '平铺', '静物'],
    params: setup(wide, 50, 400, 5000, 0, 'fpv', '慢', false, 'Normal'),
    scene: ['从桌边斜上方向圆心靠拢，同时降低高度并轻转机身。', '桌上 75→40cm · 俯拍', [
      { ...actor('object','唱片',.5,.4), z: 0.375, height: 0.01 }, actor('light','侧光',.21,.27),
    ]],
    start: ['对准圆心', '套牢腕带，镜头朝下，唱片圆心对准网格中心，封面先斜约 20°。', aim(.5,.73,.5,.4,.75,-59,20)],
    move: [4, '降低并旋正', '向桌心探近，同时降低约 35 厘米，缓慢转腕让封面边缘接近平行。', aim(.5,.55,.5,.4,.575,-70,0)],
    finish: ['把边线摆平', '盯住圆心，等封面与画框平行后保持高度。'],
    pitfall: '手臂投影容易扫过封面，把柔光移到侧面并在终点检查阴影。',
    editingTip: '让 AI 在封面摆正的一帧卡重拍，按圆心位置接下一镜盘子或车轮。', relatedChapterIds: ['ch-01','ch-06'],
  }),

  shot({
    id: 'cr-wkw-slow', categoryId: 'creative', title: '电影慢门 · 王家卫抽帧氛围',
    summary: '霓虹下跟着主角缓慢漂移，让匆忙路人和灯带拖出一层重影。',
    difficulty: '进阶', aiRole: '情绪特写', tags: ['慢门','王家卫','抽帧','夜景','拖影'],
    params: setup(wide, 24, 400, 3600, 0, 'follow', '慢', false, 'Normal', 12),
    scene: ['在人行道内侧跟着主角小幅横移，路灯从背后掠过。', '胸口 125cm · 微仰', [
      actor('person','主角',.34,.44,0,[.59,.44]), actor('light','霓虹',.73,.25),
      actor('person','路人',.79,.32,180,[.18,.32]),
    ], 'smooth'],
    start: ['选一块侧光', '普通视频设为 24fps，手动快门 1/12s。对亮招牌测光，让主角侧脸接住一束光。', aim(.29,.83,.34,.44,.625,5)],
    move: [5, '随肩膀漂移', '主角慢步往前走，你跟着肩线平移半步，保持脸的位置，任路人在背后穿行。', aim(.54,.82,.59,.44,.625,5), aim(.41,.79,.46,.44,.61,6)],
    finish: ['停在回眸', '主角回头后停住，稳住双肘，让最后一条灯影滑出画面。'],
    pitfall: '慢门会把眨眼和手抖一起拖长。先拍两秒回看眼睛，必要时降低走速。',
    editingTip: '让 AI 每两帧选一帧，各重复两次放回 24fps 时间线，做出 12fps 抽帧感。关掉补帧，暗部偏青，灯光偏琥珀。', relatedChapterIds: ['ch-08','ch-06'],
  }),
  shot({
    id: 'cr-spin-blur', categoryId: 'creative', title: '超级旋焦 · 1/12s 慢门自转',
    summary: '腰前仰拍自己，人与镜头一起转一圈，脸相对清晰，身后灯光旋成圆弧。',
    difficulty: '电影级', aiRole: '节奏卡点', tags: ['超级旋焦','慢门','自转','自拍','旋涡'],
    params: setup(wide, 24, 200, 3800, 0, 'locked', '慢', false, 'Normal', 12),
    scene: ['镜头始终朝向自己，双手和上身同步绕身体中轴转一整圈。', '腰前 84cm · 仰 32°', [
      actor('person','自己',.5,.5,90), actor('light','灯带',.81,.23),
    ], 'smooth'],
    start: ['腰前反打', '在空旷平地把广角镜头朝自己，双手伸到腰前，仰起 32° 收入上半身和脸。设 24fps、1/12s。', aim(.5,.82,.5,.5,.42,32)],
    move: [3, '人机同步转半圈', '保持手臂长度和仰角，碎步原地转过 180°。盯住屏幕，确保镜头跟着身体转，鼻尖不离画心。', aim(.5,.18,.5,.5,.42,32),
      aim(.366,.726,.5,.5,.42,32), aim(.31,.5,.5,.5,.42,32), aim(.366,.274,.5,.5,.42,32)],
    beat: [3, '匀速转回原位', '保持腰高手位和脸到镜头的距离，转完余下半圈，回到第一盏灯前减速。', aim(.5,.82,.5,.5,.42,32),
      aim(.634,.274,.5,.5,.42,32), aim(.69,.5,.5,.5,.42,32), aim(.634,.726,.5,.5,.42,32)],
    finish: ['稳住眼神', '双脚站定再收手，等背景拖影完全消失。'],
    pitfall: '全锁定会保持世界朝向。先试转，若镜头留在原方向，松开锁定改用快速跟随，让镜头始终朝脸。',
    editingTip: '让 AI 按双眼轻微稳像，保留灯带的径向拖影，在转回相同灯位时接下一条自拍。', relatedChapterIds: ['ch-08'],
  }),
  shot({
    id: 'cr-inception-push', categoryId: 'creative', title: '盗梦空间 · 旋转前推',
    summary: '沿走廊中线推进，画框绕消失点转过 180°，天花板落到脚下。',
    difficulty: '进阶', aiRole: '无痕转场', tags: ['盗梦空间','SpinShot','旋转','前推','FPV'],
    params: setup(wide, 60, 100, 5200, 3, 'fpv', '慢', false, 'Normal'),
    scene: ['沿中轴直进，保持消失点固定，取景框从正立滚转至倒置。', '胸高 · 滚转 0→180°', [
      actor('obstacle','左墙',.25,.5,90), actor('obstacle','右墙',.75,.5,90), actor('landmark','出口',.5,.16),
    ]],
    start: ['找对称线', '选笔直空廊，用广角对齐顶灯和地砖中缝，先试一次 SpinShot 180° 旋转。', aim(.5,.9,.5,.16,.62)],
    move: [3, '直推到侧立', '起步后触发旋转，保持双肘等高。画框转过 90° 时正好走到半程。', aim(.5,.65,.5,.16,.62,0,90)],
    beat: [3, '推至倒置', '继续朝出口匀速推，始终让廊道尽头压住中心点，滚转到 180° 时停步。', aim(.5,.4,.5,.16,.62,0,180)],
    finish: ['保留倒幅', '保持倒置画面两秒，停止录制后再回中。'],
    pitfall: '转动时低头会让消失点绕圈。先在固定站位试转，再加入脚步。',
    editingTip: '让 AI 按门框线条对齐两段素材，在画框侧立时切入另一条走廊，沿原方向继续旋转。', relatedChapterIds: ['ch-08','ch-04'],
  }),
  shot({
    id: 'cr-inception-pull', categoryId: 'creative', title: '盗梦空间 · 旋转后拉',
    summary: '从主角胸像向后拉远，人物留在中心，周围建筑逐渐倒悬。',
    difficulty: '电影级', aiRole: '高光升格', tags: ['盗梦空间','SpinShot','后拉','倒置','FPV'],
    params: setup(wide, 60, 100, 5600, 4, 'fpv', '慢', false, 'Normal'),
    scene: ['镜头始终朝向主角，边退边滚转半圈，露出两侧楼群。', '肩高 · 滚转 0→180°', [
      actor('person','主角',.5,.22,90), actor('landmark','高楼',.23,.28), actor('landmark','塔楼',.77,.28),
    ]],
    start: ['锁住人物中线', '在平地标好退路，请同伴引导。用广角框住胸像，把鼻尖对齐中心竖线。', aim(.5,.4,.5,.22,.68)],
    move: [3, '开转后撤', '启动 SpinShot 180°，小步沿标线退，画面侧立时让双肩刚好完整入画。', aim(.5,.65,.5,.22,.68,0,90)],
    beat: [3, '拉开环境', '保持速度退到终点，转完后半圈，让楼群在人物两侧倒挂。', aim(.5,.9,.5,.22,.68,0,180)],
    finish: ['倒幅停住', '停步后保持倒置，让主角向镜头走一步再收机。'],
    pitfall: '独自拍摄时很难同时看屏幕和退路。改拍正向推进，人物保持静止，后期倒放。',
    editingTip: '让 AI 在人物全身出现时减至半速，按倒置天际线匹配下一镜水面倒影。', relatedChapterIds: ['ch-08','ch-06'],
  }),
  shot({
    id: 'cr-timelapse-static', categoryId: 'creative', title: '静态延时 · 车流光轨与云海',
    summary: '固定高位脚架，每 2 秒采一帧，暮色里的车灯和云层沿不同方向流动。',
    difficulty: '新手', aiRole: '开场建置', tags: ['延时','Timelapse','车流','光轨','云海','慢门'],
    params: setup(wide, 25, 100, 4800, 5, 'locked', '慢', false, 'Normal', 4),
    scene: ['脚架固定俯向弯道，演练按成片时间播放。', '脚架 156cm · 俯 22°', [
      actor('vehicle','车流',.15,.44,0,[.82,.44]), actor('landmark','楼群',.69,.21),
    ], 'static'],
    start: ['锁定高光', '脚架放在观景台内侧，镜头俯 22°。设静态延时、间隔 2 秒、快门 1/4s，按亮度加减 ND。', aim(.5,.85,.5,.44,.78,-22)],
    move: [8, '连续采满 300 帧', '全程不碰脚架，录约 10 分钟。按 25fps 得到 12 秒，前后各留 2 秒，中间 8 秒看光轨和云层。', aim(.5,.85,.5,.44,.78,-22)],
    finish: ['等车灯出画', '等最后一组车灯离开转弯处，确认素材保存后再收脚架。'],
    pitfall: '入夜后 ND 过强会让路面丢失细节。先回看一帧，按灯牌和路面的亮度调整。',
    editingTip: '让 AI 先去闪烁，再用少量相邻帧叠亮延长车轨，保留楼群边缘和云层纹理。', relatedChapterIds: ['ch-08'],
  }),
  shot({
    id: 'cr-hyperlapse-walk', categoryId: 'creative', title: '大范围步行移动延时',
    summary: '沿广场中轴匀速走向高塔，让塔尖钉在网格交点，街景向两侧展开。',
    difficulty: '进阶', aiRole: '开场建置', tags: ['延时','Hyperlapse','步行','地标','塔尖'],
    params: setup(wide, 25, 100, 5600, 4, 'tilt-locked', '慢', false, 'Normal'),
    scene: ['从广场远端直走向塔尖，演练按成片时间播放。', '胸高 130cm · 微仰', [
      actor('landmark','塔尖',.5,.14), actor('obstacle','花坛',.24,.57,90),
    ]],
    start: ['定一个参照点', '在平直步道上开启 Hyperlapse，选 25fps 和合适的加速倍数，俯仰锁定，把塔尖压在上方网格交点。', aim(.5,.92,.5,.14,.65,7)],
    move: [8, '沿中线匀速走', '小步走直线，每隔几步核对塔尖。若改用逐帧采集，每 1–2 秒拍一帧，保持相同步幅。', aim(.5,.38,.5,.14,.65,7)],
    finish: ['向前多走一段', '越过预定终点再走几步，给成片留出两秒稳定尾幅。'],
    pitfall: '塔尖快出画就提前结束。临时大幅抬腕会让整条街在成片里跳动。',
    editingTip: '让 AI 追踪塔尖做位置稳定，再裁掉四周空边，按脚步节奏接地标近景。', relatedChapterIds: ['ch-08'],
  }),
  shot({
    id: 'cr-hyperlapse-orbit', categoryId: 'creative', title: '地标环绕移动延时',
    summary: '沿等距弧线走过 120°，把地标留在中央，让背景建筑快速换位。',
    difficulty: '电影级', aiRole: '无痕转场', tags: ['延时','Hyperlapse','环绕','地标','弧线'],
    params: setup(wide, 25, 100, 5600, 4, 'follow', '慢', false, 'Normal'),
    scene: ['沿广场等距弧线绕过地标，演练按成片时间播放。', '肩高 140cm · 弧线 120°', [
      actor('landmark','纪念塔',.5,.41),
    ], 'smooth'],
    start: ['沿地砖定半径', '先沿广场弧形砖缝走一遍，选塔身标志对准画心。Hyperlapse 设 25fps，按路线长度选倍速。', aim(.266,.637,.5,.41,.7,4)],
    move: [8, '每步都朝圆心', '沿弧线侧步走过 120°，小幅转腰把标志压回中心。逐帧拍摄时每 2 秒采一帧，每帧走同样距离。', aim(.734,.637,.5,.41,.7,4),
      aim(.365,.804,.5,.41,.7,4), aim(.5,.865,.5,.41,.7,4), aim(.635,.804,.5,.41,.7,4)],
    finish: ['对齐塔身', '走到最后一段弧线时守住半径，等背景空出一侧再停。'],
    pitfall: '抄近路走弦线会让塔身忽大忽小，拍前先量好几个等距点。',
    editingTip: '让 AI 用塔顶和塔基两点稳定位置与倾角，在背景掠过竖线时切换到另一座地标。', relatedChapterIds: ['ch-08','ch-06'],
  }),
  shot({
    id: 'cr-fpv-dive', categoryId: 'creative', title: 'FPV 伪穿越机贴地掠飞',
    summary: '从眼高压到离地 28cm，沿弯道反向压腕，模拟俯冲后贴地出弯。',
    difficulty: '电影级', aiRole: '高光升格', tags: ['FPV','俯冲','穿越机','贴地','侧倾'],
    params: setup(wide, 60, 100, 5600, 4, 'fpv', '快', false, 'Normal'),
    scene: ['沿空旷小径下降，经过弯心时从左倾转为右倾。', '150→28cm · 左倾转右倾', [
      { ...actor('obstacle','矮墙',.23,.5,90), height: .32 }, actor('landmark','出口',.73,.15),
    ], 'smooth'],
    start: ['高位左倾', '先清空路线，系好腕带。眼高起幅，镜头俯向弯心，向左侧倾约 24°。', aim(.43,.88,.37,.49,.75,-30,-24)],
    move: [3, '屈膝俯冲', '沿弧线向前迈步，弯膝把机器降到腰下，经过弯心时把画面带回水平。', aim(.39,.55,.63,.22,.38,-18,0), aim(.38,.72,.42,.48,.61,-27,-14)],
    beat: [2, '右压出弯', '镜头降到 28cm，抬平光轴并右倾 22°，让近处地砖贴着下沿掠过。', aim(.63,.31,.73,.15,.14,0,22), aim(.5,.41,.73,.15,.2,-6,15)],
    finish: ['低位滑停', '保持出弯角度和离地高度，靠缩短步幅停住。'],
    pitfall: '低位看屏幕容易忽略路面，先空手排练，全程用步行速度完成。',
    editingTip: '让 AI 在下降段加速，接近地面时切到半速，保留出弯侧倾，关闭自动水平校正。', relatedChapterIds: ['ch-08','ch-04'],
  }),
  shot({
    id: 'cr-mirror-flip', categoryId: 'creative', title: '水面倒影 180° 翻转揭示',
    summary: '从倒置的水中天际线抬升，越过水边时翻正画面，接住真实楼群。',
    difficulty: '电影级', aiRole: '无痕转场', tags: ['倒影','水面','翻转','旋转','天际线'],
    params: setup(wide, 50, 100, 5200, 4, 'fpv', '慢', false, 'Normal'),
    scene: ['在水洼旁的干地上低位取倒影，边升边翻正，最后仰看天际线。', '16→130cm · 翻转 180°', [
      { ...actor('object','倒影',.48,.64), z: 0, height: .01 }, actor('landmark','楼群',.55,.21),
    ]],
    start: ['倒置看水面', '站在干地，镜头离地 16cm，俯 35°。先让取景框倒置，使水里的楼群正立。', aim(.48,.87,.48,.64,.08,-35,180)],
    move: [3, '沿水边抬升', '双脚不动，缓缓伸膝。抬过水边时转过 90°，让反光占满画面。', aim(.48,.87,.52,.43,.35,-12,90)],
    beat: [3, '翻正接实景', '继续抬到 130cm，转完剩下的 90°，镜头微仰 10° 对齐真实楼顶。', aim(.48,.87,.55,.21,.65,10)],
    finish: ['留住楼顶', '等水平线稳定，保留两秒完整天际线。'],
    pitfall: '镜头始终留在干地上方。若滚转不够平稳，实拍只做抬升，后期补足旋转。',
    editingTip: '让 AI 在水边最亮的几帧对齐倒影与楼顶，补偿滚转角度，避免重复翻转。', relatedChapterIds: ['ch-08','ch-06'],
  }),
  shot({
    id: 'cr-gap-flythrough', categoryId: 'creative', title: '穿框钻缝一镜到底',
    summary: '沿低位中轴穿过近处空框，越过边缘后抬升，让远景一下铺开。',
    difficulty: '进阶', aiRole: '开场建置', tags: ['穿框','钻缝','穿越','一镜到底','揭示'],
    params: setup(wide, 60, 100, 5600, 4, 'locked', '慢', false, 'Normal'),
    scene: ['镜头从宽框中央穿过，越过两侧立柱后平稳升起。', '穿框 60cm → 升至 144cm', [
      actor('obstacle','左框',.33,.59), actor('obstacle','右框',.67,.59), actor('landmark','远山',.5,.15),
    ], 'smooth'],
    start: ['先量净空', '选平地上的宽空框，确认手和云台两侧都有余量。按远景锁曝光，全锁定，降至 60cm。', aim(.5,.9,.5,.15,.3)],
    move: [3, '水平穿框', '双手沿中轴匀速前送，远山不离画心。等手柄也完全越过边缘再升高。', aim(.5,.48,.5,.15,.3), aim(.5,.62,.5,.15,.3)],
    beat: [3, '出框抬升', '继续前送并伸膝，把镜头抬至 144cm，保持光轴水平，让近框完全退出。', aim(.5,.29,.5,.15,.72), aim(.5,.38,.5,.15,.5)],
    finish: ['停在全景', '放慢最后半步，保留开阔远景和两秒环境声。'],
    pitfall: '避开临空护栏和活动窗扇。空间太窄时用两个近景物搭出宽框。',
    editingTip: '让 AI 在暗边掠过时短暂加速，出框后恢复原速，提前半秒引入远处的环境声。', relatedChapterIds: ['ch-08','ch-04'],
  }),
  shot({
    id: 'ct-fireworks-silhouette', categoryId: 'new-year', title: '烟花盛放 · 人群剪影低仰升格',
    summary: '用 10-bit Log 压低 ISO 保住烟花色彩不死白，以低位人群背影作前景，后期套 LUT 出大片。',
    difficulty: '新手', aiRole: '高光升格', tags: ['烟花', '跨年', '新年', '春节', '夜景', '仰拍'],
    params: setup(wide, 60, 400, 4200, 0, 'tilt-locked', '慢', false, 'D-Log 2'),
    scene: ['从人群背影后低位起步，随烟花升空缓推并平稳仰拍至 34°。', '低 85cm · 仰 12°→34°', [
      actor('person', '观众左', .32, .56, 270), actor('person', '观众右', .68, .58, 270),
      { ...actor('light', '烟花', .5, .16), z: .86, height: .12 },
    ]],
    start: ['Log + 低 ISO 防死白', '切手动 M 档，开 10-bit Log、ISO 压在 200–400、快门 1/120s，下方留三分之一人群剪影。', aim(.5,.88,.5,.16,.425,12)],
    move: [4, '随弹道缓推抬升', '俯仰锁定下听到升空呼啸声再轻微前移，同时平滑抬升镜头、摇杆微仰跟住花芯。', aim(.5,.74,.5,.16,.55,24)],
    beat: [3, '盛放仰拍定格', '烟花炸开瞬间抬至仰角 34°，下方保留观众举手剪影作比例参照，让画面更有电影纵深。', aim(.5,.68,.5,.16,.64,34)],
    finish: ['等火星散尽', '稳持 2 秒收住余烬飘落和烟花轰鸣声，方便后期套 LUT 做升格与音效衔接。'],
    pitfall: '自动曝光在黑夜会猛拉 ISO 让烟花死白；用 Log 拍夜景别死拉纯黑夜空，后期套官方 LUT 后微压黑位最干净。',
    editingTip: '先套大疆官方 Rec.709 还原 LUT + 轻微压暗阴影，再按烟花炸响声在炸开前 0.3 秒降速至 40% 慢放。', relatedChapterIds: ['ch-02','ch-07'],
  }),
  shot({
    id: 'p1-snowfall-slowmo', categoryId: 'new-year', title: '飘雪逆光 · 慢镜氛围回头',
    summary: '中焦压缩飘雪密度，借侧逆光点亮雪花颗粒，把一次回眸放慢成偶像剧名场面。',
    difficulty: '新手', aiRole: '高光升格', tags: ['飘雪', '跨年', '新年', '慢动作', '逆光', '人像'],
    params: setup(tele, 60, 800, 4600, 0, 'tilt-locked', '慢', true, 'Normal'),
    scene: ['主角背靠商场暖色射灯侧逆光站立，镜头沿浅弧缓步侧推。', '平视 145cm', [
      actor('person', '主角', .5, .34, 110), actor('light', '逆光灯', .76, .18),
      { ...actor('light', '雪光', .3, .22), z: .74, height: .1 },
    ], 'smooth'],
    start: ['找侧逆光', '让主角背靠商场射灯或路灯，框住半身并锁好肤色曝光，让飘雪在暗背景前发光。', aim(.32,.8,.5,.34,.725,2)],
    move: [4, '沿弧缓推', '俯仰锁定、双肘夹紧，沿浅弧小步向右侧轻推，用中焦自然压缩雪花密度。', aim(.52,.64,.5,.34,.725,2), aim(.41,.73,.5,.34,.725,2)],
    beat: [2, '抓回眸接雪', '最后一步减速，提示主角仰头接雪或缓步回眸，用 60fps 留足 2.5 倍慢放空间。', aim(.58,.58,.5,.34,.725,3)],
    finish: ['定格落雪', '稳停 2 秒让前景雪花继续飘过画面，切忌刚回头就收机。'],
    pitfall: '标准版 4K 慢动作不支持 2× 裁切，中焦拍飘雪用 4K 60fps 后期降速 40% 最稳；且 4P 仅 1× 广角支持 Log，中焦保持 Normal。',
    editingTip: '让 AI 在回眸眼神落定的前 1 秒起降至 40% 慢放；若改用 1× 广角贴近拍飘雪，可开 D-Log 后期套还原 LUT 提质感。', relatedChapterIds: ['ch-03','ch-07'],
  }),
  shot({
    id: 'p3-countdown-rise', categoryId: 'new-year', title: '跨年倒计时 · 人海举顶升镜',
    summary: '用 10-bit Log 兜住大屏高光与人群暗部，穿肩缝前推再垂直举顶，一口气收齐倒计时与欢呼。',
    difficulty: '进阶', aiRole: '开场建置', tags: ['跨年', '新年', '倒计时', '人群', '升镜', '节日'],
    params: setup(wide, 60, 800, 4400, 0, 'locked', '慢', false, 'D-Log 2'),
    scene: ['穿过前景人群肩缝，倒数归零时垂直举高至头顶带出大屏全景。', '肩高 135cm → 举顶 192cm', [
      actor('landmark', '大屏', .5, .15), actor('person', '前景左', .31, .52, 270),
      actor('person', '前景右', .69, .52, 270), actor('light', '彩灯', .79, .22),
    ]],
    start: ['对准大屏锁曝光', '倒数前 15 秒开 Log 对大屏高光点测锁定，系紧腕带，在肩高处框住前方缝隙。', aim(.5,.86,.5,.15,.675,4)],
    move: [4, '穿肩缝前推', '全锁定保持画面水平，从两位前景肩膀中间平稳前推两小步，拉近现场沉浸感。', aim(.5,.62,.5,.15,.675,6)],
    beat: [3, '归零举顶升镜', '喊到 3-2-1 时双臂顺直稳抬至 192cm 过头顶，一口气揭开大屏倒计时与漫天彩带。', aim(.5,.56,.5,.15,.96,12)],
    finish: ['收住全场欢呼', '高举停稳 2 秒以上，完整录下零点欢呼、音乐爆发与挥手浪潮。'],
    pitfall: '别开自动曝光，否则大屏突然全亮会把人群压成死黑；后期套官方还原 LUT 后勿强拉纯黑暗部防噪点。',
    editingTip: '先套官方 Rec.709 LUT 还原色彩，再让 AI 以倒数“1”和欢呼声波峰作重拍切点，举顶瞬间接 50% 慢放。', relatedChapterIds: ['ch-02','ch-05'],
  }),
]
