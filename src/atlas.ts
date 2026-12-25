import type credits from './credits.json'
export type SceneId = keyof typeof credits

export interface View {
  yaw: number
  pitch: number
  fov: number
  portraitYaw?: number
}

export type Spot = Pick<View, 'yaw' | 'pitch'> & { name: string } & (
  { note: string } | { target: SceneId }
)

export interface Scene {
  id: SceneId
  station: string
  home: View
  spots: Spot[]
}

export interface Place {
  name: string
  english: string
  region: string
  country: string
  city: string
  scenes: Scene[]
}

// 经纬方向以展开图中心为原点，角度向右、向上为正。每处第一站是默认入口。
export const places: Place[] = [
  {
    name: '埃菲尔铁塔', english: 'Eiffel Tower', region: '欧洲', country: '法国', city: '巴黎',
    scenes: [{
      id: 'eiffel', station: '比尔哈凯姆桥',
      home: { yaw: -101, pitch: 9, fov: 49 },
      spots: [
        { yaw: -95.9, pitch: 11.5, name: '铁塔平台', note: '沿着塔身往上看，铁桁架在横向平台处收紧，再向塔尖延伸。从桥上看过去，逆光把层层交错的金属线条勾成了剪影。' },
        { yaw: -76, pitch: -5.4, name: '塞纳河', note: '目光从铁塔移向水面，塔影在河面上碎成一条暗带。把视线往左下方移，还能看见停靠在近岸的船。' },
        { yaw: 58, pitch: 29, name: '桥上高架', note: '转身看看你所在的比尔哈凯姆桥。列柱托起上层轨道，下层的车道和步道贴着河面延伸。' },
      ],
    }],
  },
  {
    name: '克雷斯塔湖', english: 'Crestasee', region: '欧洲', country: '瑞士', city: '弗利姆斯',
    scenes: [{
      id: 'lake', station: '湖西岸',
      home: { yaw: 0, pitch: -3, fov: 63 },
      spots: [
        { yaw: 5, pitch: -8, name: '湖心倒影', note: '先看对岸的针叶林，再把视线略微向下移。平静的湖面把树梢一根根倒映出来，水色由墨绿渐渐过渡到浅蓝。' },
        { yaw: -24, pitch: 21.5, name: '远山岩壁', note: '顺着左侧的林梢往上看，山顶上浅灰色的岩壁露出树海。它的轮廓也出现在了湖水里。' },
        { yaw: 14, pitch: -37, name: '浅水湖底', note: '低头看看近岸的浅水，沉在水下的木头和石块透过水面显露出来。远处山林的倒影一直延伸到这里。' },
      ],
    }],
  },
  {
    name: '森蒂斯峰', english: 'Säntis', region: '欧洲', country: '瑞士', city: '阿尔卑斯山',
    scenes: [{
      id: 'alps', station: '利森格拉特山脊',
      home: { yaw: 22, pitch: 9, fov: 75 },
      spots: [
        { yaw: 30.5, pitch: 24, name: '山顶发射塔', note: '红白相间的塔尖从山脊上探出头来。顺着塔身向下看，山顶建筑的外墙几乎和灰色的岩壁融在一起。' },
        { yaw: 73, pitch: -24, name: '岩隙积雪', note: '顺着岩壁的斜面往下找。积雪藏在山坡的凹槽里，勾勒出山体的起伏。' },
        { yaw: -111, pitch: -14, name: '山间牧野', note: '越过眼前的碎石，绿色的山坡一直延伸到远方。这里最容易看清裸露的山脊和低处草地的分界。' },
      ],
    }],
  },
  {
    name: '美泉宫', english: 'Schönbrunn Palace', region: '欧洲', country: '奥地利', city: '维也纳',
    scenes: [
      {
        id: 'park', station: '大花坛',
        home: { yaw: -3, pitch: 3, fov: 55 },
        spots: [
          { yaw: -1.5, pitch: 11, name: '宫殿南立面', note: '中央楼体向前突出，两侧窗户整齐排开。站在大花坛一端回望，可以用中央拱门找到花园的中轴线。' },
          { yaw: -42, pitch: -6, name: '几何花坛', note: '花带从近处向宫殿延伸，把大片草坪切分成规则图案。转身沿着碎石路，可以望见中轴线另一端的海神喷泉。' },
          { yaw: 173, pitch: -3, name: '前往海神喷泉', target: 'neptune' },
        ],
      },
      {
        id: 'neptune', station: '海神喷泉',
        home: { yaw: -173, pitch: 2, fov: 47 },
        spots: [
          { yaw: -172, pitch: 6.1, name: '海神群雕', note: '沿着水池边缘望向中央，浅色雕像从岩石间升起。两侧树木像帷幕一样围住这组喷泉。' },
          { yaw: -163, pitch: -7, name: '花园步道', note: '碎石路沿花坛向两侧展开，从这里转身，就能看到宫殿正对着喷泉。' },
          { yaw: 1, pitch: -3, name: '返回大花坛', target: 'park' },
        ],
      },
    ],
  },
  {
    name: '锡亚高岛', english: 'Siargao Island', region: '亚洲', country: '菲律宾', city: '皮拉尔',
    scenes: [{
      id: 'beach', station: '马格普蓬科海滩',
      home: { yaw: 42, pitch: -2, fov: 58 },
      spots: [
        { yaw: 42.5, pitch: 5.4, name: '海蚀孤岩', note: '远看这块岩石像是浮在海面上。放大看，深色的岩体下方露出一线细窄的礁盘。' },
        { yaw: 11, pitch: -2.5, name: '潮间带', note: '从白沙向海面望去，礁石之间一道道浅水洼映着云。水位不同，露出的礁盘轮廓也会变化。' },
        { yaw: 134, pitch: 20, name: '海边椰林', note: '离开海面的方向，抬头看看沙滩边的椰树。树冠聚在一起，给林下几间小屋遮住了阳光。' },
      ],
    }],
  },
  {
    name: '圣帕特里克大教堂', english: 'St. Patrick’s Basilica', region: '北美洲', country: '加拿大', city: '蒙特利尔',
    scenes: [{
      id: 'pat', station: '祭坛前厅',
      home: { yaw: -1, pitch: 18, fov: 77 },
      spots: [
        { yaw: -2.4, pitch: 13, name: '主祭坛', note: '从黑白相间的地砖向前看，木质围栏后是几级台阶。层层向上的尖拱把目光引向祭坛顶部。' },
        { yaw: 21.5, pitch: 27, name: '彩绘玻璃', note: '两侧的高窗把日光染成蓝绿和金黄。放大看看，窗框上部的小圆花窗与穹顶的图案彼此呼应。' },
        { yaw: 0, pitch: 70, name: '穹顶装饰', note: '仰头沿着金色线条看，各条拱肋从立柱顶端伸出，在天花板中央汇合。' },
      ],
    }],
  },
  {
    name: '罗德斯纪念堂', english: 'Rhodes Memorial', region: '非洲', country: '南非', city: '开普敦',
    scenes: [{
      id: 'rhodes', station: '纪念堂石阶',
      home: { yaw: -59, pitch: 8, fov: 65 },
      spots: [
        { yaw: -74, pitch: 15, name: '石柱长廊', note: '沿着宽阔的台阶望向上方，厚重的石柱与背后的山林形成鲜明对比。左右两排柱廊向中央的暗处收拢。' },
        { yaw: -18, pitch: 10, name: '石阶旁的狮子', note: '看看石阶两侧的基座，卧狮守在通道边缘。转身沿阶梯向下看，还可以找到更多成对的狮像。' },
        { yaw: 123, pitch: -3, name: '俯瞰开普敦', note: '背向柱廊，视线越过骑马像，城市在山脚下铺开。远处一条起伏的山脊把地平线分成两层。' },
      ],
    }],
  },
  {
    name: '威斯敏斯特宫', english: 'Palace of Westminster', region: '欧洲', country: '英国', city: '伦敦',
    scenes: [{
      id: 'london', station: '威斯敏斯特桥',
      home: { yaw: 68, portraitYaw: 82, pitch: 5, fov: 43 },
      spots: [
        { yaw: 85.3, pitch: 12.7, name: '伊丽莎白塔', note: '从桥上望去，钟面就在尖顶下方。沿着塔身向左看，议会大厦的立面顺着泰晤士河岸展开。' },
        { yaw: 43, pitch: 7, name: '维多利亚塔', note: '宫殿另一端矗立着一座方塔。看看顶部四角的尖塔，与钟楼陡峭的屋顶有什么不同？' },
        { yaw: -163, pitch: 16, name: '伦敦眼', note: '转向桥的另一侧，高大的摩天轮从河岸升起。放大沿着外缘看，一节节观景舱清晰可见。' },
      ],
    }],
  },
]
