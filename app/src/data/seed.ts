import type { Card, JudgeCard } from '../db/schema'
import { ch6Cards, ch6Judges } from './ch6'
import { ch8Judges } from './ch8'
import { ch5MoreCards } from './ch5more'
import { ext15Cards, ext15Judges } from './ext-ch15'
import { ext3Cards, ext3Judges } from './ext-ch3'
import { ext4Cards, ext4Judges } from './ext-ch4'
import { ext6Cards, ext6Judges } from './ext-ch6'

const CH1 = '第1章 物质组成、分类和转化'
const CH5 = '第5章 金属及其化合物'

const M1 = '模块1 物质的组成与分类'
const M2 = '模块2 物质的转化'
const S1 = '模块1 钠及其化合物、碱金属'
const S2 = '模块2 铁及其化合物、第Ⅷ族元素钴和镍'
const S3 = '模块3 铝、硼及其化合物'
const S4 = '模块4 其他金属元素'

const ch15Cards: Card[] = [
  {
    id: 'ch1-m2-e01', type: 'equation', chapter: CH1, module: M2, section: '铁盐的水解', page: 3, chapterOrder: 1,
    question: 'FeCl₃ 水解制 Fe(OH)₃ 胶体的化学方程式',
    answer: 'FeCl_{3} + 3H_{2}O —△→ Fe(OH)_{3}（胶体） + 3HCl',
    phenomenon: '溶液由黄色变红褐色，形成胶体',
    principle: '铁离子水解程度小，加热促进水解',
    pitfall: '产物是胶体，不写 ↓；条件必须写 △',
    sourceText: '原理：FeCl3 + 3H2O —△→ Fe(OH)3（胶体）+ 3HCl',
  },
  {
    id: 'ch1-m2-e02', type: 'equation', chapter: CH1, module: M2, section: '置换反应', page: 3, chapterOrder: 1,
    question: '铁与硫酸铜溶液反应的化学方程式',
    answer: 'Fe + CuSO_{4} = FeSO_{4} + Cu',
    phenomenon: '铁片表面析出红色固体，溶液由蓝色变浅绿色',
    principle: '铁的活动性大于铜，发生置换',
    sourceText: '例：(1) Fe + CuSO4 = FeSO4 + Cu',
  },
  {
    id: 'ch1-m2-e03', type: 'equation', chapter: CH1, module: M2, section: '置换反应', page: 3, chapterOrder: 1,
    question: '氯气与碘化钾溶液反应的化学方程式',
    answer: 'Cl_{2} + 2KI = I_{2} + 2KCl',
    phenomenon: '溶液变棕黄色',
    principle: '氯的氧化性强于碘',
    sourceText: '例：(2) Cl2 + 2KI = I2 + 2KCl',
  },
  {
    id: 'ch1-m2-e04', type: 'equation', chapter: CH1, module: M2, section: '酸 + 盐', page: 3, chapterOrder: 1,
    question: 'H₂S 与 CuSO₄ 溶液反应的化学方程式',
    answer: 'H_{2}S + CuSO_{4} = H_{2}SO_{4} + CuS↓',
    phenomenon: '生成黑色沉淀',
    principle: '溶解度大的物质制备溶解度小的物质',
    sourceText: '例：(1) H2S + CuSO4 = H2SO4 + CuS↓（溶解度大的物质制备溶解度小的物质）',
  },
  {
    id: 'ch1-m2-e05', type: 'equation', chapter: CH1, module: M2, section: '碱 + 盐', page: 3, chapterOrder: 1,
    question: 'Ba(OH)₂ 与 CaCl₂ 溶液反应的化学方程式',
    answer: 'Ba(OH)_{2} + CaCl_{2} = BaCl_{2} + Ca(OH)_{2}↓',
    phenomenon: '生成白色沉淀',
    principle: 'Ca(OH)₂ 溶解度小于 Ba(OH)₂，由溶解度大的制溶解度小的',
    sourceText: '例：(1) Ba(OH)2 + CaCl2 = BaCl2 + Ca(OH)2↓（溶解度大的物质制备溶解度小的物质）',
  },
  {
    id: 'ch1-m2-e06', type: 'equation', chapter: CH1, module: M2, section: '盐 + 盐', page: 3, chapterOrder: 1,
    question: 'BaCl₂ 与 CuSO₄ 溶液反应的化学方程式',
    answer: 'BaCl_{2} + CuSO_{4} = BaSO_{4}↓ + CuCl_{2}',
    phenomenon: '生成不溶于酸的白色沉淀',
    principle: 'BaSO₄ 难溶，由易溶盐制备难溶盐',
    sourceText: '例：(1) BaCl2 + CuSO4 = BaSO4↓ + CuCl2（溶解度大的物质制备溶解度小的物质）',
  },

  {
    id: 'ch5-m1-e01', type: 'equation', chapter: CH5, module: S1, section: '钠的化学性质', page: 22, chapterOrder: 5,
    question: '钠在常温下与氧气反应的化学方程式',
    answer: '4Na + O_{2} = 2Na_{2}O',
    phenomenon: '银白色钠表面变暗',
    principle: '常温下缓慢氧化，生成白色 Na₂O',
    pitfall: '常温产物是 Na₂O，不是 Na₂O₂',
    sourceText: '① O2：常温 4Na + O2 = 2Na2O',
  },
  {
    id: 'ch5-m1-e02', type: 'equation', chapter: CH5, module: S1, section: '钠的化学性质', page: 22, chapterOrder: 5,
    question: '钠在加热条件下与氧气反应的化学方程式',
    answer: '2Na + O_{2} —△→ Na_{2}O_{2}',
    phenomenon: '先熔化后燃烧，发出黄色火焰，生成淡黄色固体',
    principle: '温度不同产物不同，量变引起质变',
    pitfall: '加热产物是淡黄色 Na₂O₂，不是 Na₂O',
    sourceText: '加热 2Na + O2 —△→ Na2O2。这两个反应体现了温度的量变引起质变。',
  },
  {
    id: 'ch5-m1-e03', type: 'equation', chapter: CH5, module: S1, section: '钠的化学性质', page: 22, chapterOrder: 5,
    question: '钠在氯气中燃烧的化学方程式',
    answer: '2Na + Cl_{2} —△→ 2NaCl',
    phenomenon: '剧烈燃烧，黄色火焰，大量白烟',
    principle: '钠被氯气氧化生成 NaCl',
    sourceText: '② X2（F2、Cl2、Br2、I2）：2Na + X2 —△→ 2NaX。',
  },
  {
    id: 'ch5-m1-e04', type: 'equation', chapter: CH5, module: S1, section: '钠与水', page: 22, chapterOrder: 5,
    question: '钠与水反应的化学方程式',
    answer: '2Na + 2H_{2}O = 2NaOH + H_{2}↑',
    phenomenon: '浮在水面、熔成小球、四处游动、发出嘶嘶声，酚酞变红',
    principle: '钠的还原性极强，与水剧烈反应',
    pitfall: '钠与水反应不放氧气，放氢气',
    sourceText: '（原文第5章 模块1 钠与水反应）',
  },
  {
    id: 'ch5-m1-e05', type: 'equation', chapter: CH5, module: S1, section: '冶炼金属', page: 22, chapterOrder: 5,
    question: '钠在高温下还原 TiCl₄ 制钛的化学方程式',
    answer: '4Na + TiCl_{4} —高温→ 4NaCl + Ti',
    principle: '钠的强还原性，可置换出钛',
    pitfall: '条件写高温，不是加热',
    sourceText: '如 4Na + TiCl4 —高温→ 4NaCl + Ti',
  },
  {
    id: 'ch5-m1-e06', type: 'equation', chapter: CH5, module: S1, section: '钠的制备', page: 22, chapterOrder: 5,
    question: '工业电解熔融氯化钠制钠的化学方程式',
    answer: '2NaCl(熔融) —电解→ 2Na + Cl_{2}↑',
    principle: '电解熔融 NaCl，阴极得钠、阳极得氯气',
    pitfall: '必须写“熔融”，水溶液电解得不到钠',
    sourceText: '5. 制备：2NaCl（熔融）—电解→ 2Na + Cl2↑。',
  },
  {
    id: 'ch5-m1-e07', type: 'equation', chapter: CH5, module: S1, section: '氯碱工业', page: 22, chapterOrder: 5,
    question: '电解饱和食盐水（氯碱工业）的化学方程式',
    answer: '2NaCl + 2H_{2}O —电解→ 2NaOH + H_{2}↑ + Cl_{2}↑',
    phenomenon: '阴极产生气体，阳极产生黄绿色气体，溶液碱性增强',
    principle: '阳极 Cl⁻ 放电，阴极 H₂O 得电子放氢',
    sourceText: '（2）电解法（氯碱工业）：2NaCl + 2H2O —电解→ 2NaOH + H2↑ + Cl2↑。',
  },
  {
    id: 'ch5-m1-e08', type: 'equation', chapter: CH5, module: S1, section: '烧碱制备', page: 22, chapterOrder: 5,
    question: '石灰乳与碳酸钠反应制烧碱的化学方程式',
    answer: 'Ca(OH)_{2} + Na_{2}CO_{3} = CaCO_{3}↓ + 2NaOH',
    phenomenon: '生成白色沉淀',
    principle: '复分解法，遵循溶解度大的制溶解度小的',
    sourceText: '（1）复分解法……Ca(OH)2 + Na2CO3 = CaCO3↓ + 2NaOH。',
  },

  {
    id: 'ch5-m2-e01', type: 'equation', chapter: CH5, module: S2, section: '铁的化学性质', page: 25, chapterOrder: 5,
    question: '铁在纯氧中点燃的化学方程式',
    answer: '3Fe + 2O_{2} —点燃→ Fe_{3}O_{4}',
    phenomenon: '剧烈燃烧，火星四射，生成黑色固体',
    principle: '纯氧中燃烧生成四氧化三铁',
    pitfall: '不是生成 Fe₂O₃',
    sourceText: '在纯氧中点燃：3Fe + 2O2 —点燃→ Fe3O4。',
  },
  {
    id: 'ch5-m2-e02', type: 'equation', chapter: CH5, module: S2, section: '铁的化学性质', page: 25, chapterOrder: 5,
    question: '铁与氯气加热反应的化学方程式',
    answer: '2Fe + 3Cl_{2} —△→ 2FeCl_{3}',
    phenomenon: '剧烈反应，生成棕黄色烟',
    principle: 'Cl₂ 氧化性强，把铁直接氧化到 +3 价',
    pitfall: '与盐酸不同，氯气生成 FeCl₃ 而非 FeCl₂',
    sourceText: '② 与 Cl2 反应：2Fe + 3Cl2 —△→ 2FeCl3（强氧化性的 Cl2 与 Fe 反应只能生成 +3 价的铁盐，无量变引起质变）。',
  },
  {
    id: 'ch5-m2-e03', type: 'equation', chapter: CH5, module: S2, section: '铁的化学性质', page: 25, chapterOrder: 5,
    question: '铁与硫加热反应的化学方程式',
    answer: 'Fe + S —△→ FeS',
    principle: 'S 氧化性较弱，铁只能被氧化到 +2 价',
    pitfall: '产物是 FeS，不是 Fe₂S₃',
    sourceText: '③ 与 S 反应：Fe + S —△→ FeS（S 的氧化性较弱，铁与 S 反应只能生成 +2 价的亚铁盐，无量变引起质变）。',
  },
  {
    id: 'ch5-m2-e04', type: 'equation', chapter: CH5, module: S2, section: '高炉炼铁', page: 25, chapterOrder: 5,
    question: '高炉炼铁（CO 还原氧化铁）的化学方程式',
    answer: 'Fe_{2}O_{3} + 3CO —高温→ 2Fe + 3CO_{2}',
    principle: '热还原法，CO 作还原剂',
    pitfall: '条件写高温；产物是 CO₂ 不是 CO',
    sourceText: '4. 冶炼：高炉炼铁（热还原法），化学方程式为 Fe2O3 + 3CO —高温→ 2Fe + 3CO2。',
  },
  {
    id: 'ch5-m2-e05', type: 'equation', chapter: CH5, module: S2, section: 'Fe(OH)₂ 的制备', page: 25, chapterOrder: 5,
    question: '亚铁离子与强碱反应生成 Fe(OH)₂ 的离子方程式',
    answer: 'Fe^{2+} + 2OH^{−} = Fe(OH)_{2}↓',
    phenomenon: '生成白色沉淀，迅速变灰绿最终变红褐色',
    principle: '复分解反应；Fe(OH)₂ 易被氧化',
    sourceText: 'Fe2+ + 2OH− = Fe(OH)2↓',
  },

  {
    id: 'ch5-m3-e01', type: 'equation', chapter: CH5, module: S3, section: '铝热反应', page: 28, chapterOrder: 5,
    question: '铝与氧化铁发生铝热反应的化学方程式',
    answer: '2Al + Fe_{2}O_{3} —高温→ Al_{2}O_{3} + 2Fe',
    phenomenon: '放出大量热，生成熔融的铁',
    principle: '铝的还原性强于铁，可冶炼难熔金属',
    pitfall: '条件高温；可用于焊接铁轨',
    sourceText: '（1）铝热反应：2Al + Fe2O3 —高温→ Al2O3 + 2Fe',
  },
  {
    id: 'ch5-m3-e02', type: 'equation', chapter: CH5, module: S3, section: '铝与强碱', page: 28, chapterOrder: 5,
    question: '铝与强碱溶液反应的离子方程式',
    answer: '2Al + 2OH^{−} + 6H_{2}O = 2[Al(OH)_{4}]^{−} + 3H_{2}↑',
    phenomenon: '铝逐渐溶解，产生大量气泡',
    principle: '铝表面的氧化膜先溶，铝再与碱反应',
    pitfall: '水是反应物，不能漏写 6H₂O',
    sourceText: '（2）铝和强碱的反应：2Al + 2OH− + 6H2O = 2[Al(OH)4]− + 3H2↑。',
  },
  {
    id: 'ch5-m3-e03', type: 'equation', chapter: CH5, module: S3, section: '铝的制备', page: 28, chapterOrder: 5,
    question: '工业电解熔融氧化铝制铝的化学方程式',
    answer: '2Al_{2}O_{3}(熔融) —电解（冰晶石）→ 4Al + 3O_{2}↑',
    principle: '加冰晶石降低熔点，电解熔融 Al₂O₃',
    pitfall: '不能电解 AlCl₃（共价化合物，熔融不导电）',
    sourceText: '对应化学方程式为 2Al2O3(熔融) —电解（冰晶石）→ 4Al + 3O2↑。',
  },
  {
    id: 'ch5-m3-e04', type: 'equation', chapter: CH5, module: S3, section: '两性氧化物', page: 28, chapterOrder: 5,
    question: 'Al₂O₃ 溶于 NaOH 溶液的离子方程式',
    answer: 'Al_{2}O_{3} + 2OH^{−} + 3H_{2}O = 2[Al(OH)_{4}]^{−}',
    principle: 'Al₂O₃ 是两性氧化物，既能溶于强酸也能溶于强碱',
    sourceText: '3. Al2O3 溶于 NaOH 溶液：Al2O3 + 2OH− + 3H2O = 2[Al(OH)4]−。',
  },
  {
    id: 'ch5-m3-e05', type: 'equation', chapter: CH5, module: S3, section: '氢氧化铝', page: 28, chapterOrder: 5,
    question: '氢氧化铝受热分解的化学方程式',
    answer: '2Al(OH)_{3} —△→ Al_{2}O_{3} + 3H_{2}O',
    phenomenon: '白色固体逐渐变成白色粉末',
    principle: 'Al(OH)₃ 受热易分解',
    sourceText: '4. Al(OH)3 受热分解：2Al(OH)3 —△→ Al2O3 + 3H2O。',
  },

  {
    id: 'ch5-m4-e01', type: 'equation', chapter: CH5, module: S4, section: '镁的化学性质', page: 31, chapterOrder: 5,
    question: '镁在二氧化碳中燃烧的化学方程式',
    answer: '2Mg + CO_{2} —点燃→ 2MgO + C',
    phenomenon: '剧烈燃烧，生成白色固体和黑色固体',
    principle: '镁的还原性强，能置换出 CO₂ 中的碳',
    pitfall: '所以镁着火不能用 CO₂ 灭火',
    sourceText: '（3）与 CO2：2Mg + CO2 —点燃→ 2MgO + C。',
  },
  {
    id: 'ch5-m4-e02', type: 'equation', chapter: CH5, module: S4, section: '镁的化学性质', page: 31, chapterOrder: 5,
    question: '镁与热水反应的化学方程式',
    answer: 'Mg + 2H_{2}O —△→ Mg(OH)_{2} + H_{2}↑',
    phenomenon: '镁条表面逸出微小气泡，酚酞显浅红色',
    principle: '镁与热水反应比与冷水明显',
    pitfall: '反应比钠与水缓和，现象不明显',
    sourceText: '（4）与热水：Mg + 2H2O —△→ Mg(OH)2 + H2↑',
  },
]

