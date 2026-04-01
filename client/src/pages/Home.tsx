import { useState, useRef, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Settings,
  Upload,
  Wand2,
  Copy,
  Download,
  FileText,
  ChevronRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  Code2,
  Zap,
  Info,
} from "lucide-react";
import OpenAI from "openai";

// ─── Prompt 核心逻辑（与 Python 脚本保持一致）────────────────────────────────
const MARP_CONVERSION_PROMPT = `你是一个专业的 PPT 演示文稿策划专家和 Markdown 工程师。
你的任务是将用户提供的长篇 Markdown 文档，转换为可以直接使用 Marp (Markdown Presentation Ecosystem) 渲染的高质量演示文稿源码。

【Marp 基础语法要求】
1. 必须在文件头部添加 YAML frontmatter，格式如下：
---
marp: true
theme: default
paginate: true
---
2. 使用 \`---\` 来分隔每一页幻灯片。
3. 可以在特定页面使用局部指令，例如 \`<!-- backgroundColor: #f0f4f8 -->\` 来改变背景色。

【内容转换策略（核心！）】
1. 结构化重构：
   - 提取原文的 H1/H2 作为幻灯片标题。
   - 标题必须是一个洞察或结论，而非简单的标签。
   - 每页保留 3-5 个核心要点，删除冗长描述。
   - 总页数控制在 10-15 页之间，确保节奏紧凑。

2. 精准可视化（Marp 原生支持）：
   - 如果原文有流程描述、架构关系，必须使用 Mermaid 语法块在幻灯片中绘制图表。
   - 如果原文有数据对比或表格，保留 Markdown 表格格式。

3. 伪代码与代码展示：
   - 保留原文中的关键代码片段，使用标准 Markdown 代码块，确保语法高亮。
   - 代码过长时，只保留最核心的逻辑，其余用注释省略。

4. 视觉节奏：
   - 首页必须是封面（大标题 + 副标题 + 简短说明）。
   - 第二页为目录页，列出所有章节。
   - 结尾必须有一张"感谢聆听 / Q&A"的结束页。

【输出要求】
- 只输出 Marp Markdown 源码，不要包含任何解释性文字。
- 不要用 \`\`\`markdown 代码块包裹输出内容，直接输出原始 Markdown 文本。`;

// ─── 本地存储 key ─────────────────────────────────────────────────────────────
const STORAGE_KEY = "md2ppt_config";

interface Config {
  apiKey: string;
  baseUrl: string;
  model: string;
}

function loadConfig(): Config {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { apiKey: "", baseUrl: "", model: "gpt-4o" };
}

function saveConfig(cfg: Config) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
}

