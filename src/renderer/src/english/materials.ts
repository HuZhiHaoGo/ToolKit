// Additional terminology for the professional decks, grouped by field.
export const terminology: Record<string, string> = {
  变压器与电气: `
primary winding|一次绕组
secondary winding|二次绕组
turns ratio|匝数比
core loss|铁损
copper loss|铜损
load loss|负载损耗
eddy current|涡流
hysteresis loss|磁滞损耗
magnetizing current|励磁电流
inrush current|涌流
magnetic flux|磁通
permeability|磁导率
saturation|饱和
air gap|气隙
cross-sectional area|横截面积
window area|窗口面积
fill factor|填充系数
current density|电流密度
wire gauge|线规
enameled wire|漆包线
insulating paper|绝缘纸
silicon steel|硅钢
ferrite|铁氧体
aluminum foil|铝箔
epoxy resin|环氧树脂
impregnation|浸渍
bushing|套管
oil tank|油箱
conservator|储油柜
radiator|散热器
partial discharge|局部放电
breakdown voltage|击穿电压
withstand voltage|耐受电压
insulation resistance|绝缘电阻
short-circuit impedance|短路阻抗
voltage regulation|电压调整率
power factor|功率因数
apparent power|视在功率
active power|有功功率
reactive power|无功功率
single-phase|单相的
three-phase|三相的
neutral point|中性点
grounding|接地
vector group|联结组别
dry-type transformer|干式变压器
oil-immersed transformer|油浸式变压器
routine test|例行试验
type test|型式试验
ambient temperature|环境温度
`,
  机械与结构: `
engineering drawing|工程图
assembly drawing|装配图
section view|剖视图
exploded view|爆炸图
top view|俯视图
datum|基准
centerline|中心线
radius|半径
pitch|螺距，节距
thread|螺纹
through hole|通孔
blind hole|盲孔
tapped hole|螺纹孔
counterbore|柱形沉孔
countersink|锥形沉孔
slot|槽
groove|沟槽
flange|法兰
gasket|密封垫片
washer|垫圈
nut|螺母
bolt|螺栓
rivet|铆钉
bearing|轴承
shaft|轴
housing|壳体
enclosure|外壳
flatness|平面度
parallelism|平行度
runout|跳动
roundness|圆度
yield strength|屈服强度
shear stress|剪应力
strain|应变
stiffness|刚度
deflection|挠度
fatigue|疲劳
torque|扭矩
thermal expansion|热膨胀
thermal conductivity|导热系数
sheet metal|钣金
machining|机械加工
milling|铣削
drilling|钻削
welding|焊接
casting|铸造
coating|涂层
hardness|硬度
corrosion resistance|耐腐蚀性
revision history|修订记录
`,
  '编程与 SQL': `
database|数据库
schema|架构，模式
column|列
row|行
record|记录
view|视图
trigger|触发器
cursor|游标
aggregate function|聚合函数
window function|窗口函数
subquery|子查询
inner join|内连接
left join|左连接
clustered index|聚集索引
nonclustered index|非聚集索引
full table scan|全表扫描
index seek|索引查找
index scan|索引扫描
temporary table|临时表
common table expression|公用表表达式
isolation level|隔离级别
rollback|回滚
backup|备份
restore|还原，恢复
replication|复制
transaction log|事务日志
connection pool|连接池
parameter|参数
permission|权限
access denied|访问被拒绝
syntax error|语法错误
stack trace|堆栈跟踪
breakpoint|断点
debugging|调试
compiler|编译器
runtime|运行时
callback|回调
interface|接口
inheritance|继承
encapsulation|封装
cache|缓存
middleware|中间件
endpoint|端点
payload|载荷，请求或响应的主体数据
version control|版本控制
merge conflict|合并冲突
code review|代码审查
unit test|单元测试
regression test|回归测试
release notes|发行说明
`
}

