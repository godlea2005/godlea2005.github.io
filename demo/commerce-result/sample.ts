import type { CommerceResult } from '../../src/commerce/types'
import type { CommerceResultContext } from '../../src/commerce/commerceRunMachine'

const frameTopics: Array<[string, string, string, string]> = [
  ['第一眼识别产品', '正面 45° 展示产品全貌，浅灰台面留白，橙色卡扣作为视觉焦点。', 'Контейнер для риса и круп', '米和杂粮收纳桶'],
  ['展示容量信息', '产品与装有谷物的小碗并排，容量文案保留「最多」限定。', 'Вместимость до 5 кг', '容量最多 5 公斤'],
  ['看得见剩余量', '近拍透明视窗，正面亮度均匀，保留内部谷物的真实纹理。', 'Уровень крупы видно сразу', '余量一眼可见'],
  ['按压开盖', '手部仅示意按压位置，产品轮廓与卡扣保持真实。', 'Открывается нажатием', '按压即可打开'],
  ['盖体细节', '在白底近景中对比盖体与桶身，不添加未经确认的密封结构。', 'Детали крышки', '顶盖细节'],
  ['取用示范', '在光线自然的厨房台面展示取用，不改变桶口尺寸。', 'Удобно брать крупу', '日常取用方便'],
  ['厨台收纳', '浅木色与雾白色厨房搭配，让产品有明确的尺寸参照。', 'Порядок на кухне', '厨房井井有条'],
  ['米与杂粮', '用三种谷物做环境点缀，画面主体仍然是收纳桶。', 'Для риса и круп', '适用于米和杂粮'],
  ['外观细节', '保留圆角、透明视窗和橙色卡扣，在白底呈现正视与侧视。', 'Форма и детали', '外形与细节'],
  ['使用提示', '以简洁步骤表示开盖、取用和关盖，不增加未证实功能。', 'Как пользоваться', '使用方法'],
  ['尺寸与空间', '按真实产品资料预留尺寸标注位置，不生成虚构数字。', 'Размеры контейнера', '收纳桶尺寸'],
  ['购买前核对', '用四宫格重申可见结构，旁边留空给已确认的参数。', 'Проверьте характеристики', '请核对商品规格'],
]