// ─── 主组件 ───────────────────────────────────────────────────────────────────
export default function Home() {
  const [config, setConfig] = useState<Config>(loadConfig);
  const [mdContent, setMdContent] = useState("");
  const [marpContent, setMarpContent] = useState("");
  const [fileName, setFileName] = useState("");
  const [converting, setConverting] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1); // 1=配置, 2=上传, 3=结果
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 持久化配置
  useEffect(() => {
    saveConfig(config);
  }, [config]);

  // 处理文件上传
  const handleFile = useCallback((file: File) => {
    if (!file.name.endsWith(".md") && !file.name.endsWith(".markdown")) {
      toast.error("请上传 .md 或 .markdown 格式的文件");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      setMdContent(e.target?.result as string);
      setFileName(file.name);
      setStep(2);
      toast.success(`已加载：${file.name}`);
    };
    reader.readAsText(file, "utf-8");
  }, []);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  // 调用 OpenAI 兼容 API 进行转换
  const handleConvert = async () => {
    if (!config.apiKey.trim()) {
      toast.error("请先填写 API Key");
      return;
    }
    if (!config.model.trim()) {
      toast.error("请填写模型 ID");
      return;
    }
    if (!mdContent.trim()) {
      toast.error("请先上传或粘贴 Markdown 内容");
      return;
    }

    setConverting(true);
    setMarpContent("");

    try {
      const clientOptions: ConstructorParameters<typeof OpenAI>[0] = {
        apiKey: config.apiKey,
        dangerouslyAllowBrowser: true,
      };
      if (config.baseUrl.trim()) {
        clientOptions.baseURL = config.baseUrl.trim().replace(/\/$/, "");
      }

      const client = new OpenAI(clientOptions);

      const response = await client.chat.completions.create({
        model: config.model.trim(),
        messages: [
          { role: "system", content: MARP_CONVERSION_PROMPT },
          { role: "user", content: mdContent },
        ],
        temperature: 0.7,
        max_tokens: 4096,
      });

      let result = response.choices[0]?.message?.content?.trim() ?? "";

      // 清理可能的代码块包裹
      for (const prefix of ["```markdown\n", "```marp\n", "```\n"]) {
        if (result.startsWith(prefix)) {
          result = result.slice(prefix.length);
          break;
        }
      }
      if (result.endsWith("```")) result = result.slice(0, -3).trimEnd();

      setMarpContent(result);
      setStep(3);
      toast.success("转换成功！Marp 源码已生成。");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`转换失败：${msg}`);
    } finally {
      setConverting(false);
    }
  };

  // 复制到剪贴板
  const handleCopy = () => {
    navigator.clipboard.writeText(marpContent);
    toast.success("已复制到剪贴板");
  };

  // 下载 .md 文件
  const handleDownload = () => {
    const blob = new Blob([marpContent], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName ? fileName.replace(/\.md$/, "_marp.md") : "presentation_marp.md";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("文件已下载");
  };

  const configComplete = config.apiKey.trim() && config.model.trim();
  const canConvert = configComplete && mdContent.trim();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── 顶部导航栏 ── */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
              <Zap className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-foreground tracking-tight">MD to PPT</span>
            <Badge variant="secondary" className="text-xs font-mono">v2.0</Badge>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="hidden sm:inline">基于 OpenAI 兼容 API + Marp CLI</span>
            <a
              href="https://marp.app"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline text-xs"
            >
              Marp 文档 →
            </a>
          </div>
        </div>
      </header>

      {/* ── 主体三栏布局 ── */}
      <div className="flex flex-1 overflow-hidden" style={{ height: "calc(100vh - 56px)" }}>

        {/* ── 左栏：配置面板 ── */}
        <aside className="w-72 border-r border-border bg-card flex flex-col overflow-y-auto shrink-0">
          <div className="p-4 border-b border-border">
            <div className="flex items-center gap-2 mb-1">
              <Settings className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-semibold">供应商配置</span>
            </div>
            <p className="text-xs text-muted-foreground">配置您的 AI Hub 地址和密钥</p>
          </div>

          <div className="p-4 space-y-4 flex-1">
            {/* API Key */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <span className="step-badge">1</span>
                <Label className="text-xs font-medium">API Key</Label>
              </div>
              <Input
                type="password"
                placeholder="sk-xxxxxxxxxxxxxxxx"
                value={config.apiKey}
                onChange={(e) => setConfig((c) => ({ ...c, apiKey: e.target.value }))}
                className="font-mono text-xs h-8"
              />
            </div>

            {/* Base URL */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <span className="step-badge">2</span>
                <Label className="text-xs font-medium">供应商地址 (Base URL)</Label>
              </div>
              <Input
                placeholder="https://your-hub.com/v1"
                value={config.baseUrl}
                onChange={(e) => setConfig((c) => ({ ...c, baseUrl: e.target.value }))}
                className="font-mono text-xs h-8"
              />
              <p className="text-xs text-muted-foreground">
                留空则使用 OpenAI 官方地址
              </p>
            </div>

            {/* Model ID */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <span className="step-badge">3</span>
                <Label className="text-xs font-medium">模型 ID</Label>
              </div>
              <Input
                placeholder="gpt-4o / deepseek-chat / ..."
                value={config.model}
                onChange={(e) => setConfig((c) => ({ ...c, model: e.target.value }))}
                className="font-mono text-xs h-8"
              />
            </div>

            <Separator />

            {/* 配置状态 */}
            <div className={`flex items-center gap-2 text-xs rounded-md px-3 py-2 ${configComplete ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
              {configComplete
                ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                : <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
              {configComplete ? "配置完成，可以开始转换" : "请填写 API Key 和模型 ID"}
            </div>

            {/* 常见供应商提示 */}
            <div className="bg-muted/50 rounded-md p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Info className="w-3.5 h-3.5" />
                常见供应商示例
              </div>
              {[
                { name: "DeepSeek", url: "https://api.deepseek.com", model: "deepseek-chat" },
                { name: "智谱 GLM", url: "https://open.bigmodel.cn/api/paas/v4/", model: "glm-4-flash" },
                { name: "月之暗面", url: "https://api.moonshot.cn/v1", model: "moonshot-v1-8k" },
              ].map((p) => (
                <button
                  key={p.name}
                  onClick={() => setConfig((c) => ({ ...c, baseUrl: p.url, model: p.model }))}
                  className="w-full text-left text-xs text-primary hover:text-primary/80 hover:bg-accent rounded px-1.5 py-1 transition-colors"
                >
                  <span className="font-medium">{p.name}</span>
                  <span className="text-muted-foreground ml-1 font-mono">{p.model}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* ── 中栏：Markdown 输入 ── */}
        <div className="flex-1 flex flex-col border-r border-border overflow-hidden min-w-0">
          <div className="p-3 border-b border-border bg-card flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-semibold">Markdown 输入</span>
              {fileName && (
                <Badge variant="outline" className="text-xs font-mono max-w-[180px] truncate">
                  {fileName}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".md,.markdown"
                onChange={onFileChange}
                className="hidden"
              />
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs gap-1.5"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-3.5 h-3.5" />
                上传文件
              </Button>
            </div>
          </div>

          {/* 拖拽上传区 / 编辑器 */}
          <div className="flex-1 p-3 overflow-hidden flex flex-col gap-2">
            {!mdContent ? (
              <div
                className={`flex-1 border-2 border-dashed rounded-lg flex flex-col items-center justify-center gap-3 cursor-pointer transition-all ${isDragOver ? "drop-zone-active" : "border-border hover:border-primary/40 hover:bg-accent/30"}`}
                onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={onDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                  <Upload className="w-5 h-5 text-muted-foreground" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium">拖拽 Markdown 文件到此处</p>
                  <p className="text-xs text-muted-foreground mt-1">或点击选择文件 (.md / .markdown)</p>
                </div>
              </div>
            ) : (
              <textarea
                className="code-editor flex-1 w-full"
                value={mdContent}
                onChange={(e) => setMdContent(e.target.value)}
                spellCheck={false}
              />
            )}

            {/* 转换按钮 */}
            <Button
              onClick={handleConvert}
              disabled={!canConvert || converting}
              className="w-full gap-2 h-9"
            >
              {converting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  正在转换，请稍候...
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4" />
                  一键转换为 Marp PPT
                  <ChevronRight className="w-4 h-4 ml-auto" />
                </>
              )}
            </Button>
          </div>
        </div>

        {/* ── 右栏：Marp 源码预览 ── */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <div className="p-3 border-b border-border bg-card flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-semibold">Marp 源码输出</span>
              {marpContent && (
                <Badge className="text-xs bg-green-100 text-green-700 border-green-200">
                  已生成
                </Badge>
              )}
            </div>
            {marpContent && (
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5" onClick={handleCopy}>
                  <Copy className="w-3.5 h-3.5" />
                  复制
                </Button>
                <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5" onClick={handleDownload}>
                  <Download className="w-3.5 h-3.5" />
                  下载 .md
                </Button>
              </div>
            )}
          </div>

          <div className="flex-1 p-3 overflow-hidden flex flex-col gap-2">
            {!marpContent ? (
              <div className="flex-1 border border-dashed border-border rounded-lg flex flex-col items-center justify-center gap-3">
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                  <Eye className="w-5 h-5 text-muted-foreground" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-muted-foreground">等待转换结果</p>
                  <p className="text-xs text-muted-foreground mt-1">配置 API 并上传 Markdown 后点击转换</p>
                </div>
              </div>
            ) : (
              <textarea
                className="code-editor flex-1 w-full"
                value={marpContent}
                onChange={(e) => setMarpContent(e.target.value)}
                spellCheck={false}
              />
            )}

            {/* 渲染指引 */}
            {marpContent && (
              <div className="bg-muted/60 rounded-md p-3 space-y-2">
                <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-primary" />
                  下一步：用 Marp CLI 渲染为最终文件
                </p>
                <div className="space-y-1">
                  {[
                    { label: "导出 PDF", cmd: "npx @marp-team/marp-cli@latest 输出.md --pdf" },
                    { label: "导出 PPTX", cmd: "npx @marp-team/marp-cli@latest 输出.md --pptx" },
                    { label: "导出 HTML", cmd: "npx @marp-team/marp-cli@latest 输出.md --html" },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground w-16 shrink-0">{item.label}</span>
                      <code
                        className="text-xs font-mono bg-card border border-border rounded px-2 py-0.5 flex-1 truncate cursor-pointer hover:bg-accent transition-colors"
                        onClick={() => { navigator.clipboard.writeText(item.cmd); toast.success(`已复制 ${item.label} 命令`); }}
                        title="点击复制"
                      >
                        {item.cmd}
                      </code>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
