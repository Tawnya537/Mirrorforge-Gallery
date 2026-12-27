import type { StudioEntry } from '../types/entry';

export const SEED_ENTRIES: StudioEntry[] = [
  // --- AI Projects ---
  {
    id: 'entry_proj_arch_batch',
    authorId: 'curator-linyan',
    authorName: '林砚',
    entryType: 'project',
    title: 'ArchLight Studio：建筑光影 ComfyUI 批处理管线',
    summary:
      '将手绘平面草图与体块白模一键转为多时段（晨光、阴雨、蓝调暮色）电影级建筑表现图的自动化工作流与参数模板库。',
    content: `## 项目背景
传统建筑可视化在方案推敲阶段耗时过长，而直接用文生图又难以严格遵守立面开窗与柱网结构。本项目围绕 ComfyUI 搭建了一套面向建筑师与概念设计师的可控渲染管线。

## 核心工作流架构
- 线稿与深度双路约束：结合 LineArt 与 Depth Anything V2，确保体块透视零畸变
- 材质 LoRA 模块化切换：内置清水混凝土、杉木格栅、玄武岩与光学玻璃四套微调权重
- 时段光照预设矩阵：单次提交自动批量渲染日出、正午阴天、蓝调黄昏三组对比图

## 阶段性成果
已在实际概念提案中稳定输出 2048px 展板级图像，单方案探索时间从 2 天缩短至 40 分钟以内。`,
    category: '开源管线',
    status: 'active',
    coverUrl: '/src/assets/images/hero_architectural_monolith_1798232948086.jpg',
    demoUrl: 'https://zaojing.gallery/archlight',
    repoUrl: 'https://github.com/zaojing-studio/archlight-comfyui',
    promptSnippet:
      'Architectural brutalist concrete pavilion, [TIME_OF_DAY] natural lighting, strict vertical perspective, wet basalt courtyard reflection, 35mm anamorphic lens',
    techStack: ['ComfyUI', 'Flux.1 Dev', 'ControlNet Depth', 'Python'],
    tags: ['建筑可视化', 'ComfyUI', '批处理管线'],
    readingTime: '3 分钟阅读',
    visibility: 'public',
    createdAt: '2026-12-23T10:20:00.000Z',
    updatedAt: '2026-12-23T10:20:00.000Z',
    source: 'seed',
  },
  {
    id: 'entry_proj_storyboard_i2v',
    authorId: 'curator-linyan',
    authorName: '林砚',
    entryType: 'project',
    title: 'FrameBridge：AI 短片首尾帧一致性分镜工具',
    summary:
      '围绕 Runway Gen-3 与 Kling 1.6 的图生视频痛点，整理的一套「角色/场景锚定 + 运镜词典 + 帧间抗闪烁」短片制作手册与脚本。',
    content: `## 解决什么问题
生成式视频在超过 1 个镜头后最容易出现色温漂移、材质突变和节奏断裂。FrameBridge 将分镜脚本拆分成了可量化的首尾关键帧协议。

## 核心模块
- 镜头锚定卡：为每个场景固定色彩 LUT、焦段与环境雾浓度描述词
- 首尾帧过渡规范：在 Midjourney --cref 与 Flux Redux 之间维持主体几何一致
- 后期帧率统一：自动调用 Topaz Apollo 补帧并在 DaVinci Resolve 叠加统一胶片颗粒

## 下一步计划
正在补充 24 种经典电影机位（推轨、升降、手持跟拍）在不同视频模型中的响应对照表。`,
    category: '影像工具',
    status: 'completed',
    coverUrl: '/src/assets/images/work_viaduct_tram_film_1798232948621.jpg',
    demoUrl: 'https://zaojing.gallery/framebridge',
    repoUrl: 'https://github.com/zaojing-studio/framebridge-prompts',
    promptSnippet:
      '[START_FRAME] -> Slow lateral tracking camera along elevated viaduct, steady 40mm focal length, constant warm interior tungsten reflection on wet steel rails',
    techStack: ['Runway Gen-3', 'Kling 1.6', 'Midjourney v6.1', 'DaVinci Resolve'],
    tags: ['AI 短片', '首尾帧控制', '分镜工程'],
    readingTime: '3 分钟阅读',
    visibility: 'public',
    createdAt: '2026-12-19T15:00:00.000Z',
    updatedAt: '2026-12-19T15:00:00.000Z',
    source: 'seed',
  },
  {
    id: 'entry_proj_ceramic_lora',
    authorId: 'curator-linyan',
    authorName: '林砚',
    entryType: 'project',
    title: '东方器物材质微调集：青瓷、和纸与冷灰石',
    summary:
      '自采 180 张博物馆微距摄影数据集训练的 Flux LoRA 材质实验，专注还原开片冰裂纹、手工纸纤维与暗部哑光石材肌理。',
    content: `## 数据集构建思路
与其追求大而全的「国风大模型」，不如针对 3 种高频材质做极小而精的微距 LoRA。所有训练图均在统一侧逆光条件下拍摄并人工撰写结构化材质标注。

## 训练配置要点
- 分辨率分桶：1024×1024 与 768×1024 混合训练，保留微距浅景深
- 触发词解耦：将「釉面冰裂」「器皿形态」「展台石材」拆成独立短语，方便与现代建筑混搭
- 权重建议：日常出图控制在 0.45–0.65，避免过度抢占构图自由度`,
    category: '模型微调',
    status: 'experiment',
    coverUrl: '/src/assets/images/work_porcelain_botanical_1798232948936.jpg',
    demoUrl: '',
    repoUrl: 'https://github.com/zaojing-studio/material-lora-notes',
    promptSnippet:
      'celadon_ice_crackle glaze texture, tactile mineral micro-fissures, museum softbox chiaroscuro lighting, medium format macro lens',
    techStack: ['Flux.1 Dev', 'Kohya / ai-toolkit', 'LoRA Training'],
    tags: ['LoRA 训练', '材质美学', '东方器物'],
    readingTime: '2 分钟阅读',
    visibility: 'public',
    createdAt: '2026-12-14T11:30:00.000Z',
    updatedAt: '2026-12-14T11:30:00.000Z',
    source: 'seed',
  },

  // --- Articles & Methodology Essays ---
  {
    id: 'entry_art_prompt_architecture',
    authorId: 'curator-linyan',
    authorName: '林砚',
    entryType: 'article',
    title: '去 AI 塑料感指南：如何用物理光影语言重写视觉提示词',
    summary:
      '为什么堆砌「8k, masterpiece, ultra realistic」反而会触发廉价 CG 感？本文从摄影布光、介质折射与暗部留白三个维度拆解高质感提示词公式。',
    content: `## 为什么「高清形容词」正在毁掉画面
许多创作者习惯在提示词末尾加上一长串质量词，但新一代扩散模型（如 Flux.1 与 Midjourney v6.1）对这些空洞修饰词极为敏感，往往会过度锐化边缘并拉高饱和度，制造出类似游戏引擎渲染的「塑料光泽」。

## 用光学与物理材质替代抽象赞美
真正决定画廊级质感的是光线如何穿过介质以及表面如何散射光线。建议将提示词拆分为四个稳定层：

- 空间与主体几何：明确结构比例与构图视角（如 wide architectural elevation, low-angle shot）
- 真实材料与微小瑕疵：加入 tactile, matte plaster, honed slate, fine hairline crackle 等微表面词
- 单一主光源方向：描述 raking morning sunlight 或 overcast coastal mist，避免多色霓虹混光
- 光学器材与暗部控制：用 50mm tilt-shift、subtle 35mm film grain 约束景深和颗粒

## 可直接复用的光影结构模板
\`\`\`prompt
[Subject & Spatial Composition], crafted from [Tactile Raw Materials],
illuminated by [Single Directional Natural Light] casting crisp shadows on [Surface],
captured on medium format camera, restrained monochrome-tinted palette,
natural micro-contrast, subtle film grain
\`\`\`

## 小结
少写「好看」，多写「光从哪里来、照在什么材质上、阴影落在哪里」。当提示词具备物理自洽性，哪怕只有四十个词也能得到极克制的高级画面。`,
    category: '提示词方法论',
    status: 'published',
    coverUrl: '/src/assets/images/work_ink_glass_topography_1798232947807.jpg',
    demoUrl: '',
    repoUrl: '',
    promptSnippet:
      'raking morning sunlight casting precise geometric lattice shadows across honed dark slate, matte natural surface reflection, Leica 35mm editorial monograph',
    techStack: ['Flux.1 Dev', 'Midjourney v6.1'],
    tags: ['提示词工程', '摄影布光', '去塑料感'],
    readingTime: '5 分钟阅读',
    visibility: 'public',
    createdAt: '2026-12-21T09:00:00.000Z',
    updatedAt: '2026-12-21T09:00:00.000Z',
    source: 'seed',
  },
  {
    id: 'entry_art_i2v_camera_grammar',
    authorId: 'curator-linyan',
    authorName: '林砚',
    entryType: 'article',
    title: '图生视频的「减法运镜」：Kling 与 Runway 实战对比复盘',
    summary:
      '在 5–10 秒的生成式短片里，同时驱动主体动作与复杂摇镜几乎必然导致结构崩坏。这篇笔记记录了我总结的「动静分离」运镜法则。',
    content: `## 核心原则：一个镜头只做一件事
在实拍电影中，克制的慢推镜往往比花哨的 360 度环绕更有叙事张力；在 AI 视频生成里更是如此。只要画面中同时存在「大幅人物走动 + 快速推拉 + 复杂光影变化」，模型就会在时间维度上丢失几何一致性。

## 动静分离的两种安全配方
- 建筑静止 + 环境微动：锁定建筑或雕塑主体静止，仅让海雾、雨滴倒影、树影或云层缓慢流动（适合 Kling 1.6 Pro）
- 轨道匀速 + 主体恒速：通过首尾帧约束明确起点与终点位置，用平稳侧移跟拍连接两帧（适合 Runway Gen-3 Alpha Turbo）

## 常用低失真运镜词片段
\`\`\`text
Slow steady dolly-in at walking pace, locked architectural verticals,
subtle ambient mist drift across foreground, zero sudden zoom, 24fps cinema cadence
\`\`\`

## 后期收尾建议
生成视频出片后不要急着直接拼接。在剪辑软件中统一做 105% 轻微裁切防边缘果冻、统一暗部黑位并叠加同一套细颗粒，能让不同模型生成的镜头瞬间拥有同一部电影的呼吸感。`,
    category: '影像工作流',
    status: 'published',
    coverUrl: '/src/assets/images/work_viaduct_tram_film_1798232948621.jpg',
    demoUrl: '',
    repoUrl: '',
    promptSnippet:
      'Slow steady dolly-in, locked architectural verticals, subtle ambient mist drift across foreground, 24fps cinema cadence',
    techStack: ['Kling 1.6', 'Runway Gen-3', 'DaVinci Resolve'],
    tags: ['图生视频', '运镜语法', '工作流复盘'],
    readingTime: '6 分钟阅读',
    visibility: 'public',
    createdAt: '2026-12-16T18:30:00.000Z',
    updatedAt: '2026-12-16T18:30:00.000Z',
    source: 'seed',
  },
  {
    id: 'entry_art_comfyui_modular',
    authorId: 'curator-linyan',
    authorName: '林砚',
    entryType: 'article',
    title: '给个人创作者的 ComfyUI 节点整理术：告别意大利面连线',
    summary:
      '当你的工作流超过 30 个节点，三周后自己都看不懂当时为什么这样连。分享我把复杂管线拆解成 4 个标准模块群组的习惯。',
    content: `## 为什么要模块化归档工作流
AI 创作真正的壁垒往往不是某一张偶然抽卡成功的图，而是「一周后换一个主题依然能稳定复现同等审美」的管线结构。

## 我的四段式节点分区法
- 01 输入与约束区（Input & Control）：统一放置底图、LineArt/Depth 预处理器与姿态参考
- 02 风格与材质区（Style & LoRA）：集中管理主模型、IP-Adapter 与材质 LoRA 开关
- 03 潜空间采样区（Core Sampling）：只保留种子、步数、CFG 与采样器核心变量
- 04 精修与输出区（Upscale & Output）：负责局部重绘、4x 超分与自动命名归档

## 归档习惯
每完成一件满意的作品，我会立刻导出 API JSON 并同步记录 3–4 条人话步骤摘要。这样在画廊里回看时，既能一秒看懂创作思路，也能随时下载 JSON 一键复原。`,
    category: '节点工程',
    status: 'published',
    coverUrl: '/src/assets/images/work_timber_tea_pavilion_1798232950997.jpg',
    demoUrl: '',
    repoUrl: '',
    promptSnippet: '',
    techStack: ['ComfyUI', 'Flux.1 Dev'],
    tags: ['ComfyUI', '工作流管理', '效率体系'],
    readingTime: '4 分钟阅读',
    visibility: 'public',
    createdAt: '2026-12-11T13:45:00.000Z',
    updatedAt: '2026-12-11T13:45:00.000Z',
    source: 'seed',
  },

  // --- Creative Ideas & Spark Notes ---
  {
    id: 'entry_idea_caustic_shadow',
    authorId: 'curator-linyan',
    authorName: '林砚',
    entryType: 'idea',
    title: '尝试用「光学玻璃焦散阴影」替代背景装饰元素',
    summary: '在极简白墙空间里，主体本身保持克制，只让光线穿过厚玻璃或水面在墙面投射复杂纹理。',
    content:
      '最近在美术馆看展时发现，真正让画面耐看的往往不是物体有多复杂，而是光线穿透半透明介质后在素净墙面上形成的二次投影。下一步准备用 Flux Fill 单独重绘阴影区域，把「焦散折射」做成一组 6 张的系列静物。',
    category: '视觉灵感',
    status: 'note',
    coverUrl: '',
    demoUrl: '',
    repoUrl: '',
    promptSnippet:
      'intricate optical glass caustic light refraction patterns dancing across a bare matte white gallery plinth',
    techStack: ['Flux Fill', 'ComfyUI'],
    tags: ['焦散光影', '极简静物'],
    readingTime: '1 分钟阅读',
    visibility: 'public',
    createdAt: '2026-12-24T20:15:00.000Z',
    updatedAt: '2026-12-24T20:15:00.000Z',
    source: 'seed',
  },
  {
    id: 'entry_idea_dual_pass_denoise',
    authorId: 'curator-linyan',
    authorName: '林砚',
    entryType: 'idea',
    title: '工作流构想：先用低步数黑白构图定骨，再二阶段上色',
    summary: '很多构图问题在彩色阶段会被颜色干扰判断，准备做一个先出素描明暗稿再走 ControlNet 渲染的双通道工作流。',
    content:
      '如果第一阶段强制模型用单色炭笔/银盐黑白输出，只检查画面三分法、明暗剪影与视觉重心，筛选通过后再接入第二阶段材质渲染与色温控制，废片率预计能降一半。',
    category: '工作流构想',
    status: 'note',
    coverUrl: '',
    demoUrl: '',
    repoUrl: '',
    promptSnippet:
      'Pass 1: high-contrast monochrome chiaroscuro composition study -> Pass 2: Depth + Canny guided photorealistic architectural rendering',
    techStack: ['ComfyUI', 'ControlNet'],
    tags: ['双阶段采样', '构图控制'],
    readingTime: '1 分钟阅读',
    visibility: 'public',
    createdAt: '2026-12-22T22:40:00.000Z',
    updatedAt: '2026-12-22T22:40:00.000Z',
    source: 'seed',
  },
  {
    id: 'entry_idea_sound_driven_reel',
    authorId: 'curator-linyan',
    authorName: '林砚',
    entryType: 'idea',
    title: '把环境白噪音（雨声、木门吱呀、海浪）作为 AI 短片的剪辑节拍',
    summary: '无声的 AI 视频总显得漂浮，先做声音设计再反推 8 秒镜头时长会真实很多。',
    content:
      '准备在下一部《雨夜茶室》短片里反过来操作：先录好 30 秒雨打青瓦与烧水沸腾的环境音轨，根据声音起伏切分 4 个镜头的精准秒数，再去生成对应节奏的图生视频片段。',
    category: '实验复盘',
    status: 'note',
    coverUrl: '',
    demoUrl: '',
    repoUrl: '',
    promptSnippet: '',
    techStack: ['Kling 1.6', 'Sound Design'],
    tags: ['声音叙事', '短片节奏'],
    readingTime: '1 分钟阅读',
    visibility: 'public',
    createdAt: '2026-12-17T21:10:00.000Z',
    updatedAt: '2026-12-17T21:10:00.000Z',
    source: 'seed',
  },
];
