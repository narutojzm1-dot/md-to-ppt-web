# MD to PPT Web — 设计方案

## <response>
<probability>0.08</probability>
<text>
<idea>
**Design Movement**: Industrial Brutalism meets Terminal Aesthetics
**Core Principles**:
1. 原始感与功能性并重——界面如同一个专业工程师的工作台
2. 强对比度：黑底白字，配合高饱和度的橙色作为唯一强调色
3. 等宽字体贯穿全局，强化"代码工具"的身份认同
4. 无圆角、无阴影——直角矩形分割，棱角分明

**Color Philosophy**: 背景 #0D0D0D，文字 #F0F0F0，强调 #FF6B00（工程橙）
**Layout Paradigm**: 左侧固定配置栏（宽 320px），右侧全屏工作区，顶部极简标题栏
**Signature Elements**: 终端风格的输入框、ASCII 风格的分隔线、代码块高亮
**Interaction Philosophy**: 所有操作即时响应，无动画，强调效率
**Animation**: 无过渡动画，只有光标闪烁效果
**Typography System**: JetBrains Mono 等宽字体统一全局，标题 24px bold，正文 14px regular
</idea>
</text>
</response>

## <response>
<probability>0.07</probability>
<text>
<idea>
**Design Movement**: Glassmorphism + Deep Space Gradient
**Core Principles**:
1. 深邃的宇宙感背景（深蓝紫渐变）配合半透明毛玻璃卡片
2. 发光边框与微妙的内发光效果
3. 流体动画：卡片悬停时有轻微的光晕扩散
4. 数据流动感：背景中有缓慢移动的粒子效果

**Color Philosophy**: 背景 linear-gradient(135deg, #0A0E27, #1A0A3E)，卡片 rgba(255,255,255,0.05)，强调 #7C3AED + #06B6D4
**Layout Paradigm**: 单页垂直滚动，顶部 Hero 区，中部三栏功能区，底部操作区
**Signature Elements**: 毛玻璃卡片、发光边框、渐变文字
**Interaction Philosophy**: 鼠标悬停有光晕追踪效果，按钮点击有涟漪动画
**Animation**: framer-motion 驱动的弹性入场动画，卡片 hover 有 scale(1.02) + glow
**Typography System**: Space Grotesk 标题（粗体渐变色），Inter 正文，代码用 Fira Code
</idea>
</text>
</response>

## <response>
<probability>0.06</probability>
<text>
<idea>
**Design Movement**: Swiss International Style + Developer Tool Precision
**Core Principles**:
1. 严格的网格系统，8px 基准单位
2. 高信息密度但不拥挤——每个元素都有明确的视觉层级
3. 浅灰底色，深色文字，蓝色作为唯一行动色
4. 左侧配置面板 + 右侧编辑器的经典开发工具布局

**Color Philosophy**: 背景 #F8F9FA，面板 #FFFFFF，边框 #E2E8F0，行动色 #2563EB，代码区 #1E293B
**Layout Paradigm**: 三栏布局（配置 | 编辑器 | 预览），顶部导航栏，类 VS Code 风格
**Signature Elements**: 代码编辑器风格的文本区、步骤进度指示器、精准的 tooltip
**Interaction Philosophy**: 每个操作都有明确的状态反馈（loading/success/error）
**Animation**: 轻微的 fade-in 入场，loading 状态有骨架屏
**Typography System**: DM Sans 界面文字，JetBrains Mono 代码区，标题 20px 600，正文 14px 400
</idea>
</text>
</response>

---

## 选定方案：Swiss International Style + Developer Tool Precision（方案三）

理由：这是一个开发者工具，用户需要清晰的工作流引导和高效的操作体验。方案三的三栏布局最符合"配置 → 转换 → 预览"的工作流，高信息密度但不失优雅，与 VS Code 等主流开发工具的使用习惯高度契合。
