// Each topic is available separately and is also appended to 变压器与电气.
export const transformerTopics: Record<string, string> = {
  变压器设计参数: `
power transformer|电力变压器|The specification covers a three-phase power transformer.|这份技术规范适用于一台三相电力变压器。
distribution transformer|配电变压器|The distribution transformer serves a residential area.|这台配电变压器为一个住宅区供电。
autotransformer|自耦变压器|An autotransformer has a winding common to both circuits.|自耦变压器有一部分绕组由两个回路共用。
isolation transformer|隔离变压器
step-up transformer|升压变压器
step-down transformer|降压变压器
generator step-up transformer|发电机升压变压器
converter transformer|换流变压器
rectifier transformer|整流变压器
traction transformer|牵引变压器
furnace transformer|电炉变压器
earthing transformer|接地变压器
phase-shifting transformer|移相变压器
instrument transformer|互感器
current transformer|电流互感器
voltage transformer|电压互感器
two-winding transformer|双绕组变压器
three-winding transformer|三绕组变压器
rated power|额定功率（变压器通常指额定视在功率）
rated voltage|额定电压|Each winding has its own rated voltage.|每个绕组都有各自的额定电压。
rated current|额定电流
rated frequency|额定频率
voltage ratio|电压比
line voltage|线电压
phase voltage|相电压
line current|线电流
phase current|相电流
star connection|星形联结
delta connection|三角形联结
zigzag connection|曲折形联结
phase displacement|相位移
phase sequence|相序
polarity|极性
no-load current|空载电流|The report expresses no-load current as a percentage of rated current.|报告用额定电流的百分比表示空载电流。
short-circuit voltage|短路电压
leakage reactance|漏抗
zero-sequence impedance|零序阻抗
load factor|负载率，负荷系数
overload capacity|过负载能力
parallel operation|并联运行
tapping range|分接范围
tapping step|分接级差
principal tapping|主分接
tapping voltage|分接电压
impedance tolerance|阻抗允许偏差
`,
  铁芯与磁路: `
core limb|铁芯柱|The winding surrounds the core limb.|绕组套在铁芯柱上。
core yoke|铁轭|The upper core yoke connects the three limbs.|上铁轭连接三根铁芯柱。
upper yoke|上铁轭
lower yoke|下铁轭
side limb|旁柱
core window|铁芯窗口
window height|窗高，铁芯窗口高度
window width|窗宽，铁芯窗口宽度
core diameter|铁芯直径
limb spacing|柱中心距
core stack|铁芯叠层
stacking factor|叠片系数|The stacking factor accounts for the space between steel sheets.|叠片系数考虑了钢片之间的间隙。
net core area|铁芯净截面积
gross core area|铁芯毛截面积
core weight|铁芯质量
core joint|铁芯接缝
step-lap joint|阶梯搭接接缝
mitred joint|斜接缝
core clamping|铁芯夹紧
core bolt|穿芯螺杆
core banding|铁芯绑扎
core earthing|铁芯接地
core-type transformer|心式变压器
shell-type transformer|壳式变压器
three-limb core|三柱铁芯
five-limb core|五柱铁芯
wound core|卷铁芯
stacked core|叠铁芯
amorphous alloy|非晶合金
grain-oriented electrical steel|取向电工钢
rolling direction|轧制方向|The arrow marks the rolling direction of the steel strip.|箭头标出了钢带的轧制方向。
lamination thickness|叠片厚度
magnetic circuit|磁路
magnetic reluctance|磁阻
magnetomotive force|磁动势
magnetic field strength|磁场强度
leakage flux|漏磁通
residual flux|剩磁通
saturation flux density|饱和磁通密度
magnetostriction|磁致伸缩|Magnetostriction contributes to core noise.|磁致伸缩是铁芯噪声的成因之一。
hysteresis loop|磁滞回线
eddy current loss|涡流损耗
specific total loss|比总损耗，单位质量总损耗
building factor|铁芯损耗工艺系数
volts per turn|每匝电压，匝电势
`,
  绕组与引线: `
high-voltage winding|高压绕组|The drawing shows the outer diameter of the high-voltage winding.|图纸标出了高压绕组的外径。
low-voltage winding|低压绕组
tertiary winding|第三绕组
regulating winding|调压绕组
common winding|公共绕组
series winding|串联绕组
stabilizing winding|稳定绕组
disc winding|饼式绕组|Each section of the disc winding contains several turns.|饼式绕组的每个线饼包含若干匝。
continuous disc winding|连续式绕组
interleaved winding|纠结式绕组
helical winding|螺旋式绕组
layer winding|层式绕组
foil winding|箔式绕组
sandwich winding|交错式绕组
concentric winding|同心式绕组
winding direction|绕向
number of turns|匝数
turns per layer|每层匝数
parallel strands|并绕股线
rectangular conductor|矩形导线，扁导线
round wire|圆导线
copper foil|铜箔
paper-covered wire|纸包线
continuously transposed conductor|连续换位导线（CTC）
strand insulation|股线绝缘
transposition|换位|The winding diagram shows the location of each transposition.|绕组图标明了各换位处的位置。
winding height|绕组高度
electrical height|电气高度
axial length|轴向长度
radial build|径向厚度，辐向尺寸
mean turn length|平均匝长
winding tension|绕线张力
axial force|轴向力
radial force|径向力
hoop stress|环向应力
winding deformation|绕组变形
winding support|绕组支撑
winding mandrel|绕线模
lead wire|引线
lead exit|引线出头位置
lead routing|引线走向|The assembly drawing shows the lead routing above the coils.|装配图标出了线圈上方的引线走向。
tapping lead|分接引线
neutral lead|中性点引线
flexible connection|软连接
cable lug|电缆接线端子
busbar|母排，汇流排
brazed joint|钎焊接头
lead support|引线支架
`,
  绝缘与材料: `
main insulation|主绝缘|The main insulation separates the winding from the core.|主绝缘将绕组与铁芯隔开。
turn insulation|匝绝缘
interturn insulation|匝间绝缘
layer insulation|层间绝缘
interdisc insulation|饼间绝缘
end insulation|端部绝缘
phase-to-phase insulation|相间绝缘
phase-to-earth insulation|相对地绝缘
solid insulation|固体绝缘
liquid insulation|液体绝缘
oil-paper insulation|油纸绝缘
insulation system|绝缘系统
insulation level|绝缘水平
thermal class|耐热等级
insulating cylinder|绝缘筒
pressboard|绝缘纸板|The spacers are made of high-density pressboard.|垫块由高密度绝缘纸板制成。
kraft paper|牛皮纸
crepe paper|皱纹纸
aramid paper|芳纶纸
laminated wood|层压木
glass fiber tape|玻璃纤维带
insulating varnish|绝缘漆
insulating sleeve|绝缘套管
insulating barrier|绝缘隔板
angle ring|角环
end ring|端圈
static ring|静电环
spacer block|垫块
axial strip|轴向撑条
oil duct|油道|The drawing specifies the width of each oil duct.|图纸规定了各油道的宽度。
oil gap|油隙
transformer oil|变压器油
mineral insulating oil|矿物绝缘油
natural ester|天然酯
synthetic ester|合成酯
moisture content|含水量|The laboratory measured the moisture content of the oil sample.|实验室测定了油样的含水量。
relative permittivity|相对介电常数
dielectric loss|介质损耗
dissipation factor|介质损耗因数
electric field strength|电场强度
electric field distribution|电场分布
field grading|电场均化
electrostatic shield|静电屏蔽
surface discharge|沿面放电
flashover|闪络
insulation ageing|绝缘老化
degree of polymerization|聚合度
`,
  油箱与结构件: `
transformer tank|变压器油箱|The transformer tank has two inspection openings.|变压器油箱设有两个检查孔。
tank cover|箱盖
tank wall|箱壁
tank bottom|箱底
tank flange|箱沿法兰
bell-type tank|钟罩式油箱
corrugated tank|波纹油箱
conservator support|储油柜支架
bushing turret|套管升高座|The drawing gives the height of the bushing turret.|图纸给出了套管升高座的高度。
bushing flange|套管法兰
inspection cover|检查孔盖
manhole|人孔
handhole|手孔
lifting lug|吊耳|The detail view shows the weld around the lifting lug.|详图显示了吊耳周围的焊缝。
lifting eye|吊环
jacking pad|千斤顶支座
pulling lug|牵引耳
base frame|底架
foundation bolt|地脚螺栓
mounting hole|安装孔
wheel gauge|轮距，轨距
transport roller|运输滚轮
skid base|滑橇式底座
stiffening rib|加强筋
reinforcing plate|加强板
gusset plate|筋板，节点板
clamping frame|夹紧框架
yoke clamp|铁轭夹件
tie rod|拉杆，拉螺杆
pressure ring|压圈
clamping plate|压板
magnetic shunt|磁分路，磁屏蔽件
shielding plate|屏蔽板
earthing pad|接地板
earthing terminal|接地端子
sealing gasket|密封垫
gasket groove|密封垫槽
oil drain valve|放油阀
oil sampling valve|取油样阀
air vent plug|放气塞
pipe flange|管法兰
expansion joint|膨胀节，补偿器
cable box|电缆箱
marshalling box|汇控箱
overall dimensions|外形尺寸|The outline drawing lists the overall dimensions in millimetres.|外形图以毫米为单位列出外形尺寸。
transport dimensions|运输尺寸
shipping weight|运输重量
centre of gravity|重心
active part|器身（铁芯、绕组及相关装配件）|The active part is shown separately from the tank.|图中将器身和油箱分开表示。
`,
  冷却与保护: `
cooling system|冷却系统
cooling mode|冷却方式
natural air cooling|空气自然冷却
forced air cooling|强迫风冷
natural oil circulation|自然油循环
forced oil circulation|强迫油循环
directed oil flow|导向油流
oil pump|油泵
cooling fan|冷却风机
radiator bank|散热器组|Each radiator bank has a separate set of fans.|每组散热器都配有独立的风机组。
radiator header|散热器集油管
butterfly valve|蝶阀
oil-to-water cooler|油水冷却器
heat exchanger|换热器
heat dissipation|散热
thermal resistance|热阻
thermal conductivity|导热系数
thermal time constant|热时间常数
top-oil temperature|顶层油温|The chart shows the top-oil temperature over six hours.|图表展示了六小时内的顶层油温。
bottom-oil temperature|底层油温
hot-spot temperature|热点温度
average winding temperature|绕组平均温度
winding temperature indicator|绕组温度指示器
oil temperature indicator|油温指示器
oil level gauge|油位计|The oil level gauge is mounted on the conservator.|油位计安装在储油柜上。
dehydrating breather|吸湿器，呼吸器
silica gel|硅胶
rubber bladder|橡胶胶囊
Buchholz relay|气体继电器，瓦斯继电器
pressure relief device|压力释放装置
sudden pressure relay|突发压力继电器
oil flow indicator|油流指示器
surge arrester|避雷器
differential protection|差动保护
overcurrent protection|过电流保护
earth fault protection|接地故障保护
alarm contact|报警触点
trip contact|跳闸触点
on-load tap changer|有载分接开关|The on-load tap changer has seventeen operating positions.|有载分接开关设有十七个工作位置。
de-energized tap changer|无励磁分接开关
tap selector|分接选择器
diverter switch|切换开关
transition resistor|过渡电阻
motor-drive unit|电动操作机构
tap position indicator|分接位置指示器
automatic voltage regulator|自动电压调节器
`,
  制造与试验: `
core stacking|铁芯叠装
coil winding|线圈绕制
coil pressing|线圈压制
winding assembly|绕组装配
final assembly|总装配
vapour phase drying|气相干燥
vacuum drying|真空干燥
vacuum oil filling|真空注油|The process record includes the duration of vacuum oil filling.|工艺记录包含真空注油的持续时间。
oil filtration|滤油
oil degassing|油脱气
resin casting|树脂浇注
curing time|固化时间
dimensional inspection|尺寸检验
visual inspection|外观检查
leak test|检漏试验
pressure test|压力试验
vacuum test|真空试验
factory acceptance test|工厂验收试验（FAT）
site acceptance test|现场验收试验（SAT）
special test|特殊试验
test certificate|试验证书
test report|试验报告
measurement uncertainty|测量不确定度
reference temperature|参考温度|The test report lists the load loss at the reference temperature.|试验报告列出了参考温度下的负载损耗。
winding resistance|绕组电阻
turns ratio test|变比试验
polarity test|极性试验
no-load test|空载试验
short-circuit test|短路试验
temperature rise test|温升试验
applied voltage test|外施耐压试验
induced voltage test|感应耐压试验
lightning impulse test|雷电冲击试验
switching impulse test|操作冲击试验
chopped wave|截波
full wave|全波
impulse waveform|冲击波形
partial discharge measurement|局部放电测量
apparent charge|视在电荷
sound level measurement|声级测量
sound pressure level|声压级
sound power level|声功率级
frequency response analysis|频率响应分析
dissolved gas analysis|溶解气体分析（DGA）|The laboratory received two oil samples for dissolved gas analysis.|实验室收到了两份用于溶解气体分析的油样。
oil breakdown voltage|油击穿电压
insulation power factor|绝缘功率因数
polarization index|极化指数
infrared thermography|红外热成像
acceptance criteria|验收准则|Both parties agreed on the acceptance criteria before the test.|双方在试验前商定了验收准则。
commissioning|投运调试，试运行
condition monitoring|状态监测
`
}