export const sampleResult: CommerceResult = {
  productSummary: '一款用于米和杂粮的白色方形收纳桶。参考图中可以看到橙色按压式卡扣、正面纵向透明余量视窗和圆角桶身。图中俄文标注容量最多 5 公斤，尚未提供对应测试标准与实际尺寸；不应把画面宣传当作已证实性能。'.repeat(3),
  facts: [
    { label: '桶身结构', value: '白色圆角方形桶身，正面带透明余量视窗与橙色卡扣。', confidence: 'confirmed' },
    { label: '容量文案', value: '图中标注「Вместимость до 5 кг」；实际装量受谷物种类影响。', confidence: 'confirmed' },
    { label: '场景', value: '适合明亮厨房的台面收纳和取用。', confidence: 'inferred' },
    { label: '密封性能', value: '缺少结构剖视或检测资料，暂不作为宣传保证。', confidence: 'needs-confirmation' },
  ],
  audiences: [
    { segment: '家庭厨房用户', motivation: '用统一容器替代原包装，减少台面凌乱。' },
    { segment: '移动端比价买家', motivation: '希望不放大图片也能看清产品、用法和容量。' },
  ],
  sellingPoints: [
    { rank: 1, point: '透明视窗，一眼看余量', reason: '具体的可见结构，比抽象的性能承诺更容易表达。', confidence: 'confirmed' },
    { rank: 2, point: '橙色卡扣与按压开盖', reason: '用醒目的颜色和手部示意解释操作。', confidence: 'confirmed' },
    { rank: 3, point: '容量最多 5 公斤', reason: '保留俄文「до」限定，不能省略为固定装量。', confidence: 'needs-confirmation' },
  ],
  platformStrategy: {
    overview: 'Wildberries 移动端优先：主图把产品放大到可快速辨认，前两屏依次解释可见余量与按压开盖。俄文文案保持短句，不加未确认的保证词。',
    contentDensity: '一屏一个信息点；主图最多放一条卖点。', tone: '干净、直接，以可验证的结构描述为主。',
    complianceNotes: ['不写未经确认的材质、食品接触等级或防潮承诺。', '俄文投放前请核对本地用词。'],
  },
  heroDirections: [
    { title: '白底清晰款', rationale: '第一眼看清轮廓、透明窗和橙色开盖结构，适合搜索流量首图。', composition: '三分之四正视，产品居中偏左，保留右上标题位。', background: '中性暖白，接地阴影轻且自然。', palette: ['暖白', '雾灰', '橙色'], lighting: '大柔光从左前方进入，照亮透明视窗。', props: [], copyPlacement: '右上留白，标题和数字分两行。', visualFocus: '白色桶身与橙色卡扣。', imagePrompt: '以参考图为唯一产品依据。白色圆角方形米桶，正面透明余量窗，橙色按压卡扣，45° 三分之四正视。暖白摄影棚背景，左前方大面积柔光，柔和接地阴影。保留桶身、盖体比例和卡扣位置，右上方留俄文短标题空间。商业产品摄影，清晰材质细节，主图主体突出。', negativePrompt: '不要重设计产品、改动卡扣或透明窗、生成虚假品牌字样、夸张反光、硬阴影、杂乱道具、未经确认的密封剖视或容量数字。' },
    { title: '按压动作款', rationale: '把操作方法作为首图重点，便于滑动浏览时快速理解。', composition: '中近景，手部指向按压点，保持产品完整。', background: '简洁雾灰摄影棚。', palette: ['雾灰', '暖白', '橙色'], lighting: '侧前柔光。', props: ['手部示意'], copyPlacement: '左上短标题。', visualFocus: '卡扣、按压位置和手部关系。', imagePrompt: '按参考图复现产品，以手指轻按盖体按压位置作为画面动作；雾灰背景，画面简洁，橙色卡扣醒目，镜头清晰对准盖体。', negativePrompt: '不出现多余手指，不改变桶口、开盖机构、视窗和卡扣。不要叠加不可信的功能字样。' },
    { title: '厨房场景款', rationale: '说明产品放在厨房台面里的大小关系和使用语境。', composition: '台面产品特写，背景虚化且不遮挡主体。', background: '浅木色与暖白厨房。', palette: ['浅木', '米白', '橙色'], lighting: '窗边漫射光。', props: ['浅色谷物碗', '木质台面'], copyPlacement: '画面右上留出干净空白。', visualFocus: '透明余量窗和厨房台面关系。', imagePrompt: '现代厨房台面，参考产品居中清晰，旁边少量谷物碗作为比例参照。暖白墙面、浅木台面、窗边柔光，画面干净克制，保留产品真实结构。', negativePrompt: '不要遮住透明视窗，不添加不可验证性能，不拉伸产品，不把道具误画成包装配件。' },
  ],
  detailFrames: frameTopics.map(([purpose, visual, copy, copyTranslation], index) => ({ order: index + 1, purpose, visual, copy, copyTranslation, transition: index === 11 ? '以核对信息结束。' : '保持产品朝向、背景与色调一致，再进入下一屏。' })),
  recommendedCanvas: [
    { usage: '主图样例', ratio: '3:4', pixels: '1200 × 1600', safeZone: '四周留 8%，尺寸仅作演示' },
    { usage: '详情分镜样例', ratio: '3:4', pixels: '1200 × 1600', safeZone: '文案避开上下边缘与平台遮挡区' },
  ],
  fidelityRules: ['保留产品原始轮廓、橙色卡扣与透明视窗比例。', '不要补绘未知的密封结构、品牌或产品参数。'],
  pendingConfirmations: ['确认容量标注及谷物装量差异说明。', '核对桶身材质、真实尺寸与包装清单。', '核对俄文文案和平台投放用语。'],
}

export const sampleProject: CommerceResultContext = { key: 'demo-rice-box', name: '白色米桶 · 商品视觉方案', platform: 'wildberries' }
