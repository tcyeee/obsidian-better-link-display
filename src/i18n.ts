import { moment } from "obsidian";

export type Language = "en" | "zh";

export const LANGUAGES: readonly Language[] = ["en", "zh"] as const;

/**
 * Every user-facing string in the plugin. English is the source of truth: the
 * other tables are typed against it, so a key added here fails to compile until
 * it has been translated everywhere.
 */
const en = {
	"general.heading": "General",
	"general.language.name": "Language",

	"language.en": "English",
	"language.zh": "中文",

	"appearance.heading": "Appearance",
	"appearance.preview.name": "Preview",
	"appearance.preview.desc": "How a formatted link looks in a note with the options below.",
	"appearance.preview.sample": "Example Site",
	"appearance.background.name": "Background",
	"appearance.background.desc":
		"Give formatted links a light grey rounded background in notes.",
	"appearance.border.name": "Border",
	"appearance.border.desc": "Give formatted links a light grey border in notes.",

	"service.heading": "Lookup service",
	"token.setup.name": "Access token required",
	"token.setup.desc":
		"Links cannot be formatted until an access token is set below. Follow the two steps to get one.",
	"token.name": "Access token",
	"token.desc":
		"Read-only token used to query page titles and icons. It cannot read or modify your bookmarks or account data.",
	"token.steps.heading": "How to get one:",
	// `{site}` is left as-is by `t()` and replaced with a link by the settings
	// tab, so the address is clickable rather than something to retype.
	"token.steps.login": "Log in to {site}.",
	"token.steps.fallback": " If unavailable, sign in at ",
	"token.steps.generate": "Open Settings → AccessToken and click Generate Token, then paste it here.",
	"token.placeholder": "Paste your access token",
	"token.test": "Test",
	"token.testing": "Testing…",
	"token.success": "Success",
	"token.failure": "Failed",

	"test.empty": "Better Link Display: paste an access token before testing it.",
	"test.ok": "Better Link Display: the access token works.",
	"test.auth": "Better Link Display: the access token is invalid or has been revoked.",
	"test.unreachable":
		"Better Link Display: no response from Bookmarkify. Check your network connection.",
	"test.server": "Better Link Display: Bookmarkify answered with an error. Try again later.",
	"test.timeout": "Better Link Display: no answer within {seconds} seconds. Try again.",

	"command.formatLink": "Format link under cursor",
	"button.format": "Format",
	"button.reformat": "Reformat",
	"button.reset": "Reset",
	"button.customName": "Custom name",
	"button.copyLink": "Copy link",
	"button.save": "Save",
	"button.cancel": "Cancel",
	"customName.label": "Title",
	"customName.placeholder": "Enter a custom title",
	"customName.changed": "Better Link Display: the link changed or its editor was closed. Please open the link's menu again.",

	"failure.unconfigured":
		"Better Link Display: set the access token in Settings → Better Link Display first.",
	"failure.auth":
		"Better Link Display: the access token is invalid or has been revoked. Generate a new one and paste it into settings.",
	"failure.unreachable":
		"Better Link Display: no response from Bookmarkify. Check your network connection.",
	"failure.server": "Better Link Display: Bookmarkify answered with an error. Try again later.",
	"failure.unresolved":
		"Better Link Display: the service could not read this page's title. The site may be blocking it.",
	"failure.timeout":
		"Better Link Display: no answer within {seconds} seconds. The link was left unchanged.",

	"appGrid.heading": "Bookmark grid",
	"appGrid.location.name": "Cache location",
	"appGrid.location.desc":
		"Vault-relative folder where the bookmark grid code block caches icons and titles.",
	"appGrid.cache.name": "Cache",
	"appGrid.cache.desc": "Icons and titles already looked up for bookmark grid blocks.",
	"appGrid.cache.clear": "Clear cache",
	"appGrid.cache.clearFailed": "Better Link Display: could not clear the bookmark grid cache.",
	"appGrid.cache.sizeUnknown": "unknown",
	"appGrid.insertMenu": "Insert bookmark view",
	"appGrid.add.aria": "Add a bookmark",
	"appGrid.add.title": "Add a bookmark",
	"appGrid.add.label": "Domain or URL",
	"appGrid.add.placeholder": "example.com",
	"appGrid.add.submit": "Add",
	"appGrid.menu.editName": "Edit name",
	"appGrid.menu.copyLink": "Copy link",
	"appGrid.menu.update": "Update bookmark",
	"appGrid.menu.delete": "Delete bookmark",
	"appGrid.menu.linkCopied": "Link copied to clipboard",
	"appGrid.editName.label": "Bookmark name",
	"appGrid.config.aria": "Configure bookmark grid appearance",
	"appGrid.config.iconSize": "Icon size",
	"appGrid.config.gap": "Spacing",
	"appGrid.config.size.xs": "XS",
	"appGrid.config.size.s": "S",
	"appGrid.config.size.m": "M",
	"appGrid.config.size.l": "L",
	"appGrid.config.size.xl": "XL",
	"appGrid.config.background": "Area background",
	"appGrid.config.background.none": "None",
	"appGrid.config.background.gray": "Light grey",
	"appGrid.config.background.beige": "Light dusty rose",
	"appGrid.config.appearance": "Appearance",
	"appGrid.config.appBackground": "Bookmark background",
	"appGrid.config.iconBackground": "Icon background",
} as const;

export type TranslationKey = keyof typeof en;