const ch15Judge: JudgeCard[] = [
  {
    id: 'ch1-m1-j01', chapter: CH1, module: M1, page: 1, chapterOrder: 1,
    statement: 'NO_{2} 是酸性氧化物。',
    answer: false,
    correction: 'NO_{2} 不是酸性氧化物。',
    why: 'NO_{2} 与 NaOH 反应时 N 的化合价发生变化，不属于“只生成盐和水”的酸性氧化物。',
    sourceText: 'NO2 与 NaOH 反应：2NO2 + 2NaOH = NaNO3 + NaNO2 + H2O，N 化合价有发生变化，因此 NO2 不是酸性氧化物',
  },
  {
    id: 'ch1-m2-j02', chapter: CH1, module: M2, page: 3, chapterOrder: 1,
    statement: '所有金属氧化物都能与水反应生成对应的碱。',
    answer: false,
    correction: '只有可溶于水的金属氧化物才能与水反应生成碱。',
    why: 'MgO、CuO、Al_{2}O_{3}、Fe_{2}O_{3} 等不溶于水，“金属氧化物 —H_{2}O→ 碱”不能进行。',
    sourceText: '若金属氧化物不溶于水，则“金属氧化物 —H2O→ 碱”不能进行，如 MgO、CuO、Al2O3、Fe2O3 等。',
  },
  {
    id: 'ch1-m2-j03', chapter: CH1, module: M2, page: 3, chapterOrder: 1,
    statement: 'SiO_{2} 能与水反应生成硅酸。',
    answer: false,
    correction: 'SiO_{2} 不溶于水，不能与水反应生成硅酸。',
    why: '“非金属氧化物 —H_{2}O→ 酸”对不溶于水的 SiO_{2} 不成立。',
    sourceText: '注：① SiO2 不溶于水，则“非金属氧化物 —H2O→ 酸”不能进行。',
  },
  {
    id: 'ch1-m2-j04', chapter: CH1, module: M2, page: 3, chapterOrder: 1,
    statement: 'N_{2} 与 O_{2} 反应可直接生成酸性氧化物 NO_{2}。',
    answer: false,
    correction: 'N_{2} 与 O_{2} 在放电或高温下生成 NO，NO 不是酸性氧化物。',
    why: 'N_{2} 不符合“非金属单质 —O_{2}→ 酸性氧化物”的转化关系，且 NO 不与水反应。',
    sourceText: '则 N2 不符合上述转化关系，因为 N2 与 O2 在放电(或高温)条件下反应生成 NO，NO 不是酸性氧化物，且不与 H2O 反应。',
  },
  {
    id: 'ch5-m1-j05', chapter: CH5, module: S1, page: 22, chapterOrder: 5,
    statement: '用惰性电极电解氯化钠溶液，可在阴极得到金属钠。',
    answer: false,
    correction: '电解氯化钠溶液得不到金属钠，阴极生成 H_{2} 和 NaOH。',
    why: '氧化性 H^{+} > Na^{+}，阴极是水电离出的 H^{+} 先放电；制钠必须电解熔融 NaCl。',
    sourceText: '由于氧化性：H+ > Na+，用惰性电极电解氯化钠溶液时，阴极是水电离出的 H+ 先放电生成 H2……无法得到单质钠。',
  },
  {
    id: 'ch5-m1-j06', chapter: CH5, module: S1, page: 22, chapterOrder: 5,
    statement: '熟石灰与碳酸钠反应会使土壤碱性减弱。',
    answer: false,
    correction: '熟石灰与碳酸钠反应会生成 NaOH，使土壤碱性增强。',
    why: 'Ca(OH)_{2} + Na_{2}CO_{3} = CaCO_{3}↓ + 2NaOH，应改用石膏。',
    sourceText: '（11）（×）熟石灰和碳酸钠会发生反应 Ca(OH)2 + Na2CO3 = CaCO3↓ + 2NaOH，使土壤的碱性增强。',
  },
  {
    id: 'ch5-m2-j07', chapter: CH5, module: S2, page: 25, chapterOrder: 5,
    statement: '铁与氯气反应生成 FeCl_{2}。',
    answer: false,
    correction: '铁与氯气反应生成 FeCl_{3}。',
    why: 'Cl_{2} 氧化性强，把铁直接氧化到 +3 价。',
    sourceText: '2Fe + 3Cl2 —△→ 2FeCl3（强氧化性的 Cl2 与 Fe 反应只能生成 +3 价的铁盐）',
  },
  {
    id: 'ch5-m2-j08', chapter: CH5, module: S2, page: 25, chapterOrder: 5,
    statement: '铁发生吸氧腐蚀时，负极反应为 Fe − 3e^{−} = Fe^{3+}。',
    answer: false,
    correction: '负极反应为 Fe − 2e^{−} = Fe^{2+}。',
    why: '吸氧腐蚀中铁失 2 个电子生成亚铁离子。',
    sourceText: '（2）（×）铁发生吸氧腐蚀的负极反应为 Fe − 2e− = Fe2+',
  },
  {
    id: 'ch5-m4-j09', chapter: CH5, module: S4, page: 31, chapterOrder: 5,
    statement: '镁着火时可以用 CO_{2} 灭火器扑灭。',
    answer: false,
    correction: '镁着火不能用 CO_{2} 灭火。',
    why: '镁能在 CO_{2} 中继续燃烧：2Mg + CO_{2} —点燃→ 2MgO + C。',
    sourceText: '注：①镁在 CO2 中可以燃烧，所以镁着火不能用 CO2 来灭火。',
  },
  {
    id: 'ch5-m4-j10', chapter: CH5, module: S4, page: 31, chapterOrder: 5,
    statement: 'Cu(OH)_{2} 是蓝色难溶的二元弱碱，受热分解生成 CuO 和 H_{2}O。',
    answer: true,
    why: 'Cu(OH)_{2} 受热不稳定：Cu(OH)_{2} —△→ CuO + H_{2}O。',
    sourceText: 'Cu(OH)2 为难溶性二元弱碱，蓝色；受热不稳定：Cu(OH)2 —△→ CuO + H2O',
  },
]

export const seedCards: Card[] = [
  ...ch15Cards, ...ch5MoreCards, ...ch6Cards,
  ...ext15Cards, ...ext3Cards, ...ext4Cards, ...ext6Cards,
]
export const seedJudge: JudgeCard[] = [
  ...ch15Judge, ...ch6Judges, ...ch8Judges,
  ...ext15Judges, ...ext3Judges, ...ext4Judges, ...ext6Judges,
]