// Each pair of consecutive entries in 易混词 contrasts two different uses.
export const topics: Record<string, string> = {
  日常英语: `
arrange|安排|Can we arrange a meeting for Friday?|我们能安排周五开会吗？
available|有空的，可用的|Is this seat still available?|这个座位还空着吗？
appointment|预约|I have an appointment this afternoon.|我今天下午有个预约。
convenient|方便的|Is tomorrow morning convenient for you?|明天上午你方便吗？
receipt|收据|Keep the receipt for your records.|保留收据以备查阅。
delivery|配送，交付|The delivery arrived a day early.|货物提前了一天送到。
refund|退款|I would like a full refund.|我想申请全额退款。
replace|替换|We need to replace the battery.|我们得换电池了。
reasonable|合理的|That sounds like a reasonable price.|这个价格听起来很合理。
recommend|推荐|Which route would you recommend?|你推荐哪条路线？
approach|方法，接近|We tried a different approach.|我们尝试了另一种方法。
improve|改善|Reading can improve your vocabulary.|阅读能扩大你的词汇量。
predict|预测|It is hard to predict demand.|需求很难预测。
achieve|实现|We can achieve this goal together.|我们可以一起实现这个目标。
consider|考虑|Please consider the other options.|请考虑其他选择。
despite|尽管|We went outside despite the rain.|尽管下雨我们还是出门了。
regular|定期的，常规的|Take regular breaks during the day.|白天要定时休息。
reduce|减少|This change should reduce waste.|这项改动应该能减少浪费。
afford|负担得起|We cannot afford another delay.|我们经不起再一次延误。
remind|提醒|Please remind me to call Jack.|请提醒我给杰克打电话。
`,
  变压器与电气: `
transformer|变压器|The transformer supplies power to the building.|这台变压器给大楼供电。
winding|绕组|The primary winding has more turns.|一次绕组的匝数更多。
insulation|绝缘，绝缘材料|The insulation covers the copper wire.|绝缘层包覆着铜线。
magnetic core|磁芯，铁芯|The magnetic core guides the flux.|磁芯引导磁通。
voltage|电压|The output voltage remains stable.|输出电压保持稳定。
current|电流，当前的|The current increases with the load.|电流随负载增加而增大。
frequency|频率|The rated frequency is fifty hertz.|额定频率为五十赫兹。
resistance|电阻，阻力|Temperature affects the resistance of copper.|温度影响铜的电阻。
impedance|阻抗|The report lists the measured impedance.|报告列出了实测阻抗。
leakage inductance|漏感|Winding geometry affects leakage inductance.|绕组的几何形状会影响漏感。
temperature rise|温升|Record the temperature rise during the test.|记录试验期间的温升。
creepage distance|爬电距离|The drawing shows the creepage distance.|图纸上标出了爬电距离。
electrical clearance|电气间隙|The engineer checked the electrical clearance.|工程师检查了电气间隙。
dielectric strength|介电强度|Moisture can reduce dielectric strength.|潮气可能降低介电强度。
rated capacity|额定容量|The nameplate shows the rated capacity.|铭牌标明了额定容量。
no-load loss|空载损耗|The new core reduces no-load loss.|新铁芯降低了空载损耗。
flux density|磁通密度|The chart shows the peak flux density.|图表显示峰值磁通密度。
conductor|导体|Copper is a good conductor.|铜是良导体。
terminal|接线端子，终端|Each terminal has a label.|每个接线端子都有标识。
bobbin|线圈骨架|The coil fits around the bobbin.|线圈套在线圈骨架上。
lamination|叠片，层压|Each lamination has a thin coating.|每张叠片都有薄涂层。
tap changer|分接开关|The manual describes the tap changer.|手册介绍了分接开关。
short circuit|短路|A damaged cable caused a short circuit.|受损的电缆引起了短路。
efficiency|效率|The chart compares efficiency at different loads.|该图比较不同负载下的效率。
`,
  机械与结构: `
tolerance|公差，容差|The dimensions are within tolerance.|这些尺寸在公差范围内。
dimension|尺寸，维度|Check each dimension against the drawing.|对照图纸检查每个尺寸。
chamfer|倒角|Add a chamfer to this edge.|给这条边加一个倒角。
fillet|圆角|A small fillet connects the two faces.|两个面由一个小圆角连接。
interference fit|过盈配合|The design specifies an interference fit.|设计指定了过盈配合。
clearance fit|间隙配合|The sleeve requires a clearance fit.|该套筒需要间隙配合。
surface roughness|表面粗糙度|The inspector measured the surface roughness.|检验员测量了表面粗糙度。
perpendicularity|垂直度|Check the perpendicularity of the bracket.|检查支架的垂直度。
concentricity|同心度|The report includes a concentricity measurement.|报告包含同心度测量数据。
deformation|变形|The load caused permanent deformation.|载荷造成了永久变形。
tensile strength|抗拉强度|The alloy has high tensile strength.|该合金的抗拉强度很高。
assembly|装配，组件|The assembly consists of four parts.|这个组件由四个零件组成。
bracket|支架|The bracket supports the motor.|支架支撑着电机。
thickness|厚度|Measure the thickness of the plate.|测量板材的厚度。
diameter|直径|The inner diameter is ten millimeters.|内径为十毫米。
fastener|紧固件|Each fastener has a part number.|每个紧固件都有零件编号。
alignment|对齐，校准|Check the alignment of the shafts.|检查轴的对中情况。
fixture|夹具|The fixture holds the part in place.|夹具将零件固定在原位。
prototype|原型，样机|The first prototype passed the test.|第一台样机通过了测试。
bill of materials|物料清单|Please update the bill of materials.|请更新物料清单。
`,
  '编程与 SQL': `
dependency|依赖项|This package has one external dependency.|这个包有一个外部依赖项。
exception|异常，例外|The method throws an exception.|这个方法会抛出异常。
authentication|身份验证|The service requires authentication.|这项服务需要身份验证。
authorization|授权|This action requires additional authorization.|此操作需要额外授权。
asynchronous|异步的|The function makes an asynchronous request.|该函数发起一个异步请求。
transaction|事务，交易|The transaction failed and was rolled back.|该事务失败并已回滚。
constraint|约束|The new value violates a constraint.|新值违反了一项约束。
concurrency|并发|The team tested the application under high concurrency.|团队测试了应用在高并发下的表现。
repository|代码仓库|Clone the repository before you start.|开始前先克隆代码仓库。
deprecated|已弃用的|This method is now deprecated.|这个方法现已弃用。
query|查询|The query returns three rows.|该查询返回三行记录。
index|索引|An index can speed up this query.|索引可以加快这条查询。
primary key|主键|Each record has a unique primary key.|每条记录都有唯一的主键。
foreign key|外键|The foreign key links these tables.|外键关联了这些表。
stored procedure|存储过程|The stored procedure accepts two parameters.|该存储过程接收两个参数。
execution plan|执行计划|Compare the execution plan before and after the change.|比较改动前后的执行计划。
deadlock|死锁|The database detected a deadlock.|数据库检测到死锁。
timeout|超时|The client reported a connection timeout.|客户端报告连接超时。
branch|分支|Create a branch for this change.|为本次修改创建一个分支。
merge|合并|We can merge the changes today.|我们今天可以合并这些修改。
commit|提交|The latest commit fixes the bug.|最新提交修复了这个缺陷。
pull request|合并请求|Please review my pull request.|请审查我的合并请求。
deployment|部署|The deployment finished without errors.|部署已完成且没有报错。
configuration|配置|The configuration file is missing.|配置文件缺失。
`,
  商务邮件: `
confirm|确认|Please confirm the delivery date.|请确认交货日期。
attached|随附的|Please see the attached drawing.|请查看随附的图纸。
revise|修订|Could you revise the quotation?|你能修改报价单吗？
approval|批准|We are waiting for your approval.|我们正在等待你的批准。
specification|规格，技术规范|The specification has been updated.|技术规范已更新。
deadline|截止日期|Can we extend the deadline?|我们能延后截止日期吗？
feedback|反馈|Thank you for your helpful feedback.|感谢你提供的宝贵反馈。
clarify|澄清，说明|Could you clarify the last point?|能请你说明最后一点吗？
appreciate|感激，欣赏|We appreciate your prompt response.|感谢你及时回复。
schedule|日程，安排|The project is ahead of schedule.|项目进度提前了。
quotation|报价单|Please send us a revised quotation.|请给我们发送一份修改后的报价单。
requirement|要求|The sample meets this requirement.|样品符合这项要求。
discrepancy|差异，不一致|We found a discrepancy in the report.|我们发现报告中有一处不一致。
regarding|关于|I am writing regarding your order.|我写信是想谈谈你的订单。
follow up|跟进|I will follow up tomorrow.|我明天会跟进。
look forward to|期待|We look forward to hearing from you.|期待你的回复。
in advance|提前|Thank you in advance for your help.|预先感谢你的帮助。
on behalf of|代表|I am writing on behalf of our team.|我代表团队写这封邮件。
as agreed|按照约定|We shipped the sample as agreed.|我们已按约定发出样品。
let me know|告诉我|Please let me know if anything changes.|如有变化请告诉我。
`,
  易混词: `
affect|影响（动词）|Heat can affect the results.|高温会影响结果。
effect|影响，效果（名词）|The change had little effect.|这项改动几乎没有影响。
adapt|适应，改编|We must adapt to new conditions.|我们必须适应新条件。
adopt|采用，收养|We decided to adopt this method.|我们决定采用这种方法。
principle|原则，原理|The design follows a simple principle.|该设计遵循一个简单原理。
principal|主要的，校长|Cost is our principal concern.|成本是我们主要关注的问题。
complement|补充，使相得益彰|The two tools complement each other.|这两个工具互为补充。
compliment|赞美，称赞|She gave me a compliment.|她夸奖了我。
loose|松动的|One screw is loose.|一颗螺丝松了。
lose|失去，丢失|Do not lose the receipt.|别弄丢收据。
ensure|确保|Please ensure that the door is closed.|请确保门已关好。
insure|给……投保|We should insure the shipment.|我们应该给这批货投保。
accept|接受|Can you accept this offer?|你能接受这个提议吗？
except|除……之外|Everyone arrived except Tom.|除了汤姆以外大家都到了。
advice|建议（名词）|Thank you for your advice.|谢谢你的建议。
advise|建议（动词）|Please advise us on the next step.|请对下一步给我们一些建议。
stationary|静止的|The shaft remained stationary.|轴保持静止。
stationery|文具|We ordered some office stationery.|我们订购了一些办公文具。
personal|个人的|Please update your personal details.|请更新你的个人信息。
personnel|员工，人事部门|Only trained personnel may enter.|只有受过培训的人员可以进入。
`
}