const zh: Record<TranslationKey, string> = {
	"general.heading": "通用",
	"general.language.name": "语言",

	"language.en": "English",
	"language.zh": "中文",

	"appearance.heading": "外观",
	"appearance.preview.name": "预览",
	"appearance.preview.desc": "按下面的选项，格式化后的链接在笔记中的样子。",
	"appearance.preview.sample": "示例网站",
	"appearance.background.name": "背景",
	"appearance.background.desc": "为笔记中格式化后的链接添加浅灰色圆角背景。",
	"appearance.border.name": "边框",
	"appearance.border.desc": "为笔记中格式化后的链接添加浅灰色边框。",

	"service.heading": "解析服务",
	"token.setup.name": "需要先设置访问令牌",
	"token.setup.desc": "在下面填写访问令牌之前，无法格式化链接。按两步说明获取一个。",
	"token.name": "访问令牌",
	"token.desc": "用于查询页面标题和图标的只读令牌。它无法读取或修改你的书签与账号数据。",
	"token.steps.heading": "获取方式：",
	"token.steps.login": "登录 {site}。",
	"token.steps.fallback": "若无法访问，请使用临时入口 ",
	"token.steps.generate": "在「Setting → AccessToken」中点击生成 Token，然后粘贴到这里。",
	"token.placeholder": "粘贴你的访问令牌",
	"token.test": "测试",
	"token.testing": "测试中…",
	"token.success": "成功",
	"token.failure": "失败",

	"test.empty": "Better Link Display：请先填写访问令牌再测试。",
	"test.ok": "Better Link Display：访问令牌可用。",
	"test.auth": "Better Link Display：访问令牌无效或已被吊销。",
	"test.unreachable": "Better Link Display：Bookmarkify 无响应，请检查网络连接。",
	"test.server": "Better Link Display：Bookmarkify 返回了错误，请稍后重试。",
	"test.timeout": "Better Link Display：{seconds} 秒内没有响应，请重试。",

	"command.formatLink": "格式化光标处的链接",
	"button.format": "格式化",
	"button.reformat": "重新格式化",
	"button.reset": "重置",
	"button.customName": "自定义名称",
	"button.copyLink": "复制链接",
	"button.save": "保存",
	"button.cancel": "取消",
	"customName.label": "标题",
	"customName.placeholder": "请输入自定义标题",
	"customName.changed": "Better Link Display：链接已更改或编辑器已关闭，请重新打开链接菜单。",

	"failure.unconfigured": "Better Link Display：请先在「设置 → Better Link Display」中填写访问令牌。",
	"failure.auth": "Better Link Display：访问令牌无效或已被吊销，请重新生成并填入设置。",
	"failure.unreachable": "Better Link Display：Bookmarkify 无响应，请检查网络连接。",
	"failure.server": "Better Link Display：Bookmarkify 返回了错误，请稍后重试。",
	"failure.unresolved": "Better Link Display：服务无法读取该页面的标题，可能被站点拦截了。",
	"failure.timeout": "Better Link Display：{seconds} 秒内没有响应，链接未做修改。",

	"appGrid.heading": "书签宫格",
	"appGrid.location.name": "缓存位置",
	"appGrid.location.desc": "书签宫格代码块缓存图标和标题的仓库内相对路径文件夹。",
	"appGrid.cache.name": "缓存",
	"appGrid.cache.desc": "书签宫格代码块已查询过的图标和标题。",
	"appGrid.cache.clear": "清理缓存",
	"appGrid.cache.clearFailed": "Better Link Display：清理书签宫格缓存失败。",
	"appGrid.cache.sizeUnknown": "未知",
	"appGrid.insertMenu": "插入书签视图",
	"appGrid.add.aria": "添加书签",
	"appGrid.add.title": "添加书签",
	"appGrid.add.label": "域名或网址",
	"appGrid.add.placeholder": "example.com",
	"appGrid.add.submit": "添加",
	"appGrid.menu.editName": "编辑名称",
	"appGrid.menu.copyLink": "复制链接",
	"appGrid.menu.update": "更新书签",
	"appGrid.menu.delete": "删除书签",
	"appGrid.menu.linkCopied": "链接已复制到剪贴板",
	"appGrid.editName.label": "书签名称",
	"appGrid.config.aria": "设置书签宫格样式",
	"appGrid.config.iconSize": "图标大小",
	"appGrid.config.gap": "间距",
	"appGrid.config.size.xs": "XS",
	"appGrid.config.size.s": "S",
	"appGrid.config.size.m": "M",
	"appGrid.config.size.l": "L",
	"appGrid.config.size.xl": "XL",
	"appGrid.config.background": "区域背景",
	"appGrid.config.background.none": "无",
	"appGrid.config.background.gray": "浅灰色",
	"appGrid.config.background.beige": "浅豆沙色",
	"appGrid.config.appearance": "外观",
	"appGrid.config.appBackground": "书签背景颜色",
	"appGrid.config.iconBackground": "图标背景颜色",
};

const TABLES: Record<Language, Record<TranslationKey, string>> = { en, zh };

/**
 * Held module-wide rather than threaded through every call site: the language is
 * one value for the whole plugin, and the alternative is an argument on every
 * string in the codebase. The plugin sets it on load and on every change.
 */
let current: Language = "en";

export function isLanguage(value: unknown): value is Language {
	return value === "en" || value === "zh";
}

export function setLanguage(language: Language): void {
	current = language;
}

/** The language a first-time user should get: Obsidian's own, when we speak it. */
export function detectLanguage(): Language {
	// moment's locale tracks Obsidian's interface language, and is the only part
	// of that setting the plugin API exposes.
	return moment.locale().toLowerCase().startsWith("zh") ? "zh" : "en";
}

/** Look up a string, substituting `{name}` placeholders with `vars`. */
export function t(key: TranslationKey, vars?: Record<string, string | number>): string {
	const template = TABLES[current][key] || en[key];
	if (!vars) return template;
	return template.replace(/\{(\w+)\}/g, (match, name: string) =>
		name in vars ? String(vars[name]) : match
	);
}
