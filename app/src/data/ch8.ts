import type { JudgeCard } from '../db/schema'

const CH8 = '第8章 物质结构与性质 元素周期律'
const M1 = '模块1 元素、核素、同位素'
const M2 = '模块2 原子核外电子排布原理'
const M3 = '模块3 元素周期表 周期律'
const M5 = '模块5 分子结构与物质的性质'
const M6 = '模块6 晶体与晶胞'
const M7 = '模块7 晶体类型、结构与性质'

export const ch8Judges: JudgeCard[] = [
  { id: 'ch8-m1-j01', chapter: CH8, module: M1, page: 57, chapterOrder: 8,
    statement: '质量数（A）等于质子数（Z）与中子数（N）之和。',
    answer: true,
    why: 'A＝Z＋N；电子质量可忽略，质量数由质子和中子共同决定。',
    sourceText: '质量数(A)＝质子数(Z)＋中子数(N)。' },

  { id: 'ch8-m1-j02', chapter: CH8, module: M1, page: 57, chapterOrder: 8,
    statement: '同位素的质子数相同，中子数不同。',
    answer: true,
    why: '同种元素的不同核素互为同位素，质子数相同、中子数不同，在周期表中占同一位置。',
    sourceText: '质子数相同而中子数不同的同种元素的不同种原子互为同位素。' },

  { id: 'ch8-m1-j03', chapter: CH8, module: M1, page: 57, chapterOrder: 8,
    statement: '决定元素种类的是中子数。',
    answer: false,
    correction: '决定元素种类的是质子数（核电荷数）。',
    why: '质子数相同的一类原子总称为一种元素；中子数不同只区分同一元素的不同核素。',
    sourceText: '决定元素种类的是质子数。' },

  { id: 'ch8-m1-j04', chapter: CH8, module: M1, page: 57, chapterOrder: 8,
    statement: '阴离子的电子数等于质子数加上阴离子电荷数的绝对值。',
    answer: true,
    why: '原子得电子形成阴离子，电子数＝质子数＋所得电子数。',
    sourceText: '阴离子的电子数＝质子数＋阴离子电荷数的绝对值。' },

  { id: 'ch8-m2-j01', chapter: CH8, module: M2, page: 59, chapterOrder: 8,
    statement: '同一原子中，1s、2s、3s 电子的能量逐渐减小。',
    answer: false,
    correction: '同一原子中，1s、2s、3s 电子的能量逐渐增大。',
    why: '能层序数越大，电子离核越远、能量越高：E(1s)<E(2s)<E(3s)。',
    sourceText: '同一原子中，1s、2s、3s 电子的能量逐渐增大。' },

  { id: 'ch8-m2-j02', chapter: CH8, module: M2, page: 59, chapterOrder: 8,
    statement: 'K 能层既有 s 能级，也有 p 能级。',
    answer: false,
    correction: 'K 能层只有 1s 能级。',
    why: 'n＝1 时只有 s 轨道；p 能级从 n＝2 才开始出现。',
    sourceText: 'K能层只有s能级。' },

  { id: 'ch8-m2-j03', chapter: CH8, module: M2, page: 59, chapterOrder: 8,
    statement: '每个能层最多可容纳的电子数为 2n²。',
    answer: true,
    why: 'K、L、M、N 层最多容纳 2、8、18、32 个电子，通式为 2n²。',
    sourceText: '每个能层最多可容纳的电子数是2n2。' },

  { id: 'ch8-m2-j04', chapter: CH8, module: M2, page: 59, chapterOrder: 8,
    statement: '基态铜原子的核外电子排布式为 1s²2s²2p⁶3s²3p⁶3d⁹4s²。',
    answer: false,
    correction: '基态 Cu 为 1s²2s²2p⁶3s²3p⁶3d¹⁰4s¹（或 [Ar]3d¹⁰4s¹）。',
    why: '3d 全充满、4s 半充满时更稳定，属于构造原理的例外。',
    sourceText: '基态29Cu的电子排布式为1s22s22p63s23p63d104s1或[Ar]3d104s1。' },

  { id: 'ch8-m2-j05', chapter: CH8, module: M2, page: 59, chapterOrder: 8,
    statement: '基态 Fe²⁺ 的价层电子排布式为 3d⁵4s¹。',
    answer: false,
    correction: '基态 Fe²⁺ 的价层电子排布式为 3d⁶。',
    why: '铁原子先失去 4s 上的 2 个电子：[Ar]3d⁶4s² → [Ar]3d⁶。',
    sourceText: '铁原子形成Fe2+时优先失去4s2上的2个电子，因此基态Fe2+核外电子排布式为[Ar]3d6。' },

  { id: 'ch8-m2-j06', chapter: CH8, module: M2, page: 59, chapterOrder: 8,
    statement: '基态溴原子的简化电子排布式为 [Ar]4s²4p⁵。',
    answer: false,
    correction: '应为 [Ar]3d¹⁰4s²4p⁵，不能漏掉 3d¹⁰。',
    why: '书写第四周期 p 区元素的简化排布式时，要写出 3d 的 10 个电子。',
    sourceText: '基态溴原子……简化电子排布式为[Ar]3d104s24p5（书写第四周期p区元素的简化电子排布式时，不要漏写3d10）。' },

  { id: 'ch8-m3-j01', chapter: CH8, module: M3, page: 61, chapterOrder: 8,
    statement: '同周期主族元素从左到右，原子半径逐渐减小（稀有气体不参与比较）。',
    answer: true,
    why: '核电荷数增大、电子层数不变，核对外层电子吸引增强，半径减小。',
    sourceText: '主族元素原子半径的递变规律；注：稀有气体原子不参与同周期原子半径的比较。' },

  { id: 'ch8-m3-j02', chapter: CH8, module: M3, page: 61, chapterOrder: 8,
    statement: '第二周期元素中，N 的第一电离能大于 O。',
    answer: true,
    why: 'N 的 2p 轨道半充满（2p³），较稳定，失去电子更难；属于 ⅤA>ⅥA 的反常。',
    sourceText: '第ⅤA族与第ⅥA族元素的第一电离能出现反常……第ⅤA族的电子排布是半充满的，比较稳定，电离能较高。' },

  { id: 'ch8-m3-j03', chapter: CH8, module: M3, page: 61, chapterOrder: 8,
    statement: '元素的非金属性越强，其单质的氧化性一定越强。',
    answer: false,
    correction: '不一定，例如 N 的非金属性强，但 N₂ 的氧化性很弱。',
    why: '非金属性是气态基态原子得电子的能力；单质氧化性还要看断键难易，N≡N 键极牢固。',
    sourceText: '元素的非金属性强，其单质的氧化性不一定强，如N的非金属性强，但是N2的氧化性却很弱。' },

  { id: 'ch8-m3-j04', chapter: CH8, module: M3, page: 61, chapterOrder: 8,
    statement: '同主族元素从上到下，电负性逐渐减小。',
    answer: true,
    why: '原子半径增大，核对外层电子吸引减弱，得电子能力下降。',
    sourceText: '电负性：同主族（上→下）逐渐减小。' },

  { id: 'ch8-m5-j01', chapter: CH8, module: M5, page: 66, chapterOrder: 8,
    statement: '中心原子杂化方式相同时，孤电子对越多，键角越小。',
    answer: true,
    why: '斥力大小：孤电子对—孤电子对 > 孤电子对—成键电子对 > 成键电子对—成键电子对。',
    sourceText: '中心原子的孤电子对越多，键角越小。例：键角 CH4>NH3>H2O。' },

  { id: 'ch8-m5-j02', chapter: CH8, module: M5, page: 66, chapterOrder: 8,
    statement: 'CH₄ 与 P₄ 都是正四面体形分子，所以二者的键角相同。',
    answer: false,
    correction: 'CH₄ 键角为 109°28′，P₄ 键角为 60°。',
    why: 'P₄ 中每个 P 为 sp³ 杂化（3 个 σ 键＋1 个孤电子对），但受正四面体骨架限制，实际键角只有 60°，形变极大。',
    sourceText: 'P4的P是sp3杂化，但其键角是60°。' },

  { id: 'ch8-m6-j01', chapter: CH8, module: M6, page: 68, chapterOrder: 8,
    statement: '稀有气体形成的晶体属于分子晶体，微粒间作用力为范德华力。',
    answer: true,
    why: '稀有气体是单原子分子，晶体中只有分子间作用力，没有共价键。',
    sourceText: '稀有气体是单原子分子，其晶体为分子晶体，晶体中微粒间的作用力是范德华力。' },

  { id: 'ch8-m7-j01', chapter: CH8, module: M7, page: 70, chapterOrder: 8,
    statement: '比较分子晶体的熔、沸点时，应先看氢键的有无和多少，再比较相对分子质量与范德华力。',
    answer: true,
    why: '氢键对熔沸点影响最大，其次才是范德华力（相对分子质量、分子极性）。',
    sourceText: '分子晶体熔、沸点的比较方法：(1)先比较氢键的有无、多少；(2)再比较相对分子质量和范德华力；(3)最后比较分子的极性。' },
]
