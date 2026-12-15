/** 统一埋点：GA4 + Umami（生成页已内联初始化 window.tbTrack）。 */
export function track(name, params = {}) {
  try { window.tbTrack?.(name, params); } catch (_) { /* 统计失败不影响功能 */ }
}

/** 工具被打开 */
export const trackToolView = id => track('tool_view', { tool_id: id });
/** 用户选择文件 */
export const trackFilePick = (id, count) => track('file_pick', { tool_id: id, file_count: count });
/** 处理开始/成功/失败 */
export const trackRun = (id, ok, ms) => track(ok ? 'tool_success' : 'tool_error', { tool_id: id, duration_ms: Math.round(ms) });
/** 下载结果 */
export const trackDownload = id => track('tool_download', { tool_id: id });
