// 内容数据：6 层 / 40 张地图 / 200 种敌人 / 100 个 boss / 600 件道具
// 改名字、改数值都在这个文件里完成，不需要动玩法代码。
(function () {
  const R = typeof GameGlobal !== 'undefined' ? GameGlobal : window;
  const G = (R.G = R.G || {});

  const LAYERS = [
    { name: '宿舍区', sub: '第一层', floor: '#6b5a6e', floor2: '#635267', wall: '#a8685c', top: '#3a2438', face: '#8a4f4b', cover: '#d9a066' },
    { name: '工位区', sub: '第二层', floor: '#4f6b78', floor2: '#496471', wall: '#7fa3a0', top: '#1f3340', face: '#5d8183', cover: '#c6d0b8' },
    { name: '行政楼', sub: '第三层', floor: '#7a4a46', floor2: '#72433f', wall: '#d1a679', top: '#3b1e24', face: '#a97a55', cover: '#4e8a6c' },
    { name: '后勤仓储', sub: '第四层', floor: '#77705c', floor2: '#6f6855', wall: '#b0b4a0', top: '#33322c', face: '#858a78', cover: '#b9854a' },
    { name: '地下通道', sub: '第五层', floor: '#3f4d57', floor2: '#394650', wall: '#6d7f7c', top: '#141c24', face: '#4c5d5d', cover: '#59715a' },
    { name: '围墙河岸', sub: '第六层', floor: '#5f7350', floor2: '#586b4a', wall: '#a39a8c', top: '#2c2f2b', face: '#7d766b', cover: '#3f8a4b' }
  ];

  // ---------- 地图 40 ----------
  // [名称, 生成方式, 宽, 高, 谜题, 黑暗度]
  // 生成方式 rooms 房间 / hall 大厅 / crates 货堆 / maze 迷道 / yard 空场 / canal 水道
  // 谜题 key 门禁卡 / code 密码锁 / seq 电闸顺序 / lights 配电盘
  const M = [
    [['八人间走廊', 'rooms', 20, 26, 'key', .35], ['晾衣天台', 'yard', 22, 24, 'key', .4], ['公共澡堂', 'canal', 20, 26, 'seq', .4], ['宿舍食堂', 'hall', 22, 26, 'code', .3], ['楼梯间', 'maze', 21, 25, 'key', .5], ['洗衣房', 'crates', 20, 26, 'lights', .4], ['封窗长廊', 'rooms', 18, 32, 'seq', .5]],
    [['一号机房', 'hall', 24, 28, 'code', .3], ['话务大厅', 'hall', 26, 28, 'seq', .25], ['剧本培训室', 'rooms', 22, 28, 'code', .35], ['设备间', 'maze', 23, 27, 'lights', .5], ['手机墙', 'crates', 22, 28, 'key', .35], ['业绩会议区', 'rooms', 24, 28, 'key', .3], ['服务器冷通道', 'maze', 21, 31, 'lights', .55]],
    [['前台大堂', 'hall', 24, 28, 'key', .25], ['财务室', 'rooms', 24, 30, 'code', .4], ['档案库', 'crates', 24, 30, 'code', .5], ['监控中心', 'rooms', 24, 28, 'lights', .35], ['主管办公层', 'rooms', 26, 30, 'seq', .35], ['空中花园', 'yard', 26, 28, 'key', .4], ['证件保管处', 'maze', 23, 31, 'key', .5]],
    [['冷库', 'crates', 24, 30, 'lights', .45], ['货运站台', 'yard', 26, 30, 'key', .4], ['后厨', 'hall', 24, 28, 'seq', .3], ['发电机房', 'rooms', 24, 30, 'lights', .55], ['车库', 'crates', 28, 30, 'key', .5], ['废料场', 'yard', 28, 30, 'seq', .45], ['物资通道', 'maze', 25, 31, 'code', .5]],
    [['排水主渠', 'canal', 26, 32, 'seq', .65], ['旧防空洞', 'maze', 27, 31, 'key', .7], ['电缆隧道', 'maze', 23, 35, 'lights', .65], ['泵站', 'canal', 26, 30, 'lights', .6], ['禁闭室', 'rooms', 26, 32, 'code', .65], ['塌方矿道', 'crates', 26, 32, 'key', .7]],
    [['内墙缓冲带', 'yard', 28, 32, 'key', .5], ['瞭望塔区', 'yard', 30, 32, 'seq', .45], ['铁丝网迷阵', 'maze', 29, 33, 'code', .5], ['检查站', 'rooms', 28, 32, 'code', .4], ['甘蔗地', 'yard', 30, 34, 'key', .6], ['界河渡口', 'canal', 30, 34, 'lights', .5]]
  ];
  const MAPS = [];
  M.forEach((ls, L) => ls.forEach(m => MAPS.push({ id: MAPS.length, layer: L, name: m[0], style: m[1], w: m[2], h: m[3], puzzle: m[4], dark: m[5] })));

  // ---------- 敌人 200 ----------
  const KINDS = {
    guard: { n: '巡逻', hp: 24, sp: 26, ch: 50, range: 84, fov: 1.05, dmg: 10, d: '沿路巡逻，看见你就追' },
    sentry: { n: '定岗', hp: 28, sp: 0, ch: 46, range: 104, fov: .8, dmg: 11, d: '原地转头，视野远' },
    dog: { n: '嗅探', hp: 16, sp: 32, ch: 63, range: 46, fov: 6.3, dmg: 8, d: '四面都能察觉，跑得快' },
    camera: { n: '探头', hp: 14, sp: 0, ch: 0, range: 100, fov: .75, dmg: 0, m: 1, d: '不会动，拍到你就拉警报' },
    drone: { n: '飞行', hp: 14, sp: 30, ch: 46, range: 40, fov: 6.3, dmg: 6, m: 1, d: '越过墙体，照亮脚下' },
    runner: { n: '追击', hp: 18, sp: 30, ch: 60, range: 76, fov: 1, dmg: 8, d: '速度快，体力薄' },
    heavy: { n: '重装', hp: 52, sp: 20, ch: 38, range: 74, fov: 1, dmg: 18, d: '慢，但一下很疼' },
    shooter: { n: '远程', hp: 20, sp: 24, ch: 36, range: 112, fov: .85, dmg: 9, d: '隔着距离发射捕捉网' },
    caller: { n: '呼叫', hp: 18, sp: 26, ch: 42, range: 88, fov: 1.05, dmg: 6, d: '发现你会叫来附近的人' },
    light: { n: '探照灯', hp: 20, sp: 24, ch: 24, range: 34, fov: 6.3, dmg: 0, m: 1, d: '光圈来回扫，照到就拉警报' }
  };
  const E = [
    '宿管:guard 查房员:guard 楼道哨:sentry 铁门看守:sentry 夜班巡逻:guard 瘦狼狗:dog 楼梯探头:camera 走廊探头:camera 吹哨人:caller 点名员:caller 搜铺员:runner 舍监壮汉:heavy 阳台瞭望:sentry 手电保安:guard 跑腿小弟:runner 老门房:sentry 看门犬:dog',
    '小组长:guard 监听员:sentry 话术督导:guard 业绩催收:runner 工位探头:camera 天花板探头:camera 打卡主管:caller 对讲机文员:caller 机房保安:guard 网线工头:heavy 屏幕监工:sentry 摆渡无人机:drone 巡线机器人:drone 收手机的人:runner 罚款员:guard 橡皮弹保安:shooter 机房犬:dog',
    '前台保安:sentry 贴身保镖:heavy 财务看守:guard 秘书:caller 档案员:guard 电梯保安:sentry 行政探头:camera 门禁探头:camera 西装打手:runner 走廊便衣:runner 证件管理员:guard 法务打手:heavy 楼层主管:caller 捕网保镖:shooter 杜宾犬:dog 室内无人机:drone 会客厅哨兵:sentry',
    '库管:guard 叉车工头:heavy 搬运监工:guard 装卸队长:caller 冷库看守:sentry 货架探头:camera 车场探头:camera 卡车司机:runner 仓库恶犬:dog 夜班押运:shooter 电工头:guard 后厨打手:heavy 清点员:guard 货梯哨兵:sentry 盘点无人机:drone 站台射灯:light 催货人:runner',
    '地道巡逻:guard 泵站看守:sentry 矿灯打手:runner 铁栅守卫:heavy 暗河犬:dog 隧道探头:camera 红外探头:camera 传话人:caller 禁闭看守:sentry 地下捕手:shooter 持钩巡丁:guard 管道爬手:runner 夜视哨兵:sentry 隧道无人机:drone 坑道灯:light 镣铐看守:heavy 回声哨:caller',
    '边墙巡逻:guard 塔楼哨兵:sentry 巡边犬:dog 猎犬头领:dog 塔楼探照灯:light 移动探照灯:light 高空无人机:drone 热感无人机:drone 围栏探头:camera 越野追兵:runner 摩托追兵:runner 渡口打手:heavy 路障守卫:heavy 捕网射手:shooter 甘蔗地伏兵:shooter 通讯兵:caller 河岸巡逻:guard'
  ];
  const AFF = [['警觉的', { range: 1.25 }], ['敏捷的', { ch: 1.14, sp: 1.2 }], ['强壮的', { hp: 1.6 }], ['凶狠的', { dmg: 1.4 }], ['老练的', { hp: 1.25, range: 1.12, ch: 1.06 }]];
  const MONSTERS = [];
  E.forEach((s, L) => {
    const base = s.split(' ').map(x => x.split(':')), out = [];
    base.forEach(b => out.push([b[0], b[1], null]));
    base.forEach((b, i) => out.push(['' + AFF[(i + L) % 5][0] + b[0], b[1], AFF[(i + L) % 5][1]]));
    out.slice(0, L < 2 ? 34 : 33).forEach((o, i) => {
      const k = KINDS[o[1]], a = o[2] || {}, p = 1 + L * .36, id = MONSTERS.length;
      MONSTERS.push({
        id, layer: L, name: o[0], kind: o[1], elite: !!o[2], machine: !!k.m, look: (id * 7 + L) % 60,
        hp: Math.round(k.hp * p * (a.hp || 1)), sp: k.sp * (a.sp || 1), ch: k.ch * (a.ch || 1) * (1 + L * .012),
        range: k.range * (a.range || 1) * (1 + L * .03), fov: k.fov, dmg: Math.round(k.dmg * (1 + L * .3) * (a.dmg || 1))
      });
    });
  });

  // ---------- Boss 100 ----------
  const SK = {
    charge: '冲撞', wave: '震地', summon: '叫人', shots: '连发捕网', dark: '拉闸断电',
    traps: '布夹子', shield: '举盾', rage: '越打越快', homing: '追踪无人机', siren: '全场警报'
  };
  const B = [
    '铁门阿贵 点名阎罗 夜哨老坤 三号楼舍监 哨子王 钥匙串 查房疯子 棍子叔 天台秃鹫 走廊铁塔 灯下黑 封窗匠 铁床大汉 没收先生 水房霸王 猎犬主人 一楼把头',
    '业绩阎王 话术教头 金牌组长 百机操盘手 监听之耳 罚单女王 键盘暴君 剧本先生 断网魔 红牌督导 倒计时 数据屠夫 电话塔 假面讲师 工牌收藏家 机房幽灵 晨会司仪',
    '假笑经理 账本先生 护照保管人 西装屠夫 电梯鬼影 合同恶魔 金表二爷 监控之眼 会客厅主 沉默秘书 首席保镖 印章夫人 茶台老板 烂账判官 红毯杀手 楼层总管 白手套',
    '叉车之王 冷库寒爷 发电机怪 铁钩老四 车场霸主 押运队长 货架巨人 后厨屠夫 废料大王 绞盘手 夜班阎罗 铁桶阿龙 仓库独眼 吊车鬼手 油污老大 封箱人 站台判官',
    '暗河摆渡人 铁栅兽 回声猎手 禁闭室长 矿灯恶鬼 水闸看守 泥人老九 地道之王 夜视毒蛇 锁链大师 塌方客 潜伏者 钻头 无声捕手 黑伞 井底之主',
    '塔楼鹰眼 猎犬首领 铁丝网匠 边墙阎罗 界河船王 摩托狂徒 甘蔗地主 检查站长 照明弹 千里眼 终点守门人 悬赏猎人 雨夜追兵 旗语者 园区二当家 园区之主'
  ];
  const sk = Object.keys(SK), pairs = [];
  for (let d = 1; d < 10; d++) for (let i = 0; i + d < 10; i++) pairs.push([sk[i], sk[i + d]]);
  const BOSSES = [];
  B.forEach((s, L) => s.split(' ').forEach((n, i) => {
    const p = 1 + L * .4, v = .88 + ((i * 37 + L * 11) % 25) / 100;
    BOSSES.push({
      id: BOSSES.length, layer: L, name: n, skills: pairs[(i * 8 + L * 5) % 45], look: BOSSES.length,
      hp: Math.round(260 * p * v), sp: 24, ch: Math.round((44 + L) * (1.9 - v)), range: 98 + L * 3, fov: 1.2, dmg: Math.round(15 * (1 + L * .3) * v)
    });
  }));

  // ---------- 道具 600 = 120 种基础道具 × 5 档品质 ----------
  const TYPES = {
    weapon: ['防身', v => '攻击 +' + v], shoes: ['鞋', v => '移速 +' + v + '%'], coat: ['外套', v => '敌人视距 -' + v + '%'],
    armor: ['护具', v => '受伤 -' + v + '%'], tool: ['工具', v => '脚步声 -' + v + '%'], heal: ['恢复', v => '恢复 ' + v + ' 体力'],
    decoy: ['诱饵', v => '引开 ' + v + ' 格内敌人'], smoke: ['烟雾', v => '遮挡视线 ' + v + ' 秒'], emp: ['干扰', v => '瘫痪机器 ' + v + ' 秒'],
    guise: ['伪装', v => '伪装 ' + v + ' 秒'], stun: ['眩晕', v => '周围眩晕 ' + v + ' 秒']
  };
  const TB = { weapon: 8, shoes: 5, coat: 9, armor: 11, tool: 18, heal: 26, decoy: 7, smoke: 4, emp: 6, guise: 6, stun: 2.2 };
  const EQUIP = { weapon: 1, shoes: 1, coat: 1, armor: 1, tool: 1 };
  const ORDER = 'weapon weapon weapon weapon shoes shoes coat coat armor armor tool tool heal heal heal decoy smoke emp guise stun'.split(' ');
  const I = [
    '拖把杆 晾衣叉 铁饭盒 床板条 旧布鞋 橡胶拖鞋 灰床单 工友外套 硬纸护板 棉被背心 棉袜 软鞋垫 馒头 凉白开 退烧贴 玻璃瓶 灭火器粉 旧收音机 宿管工牌 辣椒水',
    '键盘 折叠椅腿 网线鞭 显示器支架 静音拖鞋 轻便跑鞋 工位毛毯 连帽衫 机箱侧板 文件夹护甲 鼠标垫鞋底 降噪棉 速溶咖啡 能量棒 眼药水 闹钟 干冰杯 信号干扰器 组长工牌 闪光手机',
    '高尔夫球杆 铜镇纸 雨伞 奖杯 软底皮鞋 地毯袜套 深色西装 保洁制服 防刺马甲 厚合同夹 地毯胶垫 消音鞋套 进口矿泉水 果盘 急救小包 台钟 香薰烟饼 门禁干扰卡 访客胸牌 强光手电',
    '扳手 撬胎棒 铁锅盖 货运绑带 防滑劳保鞋 帆布靴 遮货油布 搬运工服 焊工围裙 轮胎护肩 橡胶垫片 润滑油 罐头 盐糖水 绷带卷 空油桶 烟雾罐 断路钳 司机证 高压气罐',
    '矿镐柄 铁管 排水钩 铁链 胶靴 潜水鞋 淤泥披风 防水雨衣 矿工头盔 铁栅盾 泥封鞋底 麻布裹脚 压缩饼干 净水片 止血带 回音石 湿草烟团 老式电磁铁 看守雨披 矿用闪灯',
    '船桨 竹竿 登山杖 弹弓 越野跑鞋 草编鞋 伪装网 夜行衣 防弹插板 河石背心 苔藓鞋垫 藤编鞋套 甘蔗 椰子水 野外急救箱 鸟哨 信号烟 无人机干扰枪 巡边制服 照明弹'
  ];
  const Q = [['破旧', .7, '#a79f95', 34], ['普通', 1, '#e9e2d0', 34], ['改良', 1.3, '#7fd17a', 18], ['精良', 1.65, '#6fb6ff', 10], ['传说', 2.1, '#ffb63d', 4]];
  const ITEMS = [];
  I.forEach((s, L) => s.split(' ').forEach((n, i) => Q.forEach((q, qi) => {
    const t = ORDER[i], twist = 1 + ((i % 4) - 1.5) * .05;
    let v = TB[t] * q[1] * twist * (1 + L * (t === 'weapon' || t === 'heal' ? .22 : .07));
    const cap = { shoes: 20, coat: 45, armor: 45, tool: 85 }[t];
    if (cap) v = Math.min(cap, v);
    v = 'smoke emp guise stun'.indexOf(t) >= 0 ? Math.round(v * 10) / 10 : Math.round(v);
    ITEMS.push({ id: ITEMS.length, layer: L, name: n, q: qi, type: t, v, equip: !!EQUIP[t], text: TYPES[t][1](v) });
  })));

  // ---------- 局内强化（每过一张图三选一） ----------
  const PERKS = [
    ['fast', '脚底抹油', '移动速度 +7%'], ['hp', '咬牙坚持', '体力上限 +20，并回复 20'], ['atk', '拼命一搏', '攻击力 +18%'],
    ['dim', '不起眼', '敌人视距 -8%'], ['quiet', '踮脚走路', '脚步声 -20%'], ['dash', '身手灵活', '翻滚冷却 -20%'],
    ['rest', '随时能睡', '每过一张图回复 15 体力'], ['back', '背后下手', '偷袭伤害 +40%'], ['ear', '耳朵灵', '查岗预警 +3 秒'],
    ['luck', '手气好', '道具品质更高'], ['ev', '细心留证', '证据获取 +40%'], ['life', '最后一口气', '倒下时原地站起一次']
  ].map(p => ({ id: p[0], name: p[1], text: p[2] }));

  // ---------- 反诈与求助提示（结算页显示） ----------
  const TIPS = [
    '“高薪、包机票、不看学历”的境外招聘，先当骗局看。',
    '让你走小路、不走口岸入境的，立刻停下来报警。',
    '到了国外，护照自己保管，不交给公司或中介。',
    '出发前把行程、同伴和雇主信息留给家里人。',
    '接到自称公检法要求转账的电话，直接挂断。',
    '刷单先返小钱再要求垫付，是常见的诈骗套路。',
    '网上认识、没见过面就带你投资的人，不要转账。',
    '银行卡、电话卡借给别人用，自己也可能违法。',
    '领保热线不会主动打给你，也不会让你转账。'
  ];
  G.D = { LAYERS, MAPS, MONSTERS, BOSSES, ITEMS, KINDS, SK, TYPES, Q, PERKS, TIPS };
})();
