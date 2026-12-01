/**
 * Client half of dsh-better-tag.
 *
 * One module-level snapshot feeds every seat: sidebar row chips, the done
 * button, the row menu, the title-adjacent tag editor, and the overview panel.
 * Writes go to the Host's loopback API and replace the snapshot with the
 * response, so every seat stays consistent without a push channel.
 */

window.__ModuleLoader__.load({
  id: 'dsh-better-tag',
  factory (require) {
    const React = require('react')
    const h = React.createElement
    const { useSyncExternalStore, useEffect, useMemo, useRef, useState } = React

    const NS = 'better-tag'
    const PANEL_ID = 'better-tag-overview'
    const API = '/dsh-better-tag/v1'
    const HEADER = { 'x-better-tag': '1' }

    /** Must match PALETTE in src/store.js; the browser module cannot import it. */
    const PALETTE = [
      '#7c9cff', '#f0a35e', '#67c98a', '#c084fc',
      '#5ec8d8', '#6ea8fe', '#f07a7a', '#9aa0ad',
      '#b58cff', '#e0a3ff', '#ffb86b', '#8fd694',
    ]

    /** Below this tag count a filter costs more than it saves. */
    const SEARCH_THRESHOLD = 8

    const DICTS = {
      zh: {
        nav: '会话总览',
        panel: '会话总览',
        title: '会话总览',
        subtitle: '跨全部 workspace',
        pending: '待你',
        unread: 'AI 已交回',
        running: '进行中',
        done: '已完成',
        idle: '空闲',
        showArchived: '显示归档',
        total: '共',
        projects: '个项目',
        tagSearch: '搜索标签，可多选…',
        tags: '标签',
        tagMode: '多标签匹配方式',
        modeAll: '全部包含',
        modeAny: '任一',
        clearFilter: '清除筛选',
        selectedTags: '已选 {n} 个标签',
        selectedTagsLabel: '已选标签',
        filteredOf: '筛出 {n} / {total} 条',
        filterHint: '按标签筛选；选两个以上可切「全部包含 / 任一」',
        removeTag: '移除标签 {name}',
        noTagMatch: '没有名为「{name}」的标签',
        tagKeys: '方向键移动 · 回车切换 · Esc 关闭 · 退格删末项',
        emptyTitle: '没有命中这些标签的会话',
        emptyHintAll: '切到「任一」可以放宽条件，或清除筛选重新开始。',
        emptyHintAny: '换一个标签，或清除筛选重新开始。',
        tabSessions: '会话',
        tabActivity: '活动',
        sectionRhythm: '节律',
        sectionRhythmHint: '什么时候在干',
        sectionSpend: '投入',
        sectionSpendHint: '钱和活落在哪个项目',
        sectionHealth: '健康',
        sectionHealthHint: '什么在拖',
        activityKpiSpend: '窗口花费',
        activitySpendHint: '输入 {input} · 输出 {output}',
        peakLabel: '峰 ',
        totalLabel: '合计 ',
        unitTurns: '轮',
        heatModes: '热力图视角',
        heatModeHour: '周 × 小时',
        heatModeDay: '日历',
        heatHintHour: '每个格子是一小时；悬停或聚焦读取数值',
        heatCalendarHint: '近一年 {active} 天有活动；悬停或聚焦读取单日',
        weekdayTotal: '合计',
        activityBusiestSuffix: ' 个事件',
        unitTools: '次',
        activityCacheHint: '缓存读 {value}',
        activityToolsHint: '工具调用 {value} 次',
        activityDaysUnit: '/ {days} 天',
        activityDaysHint: '按轮次或工具调用计',
        helpLabel: '说明',
        activityWeekdays: '日,一,二,三,四,五,六',
        activityWeekday: '周{day}',
        activityHitHint: '输入走缓存',
        activityCostInput: '输入',
        activityCostOutput: '输出',
        activityCostCache: '缓存读',
        activityAllDays: '全部',
        activityShape: '形状',
        activityZombieNone: '这个窗口里没有烂尾的会话',
        activityRetry: '重试',
        activityHeatTable: '每个时段的具体数值（{n} 个有活动的格子）',
        activityKpiHit: '缓存命中率',
        activityKpiTurns: '轮次',
        activityKpiDays: '有活动的天数',
        activityHeatmap: '活跃热力图',
        activityHeatmapHint: '颜色越深事件越多；每格可悬停或键盘聚焦读取数值',
        activityBusiestHead: '最忙：{day} {hour} 点 · ',
        activityDaily: '每日活跃',
        activityDailyHint: '轮次实线、工具调用虚线；两段各自按峰值等比',
        activityTurns: '轮次',
        activityTools: '工具调用',
        activityProjects: '项目',
        activitySessions: '会话',
        activityShare: '占比',
        activitySpend: '花费',
        activityIdle: '闲置',
        activityIdleUnit: '{n}',
        activityRest: '前 10 个项目 · 其余 {n} 个共 {sessions} 条会话 / {tokens} token',
        activityCost: '成本结构',
        activityDist: '会话花费分布',
        activityDistHint: '长尾很重：少数会话吃掉大部分预算',
        activityStatus: '当前状态',
        activityZombie: '该回头看的会话',
        activityZombieHint: '闲置 ≥ 3 天且有花费，按「花费 × 闲置天数」排序',
        activityScanning: '正在统计会话日志…',
        activityScanningHint: '首次统计要扫一遍会话日志，约 5–8 秒；成本与分布已经可以看',
        activityProgress: '已统计 {done} / {total} 个会话',
        activityNoPersistence: '读不到会话日志，只能看成本',
        activityEmpty: '这个窗口没有活动',
        activityEmptyHint: '换成「近 30 天」或「全部」再看，或者等下一轮工作开始。',
        activityStale: '数据截至 {time}',
        activityRefresh: '重新统计',
        window7: '近 7 天',
        window30: '近 30 天',
        window90: '近 90 天',
        windowAll: '全部',
        viewGrouped: '按项目',
        viewFlat: '平铺',
        unassigned: '未挂靠',
        viewLabel: '视图',
        collapse: '折叠',
        expand: '展开',
        export: '导出标签包',
        import: '导入标签包',
        manage: '管理标签',
        empty: '这个筛选下没有会话。',
        loadError: '标签服务未就绪',
        retry: '重试',
        picker: '标签',
        manageFromPicker: '管理标签…',
        searchOrCreate: '搜索或新建标签',
        searchPlaceholder: '搜索标签',
        noMatch: '没有匹配的标签',
        createNamed: '新建「{name}」',
        selectedCount: '已选 {n}',
        changeColor: '改颜色',
        randomColor: '随机',
        clearSearch: '清除搜索',
        tempSection: '临时标签 · 不入标签库',
        tempPlaceholder: '临时标签名',
        tempCreate: '临时',
        promote: '固定',
        remove: '移除',
        tempLimit: '每个会话最多 8 个临时标签',
        tempUsedLibrary: '已有同名标签，已改用标签库中的标签',
        promoteColorKept: '标签库已有同名标签，颜色沿用库中的',
        menuClearTemp: '清除临时标签',
        noTags: '还没有标签，先新建一个。',
        doneOn: '落完成章',
        doneOff: '取消完成章',
        menuTags: '标签…',
        headerAdd: '标签',
        rename: '重命名',
        delete: '删除',
        deleteConfirm: '删除这个标签？它会从所有会话移除。',
        importTitle: '导入标签包',
        importHint: '粘贴 JSON 标签包，或选择文件。',
        importFile: '选择文件',
        importRun: '导入',
        importReport: '新增 {added} · 跳过 {skipped} · 冲突 {conflicts}',
        importReportTitle: '导入结果',
        close: '关闭',
        cancel: '取消',
        save: '保存',
        exporting: '正在导出…',
        importBad: '不是有效的标签包 JSON。',
      },
      en: {
        nav: 'Session overview',
        panel: 'Session overview',
        title: 'Session overview',
        subtitle: 'Across every workspace',
        pending: 'Needs you',
        unread: 'Handed back',
        running: 'Running',
        done: 'Done',
        idle: 'Idle',
        showArchived: 'Show archived',
        total: 'Total',
        projects: 'projects',
        tagSearch: 'Search tags…',
        tags: 'Tags',
        tagMode: 'Tag match mode',
        modeAll: 'All of',
        modeAny: 'Any of',
        clearFilter: 'Clear filters',
        selectedTags: '{n} tags selected',
        selectedTagsLabel: 'Selected tags',
        filteredOf: '{n} of {total} shown',
        filterHint: 'Filter by tags; pick two or more to switch all-of / any-of',
        removeTag: 'Remove tag {name}',
        noTagMatch: 'No tag named "{name}"',
        tagKeys: 'Arrows move · Enter toggles · Esc closes · Backspace removes',
        emptyTitle: 'No session matches these tags',
        emptyHintAll: 'Switch to any-of to loosen it, or clear the filter.',
        emptyHintAny: 'Try another tag, or clear the filter.',
        tabSessions: 'Sessions',
        tabActivity: 'Activity',
        sectionRhythm: 'Rhythm',
        sectionRhythmHint: 'When the work happens',
        sectionSpend: 'Spend',
        sectionSpendHint: 'Which project eats it',
        sectionHealth: 'Health',
        sectionHealthHint: 'What is stuck',
        activityKpiSpend: 'Window spend',
        activitySpendHint: 'In {input} · out {output}',
        peakLabel: 'peak ',
        totalLabel: 'total ',
        unitTurns: 'turns',
        heatModes: 'Heatmap view',
        heatModeHour: 'Weekday × hour',
        heatModeDay: 'Calendar',
        heatHintHour: 'One cell per hour; hover or focus for the value',
        heatCalendarHint: '{active} active days in the last year; hover or focus a day',
        weekdayTotal: 'Total',
        activityBusiestSuffix: ' events',
        unitTools: 'calls',
        activityCacheHint: 'Cache read {value}',
        activityToolsHint: '{value} tool calls',
        activityDaysUnit: '/ {days} days',
        activityDaysHint: 'Counted by turns or tool calls',
        helpLabel: 'Help',
        activityWeekdays: 'Sun,Mon,Tue,Wed,Thu,Fri,Sat',
        activityWeekday: '{day}',
        activityHitHint: 'input served from cache',
        activityCostInput: 'Input',
        activityCostOutput: 'Output',
        activityCostCache: 'Cache read',
        activityAllDays: 'All',
        activityShape: 'Trend',
        activityZombieNone: 'Nothing abandoned in this window',
        activityRetry: 'Retry',
        activityHeatTable: 'Exact values per slot ({n} active cells)',
        activityKpiHit: 'Cache hit rate',
        activityKpiTurns: 'Turns',
        activityKpiDays: 'Active days',
        activityHeatmap: 'Activity heatmap',
        activityHeatmapHint: 'Darker means more events; hover or focus any cell for its value',
        activityBusiestHead: 'Busiest: {day} {hour}:00 · ',
        activityDaily: 'Daily activity',
        activityDailyHint: 'Turns solid, tool calls dashed; each panel scales to its own peak',
        activityTurns: 'Turns',
        activityTools: 'Tool calls',
        activityProjects: 'Project',
        activitySessions: 'Sessions',
        activityShare: 'Share',
        activitySpend: 'Spend',
        activityIdle: 'Idle',
        activityIdleUnit: '{n}',
        activityRest: 'Top 10 · {n} more with {sessions} sessions / {tokens} tokens',
        activityCost: 'Cost structure',
        activityDist: 'Session spend',
        activityDistHint: 'Heavy tail: a few sessions eat most of the budget',
        activityStatus: 'Current status',
        activityZombie: 'Worth a second look',
        activityZombieHint: 'Idle ≥ 3 days with spend, ranked by spend × idle days',
        activityScanning: 'Scanning session logs…',
        activityScanningHint: 'The first pass reads every log (5–8s); cost and distribution are already live',
        activityProgress: '{done} / {total} sessions scanned',
        activityNoPersistence: 'Session logs are unavailable, so only cost is shown',
        activityEmpty: 'No activity in this window',
        activityEmptyHint: 'Try 30 days or all time, or wait for the next run of work.',
        activityStale: 'Data as of {time}',
        activityRefresh: 'Rescan',
        window7: '7 days',
        window30: '30 days',
        window90: '90 days',
        windowAll: 'All',
        viewGrouped: 'By project',
        viewFlat: 'Flat',
        unassigned: 'Unassigned',
        viewLabel: 'View',
        collapse: 'Collapse',
        expand: 'Expand',
        export: 'Export pack',
        import: 'Import pack',
        manage: 'Manage tags',
        empty: 'No sessions under this filter.',
        loadError: 'Tag service unavailable',
        retry: 'Retry',
        picker: 'Tags',
        manageFromPicker: 'Manage tags…',
        searchOrCreate: 'Search or create a tag',
        searchPlaceholder: 'Search tags',
        noMatch: 'No matching tags',
        createNamed: 'New "{name}"',
        selectedCount: '{n} selected',
        changeColor: 'Change color',
        randomColor: 'Random',
        clearSearch: 'Clear search',
        tempSection: 'Temporary · not in library',
        tempPlaceholder: 'Temporary tag name',
        tempCreate: 'Temp',
        promote: 'Pin',
        remove: 'Remove',
        tempLimit: 'Up to 8 temporary tags per session',
        tempUsedLibrary: 'A library tag with this name exists; used it instead',
        promoteColorKept: 'A library tag kept its own color',
        menuClearTemp: 'Clear temporary tags',
        noTags: 'No tags yet. Create one first.',
        doneOn: 'Mark done',
        doneOff: 'Clear done',
        menuTags: 'Tags…',
        headerAdd: 'Tag',
        rename: 'Rename',
        delete: 'Delete',
        deleteConfirm: 'Delete this tag? It is removed from every session.',
        importTitle: 'Import tag pack',
        importHint: 'Paste a JSON tag pack, or choose a file.',
        importFile: 'Choose file',
        importRun: 'Import',
        importReport: 'Added {added} · skipped {skipped} · conflicts {conflicts}',
        importReportTitle: 'Import result',
        close: 'Close',
        cancel: 'Cancel',
        save: 'Save',
        exporting: 'Exporting…',
        importBad: 'Not a valid tag-pack JSON.',
      },
    }

    let translate = key => DICTS.zh[key] ?? key
    const t = (key, vars) => {
      const text = String(translate(key) ?? key)
      if (vars === undefined || vars === null) return text
      return text.replace(/\{(\w+)\}/g, (_m, name) => String(vars[name] ?? `{${name}}`))
    }

    /* ------------------------------------------------------------------ */
    /* store                                                               */
    /* ------------------------------------------------------------------ */

    let view = { version: 0, tags: [], sessions: {}, phase: 'loading', error: null, notice: null }
    let snapshot = view
    const listeners = new Set()

    function commit (patch) {
      view = { ...view, ...patch, phase: patch.phase ?? (view.phase === 'loading' ? 'ready' : view.phase) }
      snapshot = view
      for (const listener of [...listeners]) {
        try { listener() } catch { /* ignore */ }
      }
    }
    const subscribe = listener => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    }
    const useStore = () => useSyncExternalStore(subscribe, () => snapshot, () => snapshot)

    let noticeTimer = null
    function notify (message) {
      commit({ notice: message })
      if (noticeTimer !== null) clearTimeout(noticeTimer)
      noticeTimer = setTimeout(() => { noticeTimer = null; commit({ notice: null }) }, 4000)
    }

    async function api (pathname, body) {
      const response = await fetch(API + pathname, {
        method: body === undefined ? 'GET' : 'POST',
        headers: body === undefined
          ? { accept: 'application/json' }
          : { accept: 'application/json', 'content-type': 'application/json', ...HEADER },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
      let json
      try { json = await response.json() } catch { json = null }
      if (!response.ok || json === null || json.ok === false) {
        const error = new Error(json?.error ?? `request failed (${response.status})`)
        error.status = response.status
        error.code = json?.code
        throw error
      }
      return json
    }

    function applyState (json) {
      commit({ version: json.version, tags: json.tags, sessions: json.sessions, phase: 'ready', error: null })
    }

    async function refresh () {
      try {
        applyState(await api('/state'))
      } catch (error) {
        commit({ phase: 'error', error: error.message })
      }
    }

    async function saveSession (sessionId, patch) {
      try {
        applyState(await api('/session', { sessionId, ifVersion: view.version, ...patch }))
        return true
      } catch (error) {
        if (error.status === 409) {
          await refresh()
          try {
            applyState(await api('/session', { sessionId, ifVersion: view.version, ...patch }))
            return true
          } catch (retry) {
            notify(retry.message)
            return false
          }
        }
        notify(error.message)
        return false
      }
    }

    const toggleDone = sessionId => {
      const done = view.sessions[sessionId]?.done === true
      return saveSession(sessionId, { done: !done })
    }

    const setTags = (sessionId, tagIds) => saveSession(sessionId, { tagIds })

    async function toggleTag (sessionId, tagId) {
      const current = view.sessions[sessionId]?.tagIds ?? []
      const next = current.includes(tagId) ? current.filter(id => id !== tagId) : [...current, tagId]
      return setTags(sessionId, next)
    }

    async function createTag (name, color) {
      try {
        const json = await api('/tags', color === undefined ? { name } : { name, color })
        applyState(json)
        return json.tag
      } catch (error) {
        notify(error.message)
        return null
      }
    }

    async function updateTag (id, patch) {
      try {
        applyState(await api('/tags/update', { id, ...patch }))
      } catch (error) { notify(error.message) }
    }

    async function deleteTag (id) {
      try {
        applyState(await api('/tags/delete', { id }))
      } catch (error) { notify(error.message) }
    }

    async function setInlineTags (sessionId, inlineTags) {
      return saveSession(sessionId, { inlineTags })
    }

    async function addInlineTag (sessionId, raw) {
      const name = String(raw ?? '').trim()
      if (name.length < 1) return false
      if (name.length > 16) { notify(t('tempLimit')); return false }
      const library = view.tags.find(tag => tag.name.toLowerCase() === name.toLowerCase())
      if (library !== undefined) {
        const current = view.sessions[sessionId]?.tagIds ?? []
        if (!current.includes(library.id)) await setTags(sessionId, [...current, library.id])
        notify(t('tempUsedLibrary'))
        return true
      }
      const current = inlineTagsOf(sessionId)
      if (current.some(tag => tag.name.toLowerCase() === name.toLowerCase())) return true
      if (current.length >= 8) { notify(t('tempLimit')); return false }
      return saveSession(sessionId, { inlineTags: [...current, { name, color: chooseColor(current) }] })
    }

    async function removeInlineTag (sessionId, name) {
      return saveSession(sessionId, { inlineTags: inlineTagsOf(sessionId).filter(tag => tag.name !== name) })
    }

    async function promoteInlineTag (sessionId, name) {
      const inline = inlineTagsOf(sessionId).find(tag => tag.name === name)
      if (inline === undefined) return false
      let tagId
      const existing = view.tags.find(tag => tag.name.toLowerCase() === name.toLowerCase())
      if (existing !== undefined) {
        tagId = existing.id
        if (existing.color !== inline.color) notify(t('promoteColorKept'))
      } else {
        const created = await createTag(name, inline.color)
        if (created === null) return false
        tagId = created.id
      }
      const current = view.sessions[sessionId]?.tagIds ?? []
      const tagIds = current.includes(tagId) ? current : [...current, tagId]
      const inlineTags = inlineTagsOf(sessionId).filter(tag => tag.name !== name)
      return saveSession(sessionId, { tagIds, inlineTags })
    }

    async function exportPack () {
      try {
        const json = await api('/export')
        const blob = new Blob([JSON.stringify(json.pack, null, 2)], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = 'dsh-better-tag-pack.json'
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      } catch (error) { notify(error.message) }
    }

    async function importPack (pack) {
      try {
        const json = await api('/import', { pack })
        applyState(json)
        return json.report
      } catch (error) {
        notify(error.message)
        return null
      }
    }

    function tagOf (id) {
      return view.tags.find(tag => tag.id === id)
    }

    function sessionTags (sessionId) {
      const meta = view.sessions[sessionId]
      if (meta === undefined) return []
      const library = meta.tagIds.map(tagOf).filter(Boolean)
        .map(tag => ({ ...tag, key: tag.id, ephemeral: false }))
      const inline = (meta.inlineTags ?? []).map(tag => ({
        key: `inline:${tag.name}`, name: tag.name, color: tag.color, ephemeral: true,
      }))
      return [...library, ...inline]
    }

    function inlineTagsOf (sessionId) {
      return view.sessions[sessionId]?.inlineTags ?? []
    }

    /**
     * Pick the palette color used least by the library plus the given extra
     * tags. Mirrors pickTagColor in src/store.js so temp tags and library tags
     * spread over the palette the same way.
     */
    function chooseColor (extra = [], exclude = null) {
      const counts = new Map()
      for (const tag of [...view.tags, ...extra]) {
        if (typeof tag?.color !== 'string') continue
        counts.set(tag.color, (counts.get(tag.color) ?? 0) + 1)
      }
      const scored = PALETTE
        .filter(color => color !== exclude)
        .map(color => ({ color, count: counts.get(color) ?? 0 }))
      if (scored.length === 0) return PALETTE[0]
      const least = Math.min(...scored.map(entry => entry.count))
      const pool = scored.filter(entry => entry.count === least).map(entry => entry.color)
      return pool[Math.floor(Math.random() * pool.length)] ?? PALETTE[0]
    }

    /* ------------------------------------------------------------------ */
    /* picker + panel UI state                                             */
    /* ------------------------------------------------------------------ */

    let overlay = { open: false, sessionId: null, rect: null }
    let overlaySnapshot = overlay
    const overlayListeners = new Set()
    function commitOverlay (next) {
      overlay = { ...overlay, ...next }
      overlaySnapshot = overlay
      for (const listener of [...overlayListeners]) {
        try { listener() } catch { /* ignore */ }
      }
    }
    const subscribeOverlay = listener => {
      overlayListeners.add(listener)
      return () => { overlayListeners.delete(listener) }
    }
    const useOverlay = () => useSyncExternalStore(subscribeOverlay, () => overlaySnapshot, () => overlaySnapshot)

    let ui = { manager: false, importOpen: false, managerQuery: '' }
    let uiSnapshot = ui
    const uiListeners = new Set()
    function commitUi (next) {
      ui = { ...ui, ...next }
      uiSnapshot = ui
      for (const listener of [...uiListeners]) {
        try { listener() } catch { /* ignore */ }
      }
    }
    const subscribeUi = listener => {
      uiListeners.add(listener)
      return () => { uiListeners.delete(listener) }
    }
    const useUi = () => useSyncExternalStore(subscribeUi, () => uiSnapshot, () => uiSnapshot)

    function openPicker (sessionId, rect) {
      commitOverlay({ open: true, sessionId, rect })
    }
    function closePicker () {
      commitOverlay({ open: false })
    }

    /* ------------------------------------------------------------------ */
    /* icons                                                               */
    /* ------------------------------------------------------------------ */

    function CheckIcon ({ size = 12 }) {
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': true },
        h('path', {
          d: 'M3 8.6 6.4 12 13 4.6',
          fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
        }))
    }

    function SearchIcon ({ size = 12 }) {
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': true },
        h('path', {
          d: 'M7.2 2.6a4.6 4.6 0 1 1 0 9.2 4.6 4.6 0 0 1 0-9.2ZM10.6 10.6 14 14',
          fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round',
        }))
    }

    function CloseIcon ({ size = 10 }) {
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': true },
        h('path', {
          d: 'M4 4l8 8M12 4l-8 8',
          fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round',
        }))
    }

    function ChevronIcon ({ size = 10 }) {
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': true },
        h('path', {
          d: 'M6 3.5 10.5 8 6 12.5',
          fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
        }))
    }

    function TagIcon ({ size = 14 }) {
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': true },
        h('path', {
          d: 'M2.5 6.2c0-.7.6-1.2 1.2-1.2h4.1c.3 0 .6.1.8.3l4.6 4.6c.5.5.5 1.2 0 1.7l-3.7 3.7c-.5.5-1.2.5-1.7 0L3.2 10.7a1.2 1.2 0 0 1-.3-.8z',
          fill: 'currentColor',
        }),
        h('circle', { cx: 6.1, cy: 7.8, r: 1.1, fill: 'var(--bt-icon-cut, #1b1d24)' }))
    }

    /* ------------------------------------------------------------------ */
    /* shared bits                                                         */
    /* ------------------------------------------------------------------ */

    function Chip ({ tag, onClick, title }) {
      const style = {
        '--bt-chip': tag.color,
        background: `color-mix(in srgb, ${tag.color} 16%, transparent)`,
        borderColor: `color-mix(in srgb, ${tag.color} 36%, transparent)`,
        color: tag.color,
      }
      const className = 'bt-chip' + (tag.ephemeral === true ? ' is-temp' : '') + (onClick === undefined ? '' : ' bt-chip-button')
      if (onClick === undefined) {
        return h('span', { className, style, title: title ?? tag.name }, tag.name)
      }
      return h('button', { type: 'button', className, style, title: title ?? tag.name, onClick }, tag.name)
    }

    /**
     * One tag's color dot plus its inline palette. The dot stays visible so a
     * recolor is one click away wherever the tag is listed; the palette is
     * inline (not absolutely positioned) so a scrolling list never clips it.
     */
    function ColorControl ({ tag, onPick }) {
      const [open, setOpen] = useState(false)
      const wrapRef = useRef(null)
      useEffect(() => {
        if (!open) return undefined
        const onDown = event => {
          if (wrapRef.current !== null && !wrapRef.current.contains(event.target)) setOpen(false)
        }
        document.addEventListener('mousedown', onDown)
        return () => document.removeEventListener('mousedown', onDown)
      }, [open])
      return h('span', { className: 'bt-color-wrap', ref: wrapRef },
        h('button', {
          type: 'button',
          className: 'bt-color-dot' + (open ? ' is-open' : ''),
          style: { background: tag.color },
          title: `${t('changeColor')} · ${tag.name}`,
          'aria-label': `${t('changeColor')} · ${tag.name}`,
          'aria-expanded': open,
          onClick: () => setOpen(value => !value),
        }),
        open
          ? h('div', { className: 'bt-color-pop' },
            PALETTE.map(color => h('button', {
              key: color, type: 'button',
              className: 'bt-color-swatch' + (tag.color === color ? ' is-on' : ''),
              style: { background: color },
              title: color,
              'aria-label': color,
              onClick: () => onPick(color),
            })),
            h('button', {
              type: 'button', className: 'bt-color-random',
              title: t('randomColor'),
              onClick: () => onPick(chooseColor([], tag.color)),
            }, t('randomColor')))
          : null)
    }

    function useSessionMeta (sessionId) {
      const snap = useStore()
      return { meta: snap.sessions[sessionId], tags: sessionTags(sessionId), snap }
    }

    /* ------------------------------------------------------------------ */
    /* sidebar row decorations                                             */
    /* ------------------------------------------------------------------ */

    function RowTags ({ sessionId }) {
      const { tags, meta } = useSessionMeta(sessionId)
      if (tags.length === 0 && meta?.done !== true) return null
      const shown = tags.slice(0, 2)
      return h('span', { className: 'bt-row-tags' },
        shown.map(tag => h(Chip, { key: tag.key, tag })),
        tags.length > 2 ? h('span', { className: 'bt-more' }, `+${tags.length - 2}`) : null,
        meta?.done === true
          ? h('span', { className: 'bt-stamp', title: t('done'), role: 'img', 'aria-label': t('done') }, h(CheckIcon, { size: 10 }))
          : null)
    }

    function DoneAction ({ sessionId }) {
      const { meta } = useSessionMeta(sessionId)
      const done = meta?.done === true
      return h('button', {
        type: 'button',
        className: 'bt-action' + (done ? ' is-on' : ''),
        title: t(done ? 'doneOff' : 'doneOn'),
        'aria-label': t(done ? 'doneOff' : 'doneOn'),
        'aria-pressed': done,
        onClick: () => { void toggleDone(sessionId) },
      }, h(CheckIcon, { size: 12 }))
    }

    /* ------------------------------------------------------------------ */
    /* session row menu                                                    */
    /* ------------------------------------------------------------------ */

    function MenuTagsItem ({ sessionId, useMenuOpenState }) {
      const [, setMenuOpen] = useMenuOpenState()
      const { tags } = useSessionMeta(sessionId)
      return h('button', {
        type: 'button', role: 'menuitem', className: 'bt-menuitem',
        onClick: event => {
          setMenuOpen(false)
          openPicker(sessionId, event.currentTarget.getBoundingClientRect())
        },
      }, h(TagIcon, { size: 14 }), t('menuTags'), tags.length > 0 ? h('span', { className: 'bt-menu-count' }, String(tags.length)) : null)
    }

    function MenuDoneItem ({ sessionId, useMenuOpenState }) {
      const [, setMenuOpen] = useMenuOpenState()
      const { meta } = useSessionMeta(sessionId)
      const done = meta?.done === true
      return h('button', {
        type: 'button', role: 'menuitem', className: 'bt-menuitem',
        onClick: () => { setMenuOpen(false); void toggleDone(sessionId) },
      }, done ? t('doneOff') : t('doneOn'))
    }

    /* ------------------------------------------------------------------ */
    /* session hover card                                                  */
    /* ------------------------------------------------------------------ */

    function HoverTags ({ sessionId }) {
      const { tags, meta } = useSessionMeta(sessionId)
      if (tags.length === 0 && meta?.done !== true) return null
      return h('div', { className: 'bt-hover' },
        h('div', { className: 'bt-hover-head' }, t('picker')),
        h('div', { className: 'bt-hover-chips' },
          tags.map(tag => h(Chip, { key: tag.key, tag })),
          meta?.done === true
            ? h('span', { className: 'bt-stamp', title: t('done'), role: 'img', 'aria-label': t('done') }, h(CheckIcon, { size: 10 }))
            : null))
    }

    /* ------------------------------------------------------------------ */
    /* title-adjacent tags                                                 */
    /* ------------------------------------------------------------------ */

    function HeaderTags ({ sessionId }) {
      const { tags } = useSessionMeta(sessionId)
      const shown = tags.slice(0, 3)
      return h('span', { className: 'bt-head-tags' },
        shown.map(tag => h(Chip, {
          key: tag.key, tag, title: t('picker'),
          onClick: event => openPicker(sessionId, event.currentTarget.getBoundingClientRect()),
        })),
        tags.length > 3 ? h('span', { className: 'bt-more' }, `+${tags.length - 3}`) : null,
        h('button', {
          type: 'button', className: 'bt-add-tag',
          onClick: event => openPicker(sessionId, event.currentTarget.getBoundingClientRect()),
          title: t('headerAdd'),
        }, '+ ' + t('headerAdd')))
    }

    /* ------------------------------------------------------------------ */
    /* tag picker overlay                                                  */
    /* ------------------------------------------------------------------ */

    function PickerOverlay () {
      const current = useOverlay()
      const snap = useStore()
      const [tempDraft, setTempDraft] = useState('')
      const [query, setQuery] = useState('')
      const notice = snap.notice
      useEffect(() => {
        if (current.open) setQuery('')
      }, [current.open, current.sessionId])
      if (!current.open || current.sessionId === null) {
        return notice === null || notice === undefined
          ? null
          : h('div', { className: 'bt-toast' }, notice)
      }
      const sessionId = current.sessionId
      const meta = snap.sessions[sessionId]
      const selected = new Set(meta?.tagIds ?? [])
      const inline = inlineTagsOf(sessionId)
      const queryName = query.trim()
      const needle = queryName.toLowerCase()
      const exactMatch = queryName !== '' && snap.tags.some(tag => tag.name.toLowerCase() === needle)
      const canCreate = queryName !== '' && queryName.length <= 16 && !exactMatch
      const matching = searchTagsByName(snap.tags, queryName)
      const rect = current.rect
      const width = 264
      const left = Math.max(8, Math.min(rect?.left ?? 16, window.innerWidth - width - 8))
      // Keep the anchor stable while the search filters rows: the panel grows
      // downward and scrolls instead of moving out from under the pointer.
      const anchorTop = (rect?.bottom ?? 64) + 6
      const top = window.innerHeight - anchorTop - 8 >= 240
        ? anchorTop
        : Math.max(8, window.innerHeight - 470 - 8)
      const maxHeight = Math.max(240, Math.min(470, window.innerHeight - top - 8))

      const createFromQuery = async () => {
        const name = queryName
        if (name === '' || name.length > 16) return
        const tag = await createTag(name, chooseColor())
        if (tag === null) return
        setQuery('')
        await toggleTag(sessionId, tag.id)
      }

      const onSearchKeyDown = event => {
        const composing = isComposingKey(event)
        if (event.key === 'Escape') {
          if (composing) return
          if (query !== '') { setQuery(''); return }
          closePicker()
          return
        }
        if (event.key !== 'Enter' || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return
        event.preventDefault()
        if (composing || event.nativeEvent?.repeat === true) return
        if (queryName === '') return
        if (matching.length > 0) {
          const first = matching[0]
          if (!selected.has(first.id)) void toggleTag(sessionId, first.id)
          setQuery('')
          return
        }
        if (canCreate) void createFromQuery()
      }

      const head = h('div', { className: 'bt-picker-head' },
        h('span', null, t('picker')),
        h('span', { className: 'bt-picker-head-count' }, t('selectedCount', { n: selected.size })))
      const search = h('div', { className: 'bt-search-row' },
        h('input', {
          className: 'bt-input bt-search', value: query, placeholder: t('searchOrCreate'),
          maxLength: 16,
          autoFocus: true,
          'aria-label': t('searchOrCreate'),
          onChange: event => setQuery(event.target.value),
          onKeyDown: onSearchKeyDown,
        }),
        query === ''
          ? null
          : h('button', {
            type: 'button', className: 'bt-search-clear',
            title: t('clearSearch'), 'aria-label': t('clearSearch'),
            onClick: () => setQuery(''),
          }, '×'))
      const empty = snap.tags.length === 0
        ? h('div', { className: 'bt-picker-empty' }, t('noTags'))
        : (needle !== '' && matching.length === 0
            ? h('div', { className: 'bt-picker-empty' }, t('noMatch'))
            : null)
      const createQuery = canCreate
        ? h('button', {
          type: 'button', className: 'bt-picker-create-query',
          onClick: () => { void createFromQuery() },
        }, '+ ' + t('createNamed', { name: queryName }))
        : null
      const rows = matching.map(tag => h('div', {
        key: tag.id,
        className: 'bt-pick-row' + (selected.has(tag.id) ? ' is-on' : ''),
      },
      h('button', {
        type: 'button', className: 'bt-pick-main',
        onClick: () => { void toggleTag(sessionId, tag.id) },
      },
      h('span', { className: 'bt-swatch', style: { background: tag.color } }),
      h('span', { className: 'bt-pick-name' }, tag.name),
      selected.has(tag.id) ? h('span', { className: 'bt-pick-check' }, h(CheckIcon, { size: 11 })) : null),
      h(ColorControl, { tag, onPick: color => { void updateTag(tag.id, { color }) } })))
      const list = h('div', { className: 'bt-picker-list' }, rows)
      const manage = h('button', {
        type: 'button', className: 'bt-link',
        onClick: () => {
          closePicker()
          commitUi({ manager: true, managerQuery: query.trim() })
          selectPanel(PANEL_ID)
        },
      }, t('manageFromPicker'))
      const tempSection = h('div', { className: 'bt-picker-sect' }, t('tempSection'))
      const tempRows = inline.map(tag => h('div', { key: `inline:${tag.name}`, className: 'bt-temp-row' },
        h('span', { className: 'bt-swatch is-temp', style: { borderColor: tag.color } }),
        h('span', { className: 'bt-pick-name' }, tag.name),
        h('button', {
          type: 'button', className: 'bt-temp-action',
          onClick: () => { void promoteInlineTag(sessionId, tag.name) },
        }, t('promote')),
        h('button', {
          type: 'button', className: 'bt-temp-action',
          onClick: () => { void removeInlineTag(sessionId, tag.name) },
        }, t('remove'))))
      const tempList = h('div', { className: 'bt-temp-list' }, tempRows)
      const tempNew = h('div', { className: 'bt-picker-new' },
        h('input', {
          className: 'bt-input', value: tempDraft, placeholder: t('tempPlaceholder'), maxLength: 16,
          onChange: event => setTempDraft(event.target.value),
          onKeyDown: event => {
            if (event.key !== 'Enter' || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return
            event.preventDefault()
            if (isComposingKey(event)) return
            void addInlineTag(sessionId, tempDraft).then(() => setTempDraft(''))
          },
        }),
        h('button', {
          type: 'button', className: 'bt-btn',
          onClick: () => { void addInlineTag(sessionId, tempDraft).then(() => setTempDraft('')) },
        }, t('tempCreate')))
      const picker = h('div', {
        className: 'bt-picker',
        style: { left, top, width, maxHeight },
      }, head, search, empty, list, createQuery, tempSection, tempList, tempNew, manage)
      const overlayElement = h('div', {
        className: 'bt-overlay',
        onMouseDown: event => { if (event.target === event.currentTarget) closePicker() },
      }, picker)
      const toast = notice === null || notice === undefined ? null : h('div', { className: 'bt-toast' }, notice)
      return toast === null ? overlayElement : h(React.Fragment, null, toast, overlayElement)
    }

    /* ------------------------------------------------------------------ */
    /* overview panel                                                      */
    /* ------------------------------------------------------------------ */

    function statusOf (sessionId, statuses, sessions) {
      const state = statuses?.get?.(sessionId)
      const done = sessions[sessionId]?.done === true
      if (state?.pendingInteraction != null) return 'pending'
      if (state?.completionUnread === true) return 'unread'
      if (state?.running === true) return 'running'
      if (done) return 'done'
      return 'idle'
    }

    /**
     * Status ordering, the urgency a group inherits from its rows, and the copy
     * key: the list, the group heads and the count rows all read this table.
     */
    const STATUS = {
      pending: { rank: 0, weight: 4 },
      unread: { rank: 1, weight: 2 },
      running: { rank: 2, weight: 1 },
      done: { rank: 3, weight: 0 },
      idle: { rank: 4, weight: 0 },
    }
    /** Statuses the count row reports, in display order. */
    const COUNTED = ['pending', 'unread', 'running', 'done']

    /** Tag filter conjunction: need every selected tag, or just one of them. */
    const TAG_MATCH = { all: 'all', any: 'any' }

    /** Bucket key for sessions whose directory belongs to no registered workspace. */
    const UNASSIGNED = '__unassigned__'
    const VIEW_KEY = 'dsh-better-tag/overview-view'
    const COLLAPSED_LIMIT = 64

    /**
     * The count chips shared by the panel header and every group header.
     *
     * The panel reports all four so the totals stay comparable; a group head
     * only reports the non-zero ones, because four zeros per group turn the
     * header into noise.
     */
    function tallyChips (tally, onlyPositive = false) {
      return COUNTED
        .filter(status => !onlyPositive || (tally[status] ?? 0) > 0)
        .map(status => {
          const count = tally[status] ?? 0
          return h('span', {
            key: status,
            className: `bt-count is-${status}` + (count === 0 ? ' is-zero' : ''),
          }, t(status) + ' ', h('b', null, String(count)))
        })
    }

    function readViewPrefs () {
      try {
        const raw = window.localStorage.getItem(VIEW_KEY)
        const parsed = raw === null ? null : JSON.parse(raw)
        const collapsed = Array.isArray(parsed?.collapsed)
          ? parsed.collapsed.filter(key => typeof key === 'string').slice(-COLLAPSED_LIMIT)
          : []
        return { flat: parsed?.flat === true, collapsed }
      } catch {
        return { flat: false, collapsed: [] }
      }
    }

    function writeViewPrefs (prefs) {
      try {
        window.localStorage.setItem(VIEW_KEY, JSON.stringify({ flat: prefs.flat === true, collapsed: prefs.collapsed }))
      } catch { /* ignore */ }
    }

    /** FNV-1a, so similar directory names still land in different palette slots. */
    function seedHash (seed) {
      let hash = 0x811c9dc5
      for (let index = 0; index < seed.length; index += 1) {
        hash ^= seed.charCodeAt(index)
        hash = Math.imul(hash, 0x01000193) >>> 0
      }
      return hash
    }

    /**
     * One palette color per project, keyed on a stable seed (workspace path or
     * the unassigned bucket) rather than the display name, so renaming or
     * switching locale never recolors a group. Collisions are resolved by
     * probing the next free slot in seed order, so the projects on screen stay
     * distinguishable until they outnumber the palette.
     */
    function projectColors (seeds) {
      const colors = new Map()
      const taken = new Set()
      for (const seed of [...new Set(seeds)].sort()) {
        let slot = seedHash(seed) % PALETTE.length
        // Stop probing once every slot is taken: past PALETTE.length projects
        // some colors must repeat, and an unbounded probe would never return.
        for (let probes = 0; probes < PALETTE.length - 1 && taken.has(slot); probes += 1) {
          slot = (slot + 1) % PALETTE.length
        }
        taken.add(slot)
        colors.set(seed, PALETTE[slot])
      }
      return colors
    }

    function cleanPath (value) {
      if (typeof value !== 'string' || value === '') return ''
      return value.length > 1 && value.endsWith('/') ? value.slice(0, -1) : value
    }

    function baseName (value) {
      const cleaned = cleanPath(value)
      if (cleaned === '') return ''
      const parts = cleaned.split('/')
      return parts[parts.length - 1] ?? ''
    }

    /**
     * Longest registered workspace path that contains `cwd`.
     *
     * A Session stores only its directory, so a worktree or subdirectory
     * checkout has to inherit the project it belongs to; an exact match wins
     * because it is also the longest candidate.
     */
    function ancestorWorkspace (cwd, index) {
      let best = null
      for (const candidate of index.paths) {
        if (cwd !== candidate && !cwd.startsWith(candidate + '/')) continue
        if (best === null || candidate.length > best.length) best = candidate
      }
      return best === null ? null : index.byPath.get(best)
    }

    /**
     * Does a session satisfy the tag filter?
     *
     * `selected` holds library tag ids and `mode` is 'all' (every selected tag
     * must be on the session) or 'any' (at least one). No selection matches all.
     */
    function tagFilterMatches (ownedTagIds, filterTagIds, mode) {
      if (filterTagIds.length === 0) return true
      const owned = new Set(ownedTagIds)
      return mode === TAG_MATCH.any
        ? filterTagIds.some(id => owned.has(id))
        : filterTagIds.every(id => owned.has(id))
    }

    /**
     * A keydown that belongs to an IME composition must not fire a shortcut:
     * `isComposing`, the legacy keyCode 229, or a held-key repeat.
     */
    function isComposingKey (event) {
      return event.nativeEvent?.isComposing === true ||
        event.nativeEvent?.keyCode === 229 ||
        event.nativeEvent?.repeat === true
    }

    /** Case-insensitive tag search; an empty needle keeps every item. */
    function searchTagsByName (items, needle, nameOf = item => item.name) {
      const trimmed = needle.trim().toLowerCase()
      return trimmed === '' ? items : items.filter(item => nameOf(item).toLowerCase().includes(trimmed))
    }


    /* ------------------------------------------------------------------ */
    /* activity tab                                                        */
    /* ------------------------------------------------------------------ */

    const ACTIVITY_DAY = 86400000
    /** Window presets. 400 days is everything the Host keeps. */
    const WINDOWS = [[7, 'window7'], [30, 'window30'], [90, 'window90'], [400, 'activityAllDays']]

    function shortCount (value) {
      if (!Number.isFinite(value) || value === 0) return '0'
      if (value >= 1e9) return (value / 1e9).toFixed(2) + 'B'
      if (value >= 1e6) return (value / 1e6).toFixed(1) + 'M'
      if (value >= 1e3) return (value / 1e3).toFixed(1) + 'k'
      return String(Math.round(value))
    }

    /** Fill the gaps between the first and last recorded day (capped). */
    function fullSeries (series) {
      const rows = (series ?? []).filter(entry => entry.turns + entry.tools > 0 || true)
      if (rows.length === 0) return []
      const last = rows[rows.length - 1].date
      const first = rows[0].date
      const out = []
      const start = Date.parse(`${first}T00:00:00`)
      const end = Date.parse(`${last}T00:00:00`)
      if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return rows
      const days = Math.min(400, Math.round((end - start) / ACTIVITY_DAY) + 1)
      const byDate = new Map(rows.map(entry => [entry.date, entry]))
      for (let index = days - 1; index >= 0; index -= 1) {
        const date = new Date(end - index * ACTIVITY_DAY)
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
        out.push(byDate.get(key) ?? { date: key, turns: 0, tools: 0 })
      }
      return out
    }

    function windowedSeries (series, days) {
      const cutoff = Date.now() - days * ACTIVITY_DAY
      const out = []
      for (let index = days - 1; index >= 0; index -= 1) {
        const date = new Date(Date.now() - index * ACTIVITY_DAY)
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
        out.push({ date: key, turns: 0, tools: 0 })
      }
      const byDate = new Map(out.map(entry => [entry.date, entry]))
      for (const entry of series ?? []) {
        const target = byDate.get(entry.date)
        if (target !== undefined && Date.parse(`${entry.date}T00:00:00`) >= cutoff) {
          target.turns = entry.turns
          target.tools = entry.tools
        }
      }
      return out
    }

    /** Measure an element's width and keep it current across window resizes. */
    function useMeasuredWidth (ref) {
      const [width, setWidth] = useState(0)
      useEffect(() => {
        const node = ref.current
        if (node === null) return undefined
        const update = () => {
          const next = Math.round(node.getBoundingClientRect().width)
          setWidth(current => Math.abs(current - next) > 2 ? next : current)
        }
        update()
        if (typeof ResizeObserver === 'undefined') return undefined
        const observer = new ResizeObserver(update)
        observer.observe(node)
        return () => observer.disconnect()
      }, [ref])
      return width
    }

    /** One mini trend panel; `field` picks the series out of the window. */
    function MiniTrend ({ series, field, color, dash = false, label }) {
      const [activeIndex, setActiveIndex] = useState(null)
      const wrapRef = useRef(null)
      const svgRef = useRef(null)
      const measured = useMeasuredWidth(wrapRef)
      const width = measured > 80 ? measured : 420
      const height = Math.round(Math.min(150, Math.max(84, width * 0.17)))
      // The plot geometry only changes with the data, never with the cursor.
      const geom = useMemo(() => {
        const values = series.map(entry => entry[field] ?? 0)
        const max = Math.max(1, ...values)
        const total = values.reduce((sum, value) => sum + value, 0)
        const pad = 22
        const x = index => pad + (index * (width - pad * 2) / Math.max(1, values.length - 1))
        const y = value => height - 22 - (value / max) * (height - 34)
        const points = values.map((value, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(' ')
        const area = `${points} L${x(values.length - 1).toFixed(1)},${height - 22} L${pad},${height - 22} Z`
        const stride = Math.max(1, Math.ceil(series.length / 5))
        const ticks = series.map((entry, index) => index % stride === 0
          ? h('span', { key: `t${index}` }, entry.date.slice(5))
          : null)
        return { values, max, total, pad, x, y, points, area, ticks }
      }, [series, field, width, height])
      const { values, max, total, pad, x, y, points, area, ticks } = geom

      // Pointer x is measured in the SVG's own coordinate system. The element is
      // wider than its viewBox (width:100% + preserveAspectRatio), so using the
      // element box made the cursor drift away from the mouse.
      const indexAt = clientX => {
        const svg = svgRef.current
        if (svg === null) return 0
        const matrix = svg.getScreenCTM()
        if (matrix === null) return 0
        const local = new DOMPoint(clientX, 0).matrixTransform(matrix.inverse()).x
        const ratio = (local - pad) / Math.max(1, width - pad * 2)
        return Math.min(values.length - 1, Math.max(0, Math.round(ratio * (values.length - 1))))
      }
      const track = event => {
        const index = indexAt(event.clientX)
        setActiveIndex(current => current === index ? current : index)
      }
      const step = delta => setActiveIndex(current => {
        const index = Math.min(values.length - 1, Math.max(0, (current ?? 0) + delta))
        return index
      })

      const pill = activeIndex === null ? null : (() => {
        const unit = field === 'turns' ? t('unitTurns') : t('unitTools')
        const text = `${series[activeIndex].date.slice(5)} · ${shortCount(values[activeIndex])} ${unit}`
        const pillWidth = text.length * 5.7 + 16
        const left = Math.min(Math.max(x(activeIndex) - pillWidth / 2, 1), width - pillWidth - 1)
        const top = Math.max(1, y(values[activeIndex]) - 27)
        return h('g', { className: 'bt-act-pill', 'aria-hidden': true },
          h('rect', { x: left, y: top, width: pillWidth, height: 19, rx: 5, stroke: color }),
          h('text', { x: left + pillWidth / 2, y: top + 13, textAnchor: 'middle' }, text))
      })()

      return h('div', { className: 'bt-act-panel' },
        h('div', { className: 'bt-act-panel-head' },
          h('span', { className: 'bt-act-panel-name', style: { color } }, label),
          h('span', { className: 'bt-act-panel-meta' },
            h('span', null, t('peakLabel'), h('b', null, shortCount(max))),
            h('span', { className: 'bt-act-sep' }, '·'),
            h('span', null, t('totalLabel'), h('b', null, shortCount(total))))),
        h('div', {
          className: 'bt-act-plot',
          ref: wrapRef,
          tabIndex: 0,
          role: 'img',
          'aria-label': `${label}: ${total} total, peak ${max}. Use arrow keys to read each day.`,
          onKeyDown: event => {
            if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1) }
            if (event.key === 'ArrowRight') { event.preventDefault(); step(1) }
            if (event.key === 'Escape') setActiveIndex(null)
          },
          onBlur: () => setActiveIndex(null),
          onPointerMove: track,
          onPointerDown: track,
          onPointerLeave: () => setActiveIndex(null),
        },
        h('svg', {
          ref: svgRef,
          viewBox: `0 0 ${width} ${height}`, width: '100%', height, 'aria-hidden': true,
        },
        h('line', { className: 'bt-act-axis-line', x1: pad, x2: width - pad, y1: height - 22, y2: height - 22 }),
        dash ? null : h('path', { d: area, fill: color, fillOpacity: 0.14 }),
        h('path', {
          d: points, fill: 'none', stroke: color, strokeWidth: 1.7, strokeLinejoin: 'round',
          strokeDasharray: dash ? '4 3' : undefined,
        }),
        activeIndex === null ? null : h('g', null,
          h('line', { x1: x(activeIndex), x2: x(activeIndex), y1: 4, y2: height - 22, stroke: color, strokeOpacity: 0.3, strokeWidth: 1 }),
          h('circle', { cx: x(activeIndex), cy: y(values[activeIndex]), r: 3.4, fill: color, stroke: '#141519', strokeWidth: 1.5 })),
        pill),
        h('div', { className: 'bt-act-axis-row' }, ticks)))
    }

    /**
     * The small "?" that carries an explanation instead of a permanent line of
     * 10px text. Opens on hover, on focus, or on tap; Escape closes it.
     */
    function HelpTip ({ text, label }) {
      const [open, setOpen] = useState(false)
      const id = useRef(`bt-help-${Math.random().toString(36).slice(2, 9)}`)
      return h('span', { className: 'bt-help' },
        h('button', {
          type: 'button',
          className: 'bt-help-btn',
          'aria-label': label ?? text,
          'aria-describedby': open ? id.current : undefined,
          'aria-expanded': open ? 'true' : 'false',
          onMouseEnter: () => setOpen(true),
          onMouseLeave: () => setOpen(false),
          onFocus: () => setOpen(true),
          onBlur: () => setOpen(false),
          onClick: () => setOpen(value => !value),
          onKeyDown: event => { if (event.key === 'Escape') setOpen(false) },
        }, '?'),
        open ? h('span', { className: 'bt-help-pop', role: 'tooltip', id: id.current }, text) : null)
    }

    /** 7 × 24 grid; every cell answers a keyboard focus with its own value. */
    /** Blue ramp shared by both heatmaps; `step` is 0…1. */
    function heatColor (step) {
      return step === 0 ? undefined : `rgba(124,156,255,${(0.10 + step * 0.85).toFixed(2)})`
    }

    /** Weekday × hour grid, with the weekday totals beside it so a wide card is not half empty. */
    function HourGrid ({ hours }) {
      const [active, setActive] = useState(null)
      const names = String(translate('activityWeekdays') ?? '').split(',')
      const max = Math.max(1, ...hours.flat())
      const totals = hours.map(row => row.reduce((sum, value) => sum + value, 0))
      const totalMax = Math.max(1, ...totals)
      const cells = []
      let activeCells = 0
      cells.push(h('span', { key: 'corner' }))
      for (let hour = 0; hour < 24; hour += 1) {
        cells.push(h('span', { key: `h${hour}`, className: 'bt-act-hm-hour' }, hour % 3 === 0 ? String(hour) : ''))
      }
      hours.forEach((row, day) => {
        cells.push(h('span', { key: `d${day}`, className: 'bt-act-hm-day' }, names[day]))
        row.forEach((value, hour) => {
          if (value > 0) activeCells += 1
          const step = value === 0 ? 0 : Math.log1p(value) / Math.log1p(max)
          cells.push(h('span', {
            key: `c${day}-${hour}`,
            className: 'bt-act-hm-cell' + (value === 0 ? '' : ' is-on'),
            style: { background: heatColor(step) },
            tabIndex: 0,
            role: 'img',
            'aria-label': `${names[day]} ${hour}:00 · ${value}`,
            onMouseEnter: () => setActive({ day, hour, value }),
            onMouseLeave: () => setActive(null),
            onFocus: () => setActive({ day, hour, value }),
            onBlur: () => setActive(null),
          }))
        })
      })
      return h(React.Fragment, null,
        h('div', { className: 'bt-act-heat-body' },
          h('div', { className: 'bt-act-heat' }, cells),
          h('div', { className: 'bt-act-weekdays' },
            h('div', { className: 'bt-act-weekdays-head' }, t('weekdayTotal')),
            totals.map((value, day) => h('div', {
              key: `w${day}`,
              className: 'bt-act-weekday' + (active !== null && active.day === day ? ' is-live' : ''),
            },
            h('span', null, names[day]),
            h('i', { style: { width: `${Math.max(2, value / totalMax * 100)}%` } }),
            h('b', null, shortCount(value)))))),
        h('div', { className: 'bt-act-heat-foot' },
          h('span', { className: 'bt-act-callout' + (active === null ? '' : ' is-live') },
            active === null
              ? h(React.Fragment, null, t('heatHintHour'))
              : h(React.Fragment, null,
                `${names[active.day]} ${active.hour}:00–${active.hour + 1}:00 · `,
                h('b', null, String(active.value)))),
          h('span', { className: 'bt-act-scale' }, '0',
            [0, 0.25, 0.5, 0.75, 1].map(step => h('i', { key: step, style: { background: heatColor(step) ?? '#232833' } })),
            shortCount(max))),
        h('details', { className: 'bt-act-details' },
          h('summary', null, t('activityHeatTable', { n: activeCells })),
          h('div', { className: 'bt-act-fallback' },
            h('table', null,
              h('tbody', null, hours.flatMap((row, day) => row.map((value, hour) => value === 0 ? null : h('tr', { key: `f${day}-${hour}` },
                h('td', null, names[day]),
                h('td', null, `${hour}:00`),
                h('td', null, String(value))))))))))
    }

    /**
     * One cell per day for the last year, GitHub-style. Cells size themselves to
     * the card so the grid fills a wide window instead of huddling in a corner.
     */
    function DayCalendar ({ series }) {
      const [active, setActive] = useState(null)
      const wrapRef = useRef(null)
      const measured = useMeasuredWidth(wrapRef)
      const geo = useMemo(() => {
        const byDate = new Map((series ?? []).map(entry => [entry.date, entry.turns + entry.tools]))
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const days = []
        for (let index = 363; index >= 0; index -= 1) {
          const date = new Date(today.getTime() - index * ACTIVITY_DAY)
          const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
          days.push({ key, weekday: date.getDay(), month: date.getMonth(), value: byDate.get(key) ?? 0 })
        }
        // pad the first week so every column starts on Sunday
        const lead = new Array(days[0].weekday).fill(null)
        const cells = [...lead, ...days]
        const weeks = Math.ceil(cells.length / 7)
        const max = Math.max(1, ...days.map(day => day.value))
        const monthLabels = []
        let lastMonth = -1
        for (let week = 0; week < weeks; week += 1) {
          const first = cells.slice(week * 7, week * 7 + 7).find(Boolean)
          if (first !== undefined && first.month !== lastMonth) {
            lastMonth = first.month
            monthLabels.push({ week, label: `${first.month + 1} 月` })
          }
        }
        return { cells, weeks, max, monthLabels, first: days[0].key, last: days[days.length - 1].key }
      }, [series])
      const { cells, weeks, max, monthLabels, first, last } = geo
      const gap = 2
      const cell = Math.min(26, Math.max(11, Math.floor(((measured || 900) - 26) / weeks) - gap))
      const names = String(translate('activityWeekdays') ?? '').split(',')
      const activeDays = cells.filter(cell => cell !== null && cell.value > 0).length
      return h('div', { className: 'bt-act-cal' },
        h('div', { className: 'bt-act-cal-months', style: { paddingLeft: 26 } },
          monthLabels.map(entry => h('span', {
            key: entry.week,
            style: { left: `${(entry.week / weeks) * 100}%` },
          }, entry.label))),
        h('div', { className: 'bt-act-cal-body', ref: wrapRef },
          h('div', {
            className: 'bt-act-cal-days',
            style: { gridTemplateRows: `repeat(7, ${cell}px)`, gap: `${gap}px` },
          },
          names.map((name, index) => h('span', { key: `n${index}` }, name))),
          h('div', {
            className: 'bt-act-cal-grid',
            style: { gridAutoColumns: `${cell}px`, gridTemplateRows: `repeat(7, ${cell}px)`, gap: `${gap}px` },
          },
          cells.map((day, index) => day === null
            ? h('span', { key: `x${index}`, className: 'bt-act-cal-cell is-blank' })
            : h('span', {
              key: day.key,
              className: 'bt-act-cal-cell',
              style: { background: heatColor(day.value === 0 ? 0 : Math.log1p(day.value) / Math.log1p(max)), width: cell, height: cell },
              tabIndex: 0,
              role: 'img',
              'aria-label': `${day.key} · ${day.value}`,
              onMouseEnter: () => setActive(day),
              onMouseLeave: () => setActive(null),
              onFocus: () => setActive(day),
              onBlur: () => setActive(null),
            })))),
        h('div', { className: 'bt-act-heat-foot' },
          h('span', { className: 'bt-act-callout' + (active === null ? '' : ' is-live') },
            active === null
              ? h(React.Fragment, null, t('heatCalendarHint', { active: activeDays }))
              : h(React.Fragment, null, `${active.key} · `, h('b', null, String(active.value)))),
          h('span', { className: 'bt-act-scale' }, '0',
            [0, 0.25, 0.5, 0.75, 1].map(step => h('i', { key: step, style: { background: heatColor(step) ?? '#232833' } })),
            shortCount(max))))
    }

    /** Card body: rhythm by weekday-hour, or rhythm by day. */
    function HeatMap ({ hours, series }) {
      const [mode, setMode] = useState('hour')
      return h('div', null,
        h('div', { className: 'bt-act-modes', role: 'group', 'aria-label': t('heatModes') },
          [['hour', 'heatModeHour'], ['day', 'heatModeDay']].map(([key, label]) => h('button', {
            key,
            type: 'button',
            className: 'bt-act-mode-btn' + (mode === key ? ' is-on' : ''),
            'aria-pressed': mode === key ? 'true' : 'false',
            onClick: () => setMode(key),
          }, t(label)))),
        mode === 'hour' ? h(HourGrid, { hours }) : h(DayCalendar, { series }))
    }

    /** Tiny per-project trend; decorative, so it stays out of the a11y tree. */
    function Spark ({ values, color }) {
      const width = 96
      const height = 24
      const max = Math.max(1, ...values)
      const points = values.map((value, index) => `${(index * width / Math.max(1, values.length - 1)).toFixed(1)},${(height - 3 - (value / max) * (height - 6)).toFixed(1)}`).join(' ')
      return h('svg', {
        viewBox: `0 0 ${width} ${height}`, width, height: height, 'aria-hidden': true, className: 'bt-act-spark',
      },
        h('polyline', { points, fill: 'none', stroke: color ?? '#7c9cff', strokeWidth: 1.4, opacity: 0.85 }))
    }

    /** Six buckets; hover or focus a bar to read that bucket. */
    function Histogram ({ counts, labels }) {
      const [active, setActive] = useState(null)
      const max = Math.max(1, ...counts)
      return h('div', { className: 'bt-act-hist' },
        counts.map((count, index) => h('button', {
          key: labels[index],
          type: 'button',
          className: 'bt-act-hist-col' + (active === index ? ' is-live' : ''),
          'aria-label': `${labels[index]}: ${count}`,
          onMouseEnter: () => setActive(index),
          onMouseLeave: () => setActive(current => current === index ? null : current),
          onFocus: () => setActive(index),
          onBlur: () => setActive(current => current === index ? null : current),
          onClick: () => setActive(current => current === index ? null : index),
        },
        h('span', { className: 'bt-act-hist-num' }, String(count)),
        h('i', { style: { height: `${Math.max(2, count / max * 70)}px` } }),
        h('span', { className: 'bt-act-hist-label' }, labels[index]))))
    }

    function StatusDonut ({ parts }) {
      const [active, setActive] = useState(null)
      const total = parts.reduce((sum, part) => sum + part.value, 0) || 1
      const size = 116
      const radius = size / 2 - 10
      const circumference = 2 * Math.PI * radius
      let offset = 0
      const arcs = parts.map(part => {
        const length = (part.value / total) * circumference
        const arc = h('circle', {
          key: part.label,
          cx: size / 2, cy: size / 2, r: radius, fill: 'none', stroke: part.color,
          strokeWidth: active === part.label ? 13 : 10,
          opacity: active === null || active === part.label ? 1 : 0.35,
          onMouseEnter: () => setActive(part.label),
          onMouseLeave: () => setActive(null),
          strokeDasharray: `${length.toFixed(2)} ${(circumference - length).toFixed(2)}`,
          strokeDashoffset: (-offset).toFixed(2),
          transform: `rotate(-90 ${size / 2} ${size / 2})`,
        })
        offset += length
        return arc
      })
      return h('div', { className: 'bt-act-donut' },
        h('svg', { viewBox: `0 0 ${size} ${size}`, width: size, height: size, role: 'img', 'aria-label': parts.map(part => `${part.label} ${part.value}`).join('，') },
          arcs,
          h('text', { x: size / 2, y: size / 2 - 1, textAnchor: 'middle', className: 'bt-act-donut-num' },
            String(active === null ? parts.reduce((sum, part) => sum + part.value, 0) : parts.find(part => part.label === active)?.value ?? 0)),
          h('text', { x: size / 2, y: size / 2 + 13, textAnchor: 'middle', className: 'bt-act-donut-cap' }, active ?? t('total'))),
        h('div', { className: 'bt-act-donut-legend' },
          parts.map(part => h('span', { key: part.label },
            h('i', { style: { background: part.color } }),
            part.label,
            h('b', null, String(part.value))))))
    }

    function ActivityPanel ({ liveCounts }) {
      const [doc, setDoc] = useState(null)
      const [days, setDays] = useState(7)
      const [sortKey, setSortKey] = useState('tokens')
      const [problem, setProblem] = useState(null)
      const [pollLeft, setPollLeft] = useState(0)
      const [tick, setTick] = useState(0)

      // One fetch, every window: the Host ships per-session facts and the panel
      // aggregates, so switching 7/30/90/all never goes back to the network.
      useEffect(() => {
        let cancelled = false
        let timer = null
        let left = pollLeft
        const load = async () => {
          try {
            const next = await api('/activity?days=400')
            if (cancelled) return
            setDoc(next)
            setProblem(null)
            if (next.scanning === true || left > 0) {
              left = Math.max(0, left - 1)
              timer = setTimeout(load, 900)
            }
          } catch (error) {
            if (!cancelled) setProblem(error.message)
          }
        }
        void load()
        return () => { cancelled = true; if (timer !== null) clearTimeout(timer) }
      }, [tick])

      const refresh = () => {
        setProblem(null)
        setPollLeft(3)
        setTick(value => value + 1)
        void api('/activity/refresh', {}).catch(() => {})
      }

      if (doc === null) {
        return h('div', { className: 'bt-act' },
          problem === null
            ? h('div', { className: 'bt-act-loading' }, t('activityScanning'))
            : h('div', { className: 'bt-empty' },
              problem,
              h('button', { type: 'button', className: 'bt-btn', onClick: refresh }, t('activityRetry'))))
      }

      const data = doc.data ?? { series: [], hours: [], projectDays: {}, sessions: [] }
      const series = days >= 400 ? fullSeries(data.series) : windowedSeries(data.series, days)
      const activeDays = series.filter(entry => entry.turns + entry.tools > 0).length
      const windowTurns = series.reduce((sum, entry) => sum + entry.turns, 0)
      const windowTools = series.reduce((sum, entry) => sum + entry.tools, 0)

      // Every number below is scoped to the chosen window, so the KPI, the table,
      // the histogram and the cost card always agree with each other.
      const cutoff = Date.now() - days * ACTIVITY_DAY
      const sessions = (data.sessions ?? []).filter(session => days >= 400 || session.lastPromptAt >= cutoff)
      const sessionsWithSpend = sessions.filter(session => session.input + session.output > 0)
      const input = sessions.reduce((sum, session) => sum + session.input, 0)
      const output = sessions.reduce((sum, session) => sum + session.output, 0)
      const cacheRead = sessions.reduce((sum, session) => sum + session.cacheRead, 0)
      const all = input + output + cacheRead
      const hit = cacheRead / (cacheRead + input || 1)

      const byProject = new Map()
      for (const session of sessions) {
        const cwd = session.cwd
        const base = byProject.get(cwd) ?? { cwd, sessions: 0, turns: 0, tokens: 0, idle: 0 }
        base.sessions += 1
        base.turns += session.turns
        base.tokens += session.input + session.output
        const idleDays = Math.floor((Date.now() - session.lastPromptAt) / ACTIVITY_DAY)
        if (session.lastPromptAt > 0 && idleDays >= 3) base.idle += 1
        byProject.set(cwd, base)
      }
      const projects = [...byProject.values()]
      const totalTokens = Math.max(1, projects.reduce((sum, project) => sum + project.tokens, 0))
      const maxTokens = Math.max(1, ...projects.map(project => project.tokens))
      const sorted = [...projects].sort((a, b) => (b[sortKey] ?? b.tokens) - (a[sortKey] ?? a.tokens))
      const shownProjects = sorted.slice(0, 10)
      const rest = sorted.slice(10)
      const restSessions = rest.reduce((sum, project) => sum + project.sessions, 0)
      const restTokens = rest.reduce((sum, project) => sum + project.tokens, 0)

      const edges = [50000, 200000, 500000, 1000000, 5000000]
      const bucketLabels = ['<50k', '50–200k', '200–500k', '0.5–1M', '1–5M', '5M+']
      const histogram = new Array(6).fill(0)
      for (const session of sessionsWithSpend) {
        let index = edges.findIndex(edge => session.input + session.output < edge)
        if (index === -1) index = 5
        histogram[index] += 1
      }

      const zombies = sessions
        .map(session => ({ ...session, tokens: session.input + session.output, idleDays: Math.floor((Date.now() - session.lastPromptAt) / ACTIVITY_DAY) }))
        .filter(session => session.tokens >= 500000 && session.idleDays >= 3)
        .sort((a, b) => (b.tokens * b.idleDays) - (a.tokens * a.idleDays))
        .slice(0, 6)

      const sparkFor = cwd => {
        const bucket = data.projectDays?.[cwd] ?? {}
        const out = []
        for (let index = Math.min(days, 400) - 1; index >= 0; index -= 1) {
          const date = new Date(Date.now() - index * ACTIVITY_DAY)
          const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
          out.push(bucket[key] ?? 0)
        }
        return out
      }

      const statusParts = [
        { label: t('pending'), value: liveCounts.pending, color: '#f0a35e' },
        { label: t('unread'), value: liveCounts.unread, color: '#4fbf82' },
        { label: t('running'), value: liveCounts.running, color: '#5b8cff' },
        { label: t('done'), value: liveCounts.done, color: '#67c98a' },
        { label: t('idle'), value: liveCounts.idle, color: '#4a505d' },
      ]

      const kpi = (label, value, unit, hint, help = null) => h('div', { key: label, className: 'bt-act-kpi' },
        h('div', { className: 'bt-act-kpi-k' }, label, help === null ? null : h(HelpTip, { text: help })),
        h('div', { className: 'bt-act-kpi-v' }, h('b', null, value), unit === '' ? null : h('i', null, unit)),
        h('div', { className: 'bt-act-kpi-h' }, hint))

      const section = (title, hint, children) => h('section', { className: 'bt-act-section' },
        h('div', { className: 'bt-act-section-head' },
          h('h3', null, title), hint === null ? null : h(HelpTip, { text: hint }), h('i', null)),
        children)

      const windowLabel = days >= 400 ? '' : t('activityDaysUnit', { days })
      const rhythm = section(t('sectionRhythm'), t('sectionRhythmHint'),
        h('div', null,
          h('div', { className: 'bt-act-kpis' },
            kpi(t('activityKpiSpend'), shortCount(all), 'token', t('activitySpendHint', { input: shortCount(input), output: shortCount(output) })),
            kpi(t('activityKpiHit'), (hit * 100).toFixed(1), '%', t('activityCacheHint', { value: shortCount(cacheRead) })),
            kpi(t('activityKpiTurns'), String(windowTurns), '', t('activityToolsHint', { value: shortCount(windowTools) })),
            kpi(t('activityKpiDays'), String(activeDays), windowLabel, days >= 400 ? t('activityAllDays') : '')),
          h('div', { className: 'bt-act-card' },
            h('div', { className: 'bt-act-card-head' },
              h('h4', null, t('activityHeatmap')),
              h(HelpTip, { text: t('activityHeatmapHint') })),
            h(HeatMap, { hours: data.hours ?? [], series: data.series ?? [] })),
          h('div', { className: 'bt-act-card' },
            h('div', { className: 'bt-act-card-head' },
              h('h4', null, t('activityDaily')),
              h(HelpTip, { text: t('activityDailyHint') })),
            h('div', { className: 'bt-act-duo' },
              h(MiniTrend, { series, field: 'turns', color: '#7c9cff', label: t('activityTurns') }),
              h(MiniTrend, { series, field: 'tools', color: '#67c98a', dash: true, label: t('activityTools') })))))

      const header = (key, label) => h('th', {
        className: 'is-sortable' + (sortKey === key ? ' is-on' : ''),
        'aria-sort': sortKey === key ? 'descending' : 'none',
        onClick: () => setSortKey(key),
      }, label + (sortKey === key ? ' ↓' : ''))

      const projectRows = shownProjects.map((project, index) => {
        const name = project.cwd.split('/').filter(Boolean).pop() ?? project.cwd
        const color = PALETTE[index % PALETTE.length]
        const share = project.tokens / totalTokens * 100
        return h('tr', { key: project.cwd || String(index) },
          h('td', null, h('span', { className: 'bt-act-proj' }, h('i', { style: { background: color } }), h('b', { title: project.cwd }, name))),
          h('td', null, h(Spark, { values: sparkFor(project.cwd), color })),
          h('td', { className: 'is-num' }, String(project.sessions)),
          h('td', { className: 'is-num' }, String(project.turns)),
          h('td', { className: 'is-num' },
            h('span', { className: 'bt-act-share' }, h('i', { style: { width: `${(project.tokens / maxTokens * 100).toFixed(1)}%`, background: color } })),
            h('span', { className: 'bt-act-share-num' }, `${share.toFixed(1)}%`)),
          h('td', { className: 'is-num' }, shortCount(project.tokens)),
          h('td', { className: 'is-num' + (project.idle >= 10 ? ' is-warn' : '') }, project.idle === 0 ? '—' : t('activityIdleUnit', { n: project.idle })))
      })

      const spend = section(t('sectionSpend'), t('sectionSpendHint'),
        h('div', { className: 'bt-act-split' },
          h('div', { className: 'bt-act-card' },
            h('table', { className: 'bt-act-table' },
              h('thead', null, h('tr', null,
                h('th', null, t('activityProjects')),
                h('th', null, t('activityShape')),
                h('th', null, t('activitySessions')),
                header('turns', t('activityTurns')),
                h('th', null, t('activityShare')),
                header('tokens', t('activitySpend')),
                header('idle', t('activityIdle')))),
              h('tbody', null, projectRows),
              h('tfoot', null, h('tr', null, h('td', { colSpan: 7 },
                t('activityRest', { n: rest.length, sessions: restSessions, tokens: shortCount(restTokens) })))))),
          h('div', { className: 'bt-act-col' },
            h('div', { className: 'bt-act-card' },
              h('h4', null, t('activityCost')),
              h('div', { className: 'bt-act-hit' }, h('b', null, `${(hit * 100).toFixed(1)}%`), h('span', null, t('activityHitHint'))),
              [[t('activityCostInput'), input, '#7c9cff'], [t('activityCostOutput'), output, '#67c98a'], [t('activityCostCache'), cacheRead, '#f0a35e']].map(entry => h('div', { key: entry[0], className: 'bt-act-costrow' },
                h('span', null, entry[0]),
                h('span', { className: 'bt-act-track' }, h('i', { style: { width: `${Math.max(1.5, entry[1] / Math.max(1, all) * 100).toFixed(1)}%`, background: entry[2] } })),
                h('b', null, shortCount(entry[1]))))),
            h('div', { className: 'bt-act-card' },
              h('div', { className: 'bt-act-card-head' },
                h('h4', null, t('activityDist')),
                h(HelpTip, { text: t('activityDistHint') })),
              h(Histogram, { counts: histogram, labels: bucketLabels })))))

      const health = section(t('sectionHealth'), t('sectionHealthHint'),
        h('div', { className: 'bt-act-split' },
          h('div', { className: 'bt-act-card' },
            h('div', { className: 'bt-act-card-head' },
              h('h4', null, t('activityZombie')),
              h(HelpTip, { text: t('activityZombieHint') })),
            h('div', { className: 'bt-act-zombies' },
              zombies.length === 0
                ? h('div', { className: 'bt-act-hint' }, t('activityZombieNone'))
                : zombies.map(session => h('div', { key: session.id, className: 'bt-act-zrow', title: session.title || session.id },
                  h('span', { className: 'bt-act-zrow-t' }, session.title || session.id),
                  h('span', { className: 'bt-act-zrow-v' }, shortCount(session.tokens)),
                  h('span', { className: 'bt-act-zrow-d' }, `${session.idleDays} d`))))),
          h('div', { className: 'bt-act-card' },
            h('h4', null, t('activityStatus')),
            h(StatusDonut, { parts: statusParts }))))

      const progress = doc.scanning
        ? h('div', { className: 'bt-act-progress' },
          h('div', { className: 'bt-act-progress-bar' },
            h('i', { style: { width: `${Math.round(((doc.progress?.done ?? 0) / Math.max(1, doc.progress?.total ?? 1)) * 100)}%` } })),
          h('div', { className: 'bt-act-progress-text' },
            t('activityProgress', { done: doc.progress?.done ?? 0, total: doc.progress?.total ?? 0 }),
            ' · ', t('activityScanningHint')))
        : null

      const empty = activeDays === 0 && sessions.length === 0 && doc.scanning !== true
        ? h('div', { className: 'bt-empty' }, t('activityEmpty'), ' — ', t('activityEmptyHint'))
        : null

      return h('div', { className: 'bt-act' },
        h('div', { className: 'bt-act-bar' },
          h('div', { className: 'bt-act-windows' },
            WINDOWS.map(([size, key]) => h('button', {
              key: size,
              type: 'button',
              className: 'bt-act-window' + (days === size ? ' is-on' : ''),
              'aria-pressed': days === size ? 'true' : 'false',
              onClick: () => setDays(size),
            }, t(key)))),
          h('div', { className: 'bt-act-status' },
            h('span', { className: 'bt-act-scan' + (doc.scanning ? ' is-busy' : '') },
              doc.scanning
                ? t('activityScanning')
                : t('activityStale', { time: (data.generatedAt ?? 0) === 0 ? '—' : new Date(data.generatedAt).toLocaleString(undefined, { hour12: false }).slice(5, 16) })),
            h('button', { type: 'button', className: 'bt-btn bt-act-refresh', onClick: refresh }, t('activityRefresh')))),
        problem === null ? null : h('div', { className: 'bt-act-problem' }, problem),
        progress,
        doc.hasPersistence === false ? h('div', { className: 'bt-act-problem' }, t('activityNoPersistence')) : null,
        rhythm,
        spend,
        health,
        empty)
    }

    function OverviewPanel (props) {
      const ids = props.useSessions(state => state.ids)
      const byId = props.useSessions(state => state.byId)
      const workspaceItems = props.useWorkspaces(state => state.items)
      const archivedIds = props.useWorkspaces(state => state.archivedSessionIds)
      const statuses = props.useSessionStatus(map => map)
      const snap = useStore()
      const currentUi = useUi()
      const [tab, setTab] = useState('sessions')
      const [selectedTags, setSelectedTags] = useState([])
      const [tagMode, setTagMode] = useState(TAG_MATCH.all)
      const [tagQuery, setTagQuery] = useState('')
      const [dropOpen, setDropOpen] = useState(false)
      const [tagCursor, setTagCursor] = useState(0)
      const [tagKeys, setTagKeys] = useState(false)
      const [showArchived, setShowArchived] = useState(false)
      const [viewPrefs, setViewPrefs] = useState(readViewPrefs)
      const filterRef = useRef(null)
      const barRef = useRef(null)
      const [importText, setImportText] = useState('')
      const [report, setReport] = useState(null)
      const fileRef = useRef(null)

      const archived = new Set(archivedIds ?? [])
      const index = { byPath: new Map(), paths: [] }
      const sessionWorkspace = new Map()
      for (const workspace of workspaceItems ?? []) {
        const path = cleanPath(workspace.path)
        if (path !== '' && !index.byPath.has(path)) {
          index.byPath.set(path, workspace)
          index.paths.push(path)
        }
        for (const sessionId of workspace.sessionIds ?? []) sessionWorkspace.set(sessionId, workspace)
      }

      // A Session's project comes from the workspace that owns the row; fading
      // that, from the nearest ancestor directory, so a worktree counts as its
      // parent project instead of a project of its own.
      const projectFor = summary => {
        const direct = sessionWorkspace.get(summary.id)
        if (direct !== undefined) {
          const path = cleanPath(direct.path)
          return { key: direct.workspaceId, name: direct.title ?? baseName(path), dirName: '', seed: path }
        }
        const cwd = cleanPath(summary.cwd ?? '')
        const hit = cwd === '' ? null : ancestorWorkspace(cwd, index)
        if (hit !== null) {
          const path = cleanPath(hit.path)
          return { key: hit.workspaceId, name: hit.title ?? baseName(path), dirName: '', seed: path }
        }
        return { key: UNASSIGNED, name: t('unassigned'), dirName: baseName(cwd), seed: UNASSIGNED }
      }

      const all = []
      for (const id of ids ?? []) {
        const summary = byId?.[id]
        if (summary === undefined || summary.blank === true) continue
        all.push(summary)
      }
      const colors = projectColors([...index.paths, UNASSIGNED])
      const projectBySession = new Map()
      for (const summary of all) projectBySession.set(summary.id, projectFor(summary))

      const tagIdsOf = sessionId => snap.sessions[sessionId]?.tagIds ?? []

      const rows = all
        .filter(summary => showArchived || !archived.has(summary.id))
        .filter(summary => tagFilterMatches(tagIdsOf(summary.id), selectedTags, tagMode))
        .map(summary => ({
          summary,
          status: statusOf(summary.id, statuses, snap.sessions),
          project: projectBySession.get(summary.id),
        }))
        .sort((a, b) => (STATUS[a.status].rank - STATUS[b.status].rank) ||
          ((b.summary.updatedAt ?? 0) - (a.summary.updatedAt ?? 0)))

      // The subtitle counts registered projects, so archiving every session of a
      // project (or narrowing by tag) never changes the number.
      const projectTotal = index.paths.length

      const groups = []
      if (!viewPrefs.flat) {
        const buckets = new Map()
        for (const row of rows) {
          let bucket = buckets.get(row.project.key)
          if (bucket === undefined) {
            bucket = { project: row.project, rows: [], score: 0, latest: 0 }
            buckets.set(row.project.key, bucket)
            groups.push(bucket)
          }
          bucket.rows.push(row)
          bucket.score += STATUS[row.status].weight
          bucket.latest = Math.max(bucket.latest, row.summary.updatedAt ?? 0)
        }
        groups.sort((a, b) => (b.score - a.score) || (b.latest - a.latest) || a.project.name.localeCompare(b.project.name))
      }

      // Counts describe the current filter; unfiltered they are the totals.
      const counts = Object.fromEntries([...COUNTED, 'idle'].map(status => [status, 0]))
      const liveCounts = Object.fromEntries([...COUNTED, 'idle'].map(status => [status, 0]))
      for (const summary of all) {
        const status = statusOf(summary.id, statuses, snap.sessions)
        if (liveCounts[status] !== undefined) liveCounts[status] += 1
      }
      for (const row of rows) if (counts[row.status] !== undefined) counts[row.status] += 1

      // Tag picker data. Usage ignores the tag filter itself, so a chosen tag
      // never hides the count it was chosen by.
      const tagUsage = new Map()
      for (const summary of all) {
        if (archived.has(summary.id) && !showArchived) continue
        for (const id of tagIdsOf(summary.id)) tagUsage.set(id, (tagUsage.get(id) ?? 0) + 1)
      }
      const tagOptions = snap.tags
        .map(tag => ({ tag, count: tagUsage.get(tag.id) ?? 0 }))
        .sort((a, b) => (b.count - a.count) || a.tag.name.localeCompare(b.tag.name))
      const matchingTags = searchTagsByName(tagOptions, tagQuery, option => option.tag.name)
      const tagIndex = Math.min(tagCursor, Math.max(0, matchingTags.length - 1))
      const selectedTagObjects = selectedTags
        .map(id => snap.tags.find(tag => tag.id === id))
        .filter(tag => tag !== undefined)

      const setView = next => {
        setViewPrefs(next)
        writeViewPrefs(next)
      }
      const toggleFlat = () => setView({ ...viewPrefs, flat: !viewPrefs.flat })
      const toggleGroup = key => {
        const collapsed = viewPrefs.collapsed.includes(key)
          ? viewPrefs.collapsed.filter(item => item !== key)
          : [...viewPrefs.collapsed, key].slice(-COLLAPSED_LIMIT)
        setView({ ...viewPrefs, collapsed })
      }

      const setTags = next => {
        setSelectedTags(next)
        setTagCursor(0)
      }
      const toggleTag = id => {
        setTags(selectedTags.includes(id)
          ? selectedTags.filter(item => item !== id)
          : [...selectedTags, id])
        setTagQuery('')
      }
      const removeTag = id => setTags(selectedTags.filter(item => item !== id))
      const clearFilters = () => {
        setTags([])
        setTagQuery('')
        setDropOpen(false)
      }

      // The picker is a wrapped wall of bubbles, so vertical movement follows
      // the rendered rows instead of the flat index.
      const moveTagRow = step => {
        const nodes = [...(filterRef.current?.querySelectorAll('[data-tag-index]') ?? [])]
        const current = nodes[tagIndex]
        if (current === undefined) return
        const tops = [...new Set(nodes.map(node => node.offsetTop))].sort((a, b) => a - b)
        const nextTop = tops[tops.indexOf(current.offsetTop) + step]
        if (nextTop === undefined) return
        const row = nodes
          .map((node, index) => ({ node, index }))
          .filter(entry => entry.node.offsetTop === nextTop)
        const best = row.reduce((closest, entry) =>
          Math.abs(entry.node.offsetLeft - current.offsetLeft) < Math.abs(closest.node.offsetLeft - current.offsetLeft)
            ? entry
            : closest)
        setTagCursor(best.index)
      }

      const onTagKeyDown = event => {
        if (isComposingKey(event)) return
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault()
          const first = !tagKeys
          setTagKeys(true)
          // The first arrow press lands on the first option instead of skipping it,
          // and only then does the cursor become visible.
          if (!dropOpen) { setDropOpen(true); setTagCursor(0); return }
          if (first) { setTagCursor(0); return }
          moveTagRow(event.key === 'ArrowDown' ? 1 : -1)
        } else if (dropOpen && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
          event.preventDefault()
          setTagCursor(Math.min(matchingTags.length - 1, Math.max(0, tagIndex + (event.key === 'ArrowRight' ? 1 : -1))))
        } else if (event.key === 'Enter') {
          const option = matchingTags[tagIndex]
          if (dropOpen && option !== undefined) { event.preventDefault(); toggleTag(option.tag.id) }
        } else if (event.key === 'Escape') {
          if (dropOpen) { event.preventDefault(); setDropOpen(false) } else if (tagQuery !== '') setTagQuery('')
        } else if (event.key === 'Backspace' && tagQuery === '' && selectedTags.length > 0) {
          removeTag(selectedTags[selectedTags.length - 1])
        }
      }

      useEffect(() => {
        if (!dropOpen) return
        const node = filterRef.current?.querySelector(`[data-tag-index="${tagIndex}"]`)
        if (node !== undefined && node !== null && typeof node.scrollIntoView === 'function') {
          node.scrollIntoView({ block: 'nearest' })
        }
      }, [dropOpen, tagIndex])

      useEffect(() => {
        if (!dropOpen) return undefined
        const onPointerDown = event => {
          if (barRef.current !== null && !barRef.current.contains(event.target)) setDropOpen(false)
        }
        document.addEventListener('mousedown', onPointerDown)
        return () => document.removeEventListener('mousedown', onPointerDown)
      }, [dropOpen])

      const openSession = sessionId => {
        try { openSessionById(sessionId) } catch { /* ignore */ }
        selectPanel(null)
      }

      const doImport = async () => {
        let pack
        try {
          pack = JSON.parse(importText)
        } catch {
          notify(t('importBad'))
          return
        }
        const result = await importPack(pack)
        if (result !== null) {
          setReport(result)
          setImportText('')
          commitUi({ importOpen: false })
        }
      }

      const pickFile = async file => {
        if (!file) return
        try { setImportText(await file.text()) } catch { /* ignore */ }
      }

      const projectDot = (project, className) => h('span', {
        className: className ?? 'bt-proj-dot',
        style: { background: colors.get(project.seed) ?? PALETTE[0] },
        'aria-hidden': true,
      })

      const projectLabel = project => (project.dirName !== '' ? project.dirName : project.name)

      const rowNode = (row, showProject) => h('div', {
        key: row.summary.id,
        className: 'bt-row',
        role: 'button',
        tabIndex: 0,
        onClick: () => openSession(row.summary.id),
        onKeyDown: event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openSession(row.summary.id) } },
      },
      h('span', { className: `bt-dot is-${row.status}` }),
      h('span', { className: 'bt-row-title' }, row.summary.displayTitle || row.summary.title || String(row.summary.id)),
      showProject
        ? h('span', { className: 'bt-row-proj' },
          projectDot(row.project),
          h('span', { className: 'bt-row-proj-name', title: projectLabel(row.project) }, projectLabel(row.project)))
        : null,
      h('span', { className: 'bt-row-tags' },
        sessionTags(row.summary.id).slice(0, 3).map(tag => h(Chip, { key: tag.key, tag })),
        sessionTags(row.summary.id).length > 3 ? h('span', { className: 'bt-more' }, `+${sessionTags(row.summary.id).length - 3}`) : null),
      h('span', { className: 'bt-row-status' }, t(row.status)))

      const groupNode = group => {
        const collapsed = viewPrefs.collapsed.includes(group.project.key)
        const tally = Object.fromEntries(COUNTED.map(status => [status, 0]))
        for (const row of group.rows) if (tally[row.status] !== undefined) tally[row.status] += 1
        const showProject = group.project.key === UNASSIGNED
        return h('div', { key: group.project.key, className: 'bt-group' },
          h('button', {
            type: 'button',
            className: 'bt-group-head',
            style: { '--bt-proj': colors.get(group.project.seed) ?? PALETTE[0] },
            'aria-expanded': collapsed ? 'false' : 'true',
            title: collapsed ? t('expand') : t('collapse'),
            onClick: () => toggleGroup(group.project.key),
          },
          h('span', { className: 'bt-group-caret' + (collapsed ? '' : ' is-open'), 'aria-hidden': true },
            h(ChevronIcon, { size: 10 })),
          h('span', { className: 'bt-group-name' }, group.project.name),
          h('span', { className: 'bt-group-count' }, String(group.rows.length)),
          tallyChips(tally, true)),
          collapsed ? null : h('div', { className: 'bt-group-rows' }, group.rows.map(row => rowNode(row, showProject))))
      }

      return h('div', { className: 'bt-panel' },
        h('div', { className: 'bt-panel-head' },
          h('div', null,
            h('h2', { className: 'bt-panel-title' }, t('title')),
            h('div', { className: 'bt-panel-sub' }, t('subtitle'), projectTotal === 0 ? null : ` · ${projectTotal} ${t('projects')}`)),
          h('div', { className: 'bt-toolbar' },
            h('button', { type: 'button', className: 'bt-btn', onClick: () => { void exportPack() } }, t('export')),
            h('button', { type: 'button', className: 'bt-btn', onClick: () => commitUi({ importOpen: true }) }, t('import')),
            h('button', { type: 'button', className: 'bt-btn', onClick: () => commitUi({ manager: true, managerQuery: '' }) }, t('manage')))),
        h('div', { className: 'bt-tabs', role: 'tablist' },
          h('button', {
            type: 'button', role: 'tab',
            className: 'bt-tab' + (tab === 'sessions' ? ' is-on' : ''),
            'aria-selected': tab === 'sessions' ? 'true' : 'false',
            onClick: () => setTab('sessions'),
          }, t('tabSessions')),
          h('button', {
            type: 'button', role: 'tab',
            className: 'bt-tab' + (tab === 'activity' ? ' is-on' : ''),
            'aria-selected': tab === 'activity' ? 'true' : 'false',
            onClick: () => setTab('activity'),
          }, t('tabActivity'))),
        tab === 'activity'
          ? h(ActivityPanel, { liveCounts })
          : h(React.Fragment, null,
        h('div', { className: 'bt-counts', 'aria-live': 'polite' },
          tallyChips(counts),
          h('span', { className: 'bt-count' }, t('total') + ' ', h('b', null, String(rows.length)))),
        h('div', { className: 'bt-filters', ref: barRef },
          h('div', { className: 'bt-filter-row' },
            h('div', {
              className: 'bt-tagsearch',
              ref: filterRef,
              // Tabbing out closes the popup; clicking a bubble or a chip keeps
              // focus inside because those handlers cancel mousedown.
              onBlur: event => {
                const next = event.relatedTarget
                if (next === null || !event.currentTarget.contains(next)) setDropOpen(false)
              },
            },
              h('span', { className: 'bt-tagsearch-icon' }, h(SearchIcon, { size: 12 })),
              h('input', {
                type: 'text',
                className: 'bt-taginput',
                role: 'combobox',
                'aria-expanded': dropOpen ? 'true' : 'false',
                'aria-controls': 'bt-tag-listbox',
                'aria-autocomplete': 'list',
                'aria-label': t('tagSearch'),
                'aria-activedescendant': dropOpen && matchingTags.length > 0 ? `bt-tag-opt-${tagIndex}` : undefined,
                placeholder: t('tagSearch'),
                value: tagQuery,
                autoComplete: 'off',
                spellCheck: false,
                onChange: event => { setTagQuery(event.target.value); setTagCursor(0); setDropOpen(true) },
                onFocus: () => setDropOpen(true),
                onKeyDown: onTagKeyDown,
              }),
              dropOpen
                ? h('div', { className: 'bt-tagpop' },
                matchingTags.length === 0
                  ? h('div', { className: 'bt-tagpop-empty' },
                    h('span', null, t('noTagMatch', { name: tagQuery.trim() })),
                    h('button', {
                      type: 'button',
                      className: 'bt-clear',
                      onMouseDown: event => event.preventDefault(),
                      onClick: () => setTagQuery(''),
                    }, t('clearSearch')))
                  : h('div', {
                    className: 'bt-tagwall',
                    id: 'bt-tag-listbox',
                    role: 'listbox',
                    'aria-multiselectable': 'true',
                    'aria-label': t('tags'),
                    onMouseMove: () => { if (tagKeys) setTagKeys(false) },
                  },
                    matchingTags.map((option, position) => {
                      const isSelected = selectedTags.includes(option.tag.id)
                      return h('button', {
                        key: option.tag.id,
                        type: 'button',
                        role: 'option',
                        tabIndex: -1,
                        id: `bt-tag-opt-${position}`,
                        'data-tag-index': position,
                        'aria-selected': isSelected ? 'true' : 'false',
                        className: 'bt-tagbubble' +
                          (isSelected ? ' is-selected' : '') +
                          (tagKeys && position === tagIndex ? ' is-active' : ''),
                        style: { '--bt-bubble': option.tag.color },
                        onMouseDown: event => { event.preventDefault(); toggleTag(option.tag.id) },
                      },
                      h('span', { className: 'bt-tagbubble-name' }, option.tag.name),
                      h('span', { className: 'bt-tagbubble-count' }, String(option.count)),
                      isSelected ? h(CheckIcon, { size: 9 }) : null)
                    })),
                h('div', { className: 'bt-tagpop-hint', 'aria-hidden': 'true' }, t('tagKeys')))
                : null),
            h(HelpTip, { text: t('filterHint') }),
            h('div', { className: 'bt-selchips', role: 'group', 'aria-label': t('selectedTagsLabel') },
              selectedTagObjects.map(tag => h('span', {
                key: tag.id, className: 'bt-selchip', style: { '--bt-chip': tag.color },
              },
              h('span', { className: 'bt-selchip-name' }, tag.name),
              h('button', {
                type: 'button',
                className: 'bt-selchip-x',
                'aria-label': t('removeTag', { name: tag.name }),
                title: t('removeTag', { name: tag.name }),
                // Keep focus in the search box so arrows/Esc/Backspace survive a removal.
                onMouseDown: event => event.preventDefault(),
                onClick: () => removeTag(tag.id),
              }, h(CloseIcon, { size: 9 })))))),
          h('div', { className: 'bt-filter-row is-second' },
            selectedTags.length === 0
              ? null
              : h('span', { className: 'bt-filter-meta' },
                `${t('selectedTags', { n: selectedTags.length })} · ${t('filteredOf', { n: rows.length, total: all.length })}`),
            h('div', { className: 'bt-filter-actions' },
              selectedTags.length > 1
                ? h('div', { className: 'bt-mode', role: 'group', 'aria-label': t('tagMode') },
                  h('button', {
                    type: 'button',
                    className: 'bt-mode-btn' + (tagMode === TAG_MATCH.all ? ' is-on' : ''),
                    'aria-pressed': tagMode === TAG_MATCH.all ? 'true' : 'false',
                    onClick: () => setTagMode(TAG_MATCH.all),
                  }, t('modeAll')),
                  h('button', {
                    type: 'button',
                    className: 'bt-mode-btn' + (tagMode === TAG_MATCH.any ? ' is-on' : ''),
                    'aria-pressed': tagMode === TAG_MATCH.any ? 'true' : 'false',
                    onClick: () => setTagMode(TAG_MATCH.any),
                  }, t('modeAny')))
                : null,
              selectedTags.length > 0
                ? h('button', { type: 'button', className: 'bt-clear', onClick: clearFilters },
                  h(CloseIcon, { size: 10 }), t('clearFilter'))
                : null,
              h('label', { className: 'bt-archived' },
                h('input', { type: 'checkbox', checked: showArchived, onChange: event => setShowArchived(event.target.checked) }),
                t('showArchived')),
              h('div', { className: 'bt-viewtoggle', role: 'group', 'aria-label': t('viewLabel') },
                h('button', {
                  type: 'button',
                  className: 'bt-seg' + (viewPrefs.flat ? '' : ' is-on'),
                  'aria-pressed': viewPrefs.flat ? 'false' : 'true',
                  onClick: () => { if (viewPrefs.flat) toggleFlat() },
                }, t('viewGrouped')),
                h('button', {
                  type: 'button',
                  className: 'bt-seg' + (viewPrefs.flat ? ' is-on' : ''),
                  'aria-pressed': viewPrefs.flat ? 'true' : 'false',
                  onClick: () => { if (!viewPrefs.flat) toggleFlat() },
                }, t('viewFlat')))))),
        snap.phase === 'error' ? h('div', { className: 'bt-empty' },
          t('loadError'), h('button', { type: 'button', className: 'bt-btn', onClick: () => { void refresh() } }, t('retry'))) : null,
        rows.length === 0
          ? h('div', { className: 'bt-empty is-stacked' },
            selectedTags.length === 0
              ? t('empty')
              : h(React.Fragment, null,
                h('div', { className: 'bt-empty-title' }, t('emptyTitle')),
                h('div', { className: 'bt-empty-hint' },
                  tagMode === TAG_MATCH.all && selectedTags.length > 1 ? t('emptyHintAll') : t('emptyHintAny')),
                h('button', { type: 'button', className: 'bt-btn', onClick: clearFilters }, t('clearFilter'))))
          : null,
        h('div', { className: 'bt-list' },
          viewPrefs.flat ? rows.map(row => rowNode(row, true)) : groups.map(groupNode))),
        report !== null ? h('div', { className: 'bt-toast' },
          t('importReportTitle') + ' · ' + t('importReport', {
            added: report.added.length, skipped: report.skipped.length, conflicts: report.conflicts.length,
          }),
          h('button', { type: 'button', className: 'bt-link', onClick: () => setReport(null) }, t('close'))) : null,
        currentUi.manager ? h(ManagerModal, { snap, initialQuery: currentUi.managerQuery }) : null,
        currentUi.importOpen ? h(ImportModal, { importText, setImportText, onPick: pickFile, onRun: doImport, fileRef }) : null)
    }

    function ManagerModal ({ snap, initialQuery = '' }) {
      const [query, setQuery] = useState(initialQuery)
      // Short lists scan faster without a filter; long lists need one. A query
      // carried in from the picker keeps the field visible so the user does not
      // lose the context they just typed.
      const showSearch = snap.tags.length >= SEARCH_THRESHOLD || initialQuery !== '' || query !== ''
      const needle = showSearch ? query.trim().toLowerCase() : ''
      const matching = searchTagsByName(snap.tags, queryName)
      return h('div', { className: 'bt-modal-back', onMouseDown: event => { if (event.target === event.currentTarget) commitUi({ manager: false }) } },
        h('div', { className: 'bt-modal' },
          h('div', { className: 'bt-modal-head bt-manager-head' },
            h('span', null, t('manage')),
            showSearch && snap.tags.length > 0
              ? h('span', { className: 'bt-manager-count' }, `${matching.length}/${snap.tags.length}`)
              : null),
          showSearch && snap.tags.length > 0
            ? h('div', { className: 'bt-search-row bt-manager-search' },
              h('input', {
                className: 'bt-input bt-search', value: query, placeholder: t('searchPlaceholder'),
                maxLength: 16,
                autoFocus: true,
                onChange: event => setQuery(event.target.value),
              }),
              query === ''
                ? null
                : h('button', {
                  type: 'button', className: 'bt-search-clear',
                  title: t('clearSearch'), 'aria-label': t('clearSearch'),
                  onClick: () => setQuery(''),
                }, '×'))
            : null,
          h('div', { className: 'bt-manager' },
            snap.tags.length === 0 ? h('div', { className: 'bt-picker-empty' }, t('noTags')) : null,
            showSearch && snap.tags.length > 0 && matching.length === 0
              ? h('div', { className: 'bt-picker-empty' }, t('noMatch'))
              : null,
            matching.map(tag => h('div', { key: tag.id, className: 'bt-manager-row' },
              h('input', {
                className: 'bt-input bt-manager-name',
                defaultValue: tag.name,
                maxLength: 16,
                onBlur: event => { if (event.target.value.trim() !== tag.name) void updateTag(tag.id, { name: event.target.value }) },
                onKeyDown: event => {
                  if (event.key !== 'Enter' || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return
                  event.preventDefault()
                  if (isComposingKey(event)) return
                  event.currentTarget.blur()
                },
              }),
              h(ColorControl, { tag, onPick: color => { void updateTag(tag.id, { color }) } }),
              h('button', {
                type: 'button', className: 'bt-btn bt-danger bt-manager-delete',
                onClick: () => { if (window.confirm(t('deleteConfirm'))) void deleteTag(tag.id) },
              }, t('delete'))))),
          h('div', { className: 'bt-modal-foot' },
            h('button', { type: 'button', className: 'bt-btn', onClick: () => commitUi({ manager: false }) }, t('close')))))
    }

    function ImportModal ({ importText, setImportText, onPick, onRun, fileRef }) {
      return h('div', { className: 'bt-modal-back', onMouseDown: event => { if (event.target === event.currentTarget) commitUi({ importOpen: false }) } },
        h('div', { className: 'bt-modal' },
          h('div', { className: 'bt-modal-head' }, t('importTitle')),
          h('div', { className: 'bt-modal-hint' }, t('importHint')),
          h('textarea', {
            className: 'bt-textarea', value: importText, spellCheck: false, rows: 8,
            onChange: event => setImportText(event.target.value),
          }),
          h('div', { className: 'bt-modal-foot' },
            h('input', {
              ref: fileRef, type: 'file', accept: 'application/json,.json', style: { display: 'none' },
              onChange: event => { void onPick(event.target.files?.[0]) },
            }),
            h('button', { type: 'button', className: 'bt-btn', onClick: () => fileRef.current?.click() }, t('importFile')),
            h('button', { type: 'button', className: 'bt-btn', onClick: () => commitUi({ importOpen: false }) }, t('cancel')),
            h('button', { type: 'button', className: 'bt-btn is-primary', onClick: onRun }, t('importRun')))))
    }

    function PanelIcon () {
      return h(TagIcon, { size: 16 })
    }

    /* ------------------------------------------------------------------ */
    /* styles                                                              */
    /* ------------------------------------------------------------------ */

    const CSS = `
.bt-row-tags{display:inline-flex;align-items:center;gap:3px;overflow:hidden;flex:0 1 auto}
[class*="rowResting"]{display:flex;align-items:center}
[class*="rowResting"] > span:has(.bt-row-tags){order:-1}
[class*="rowResting"] .bt-row-tags{order:-1}
.bt-chip{display:inline-flex;align-items:center;height:16px;max-width:64px;padding:0 5px;border-radius:3px;border:1px solid transparent;font-size:10px;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:0 0 auto}
.bt-chip-button{cursor:pointer;font:inherit;font-size:10px}
.bt-chip.is-temp{border-style:dashed;background:transparent}
.bt-chip.is-temp::before{content:'';width:4px;height:4px;border-radius:50%;background:currentColor;opacity:.75;margin-right:3px}
.bt-picker-sect{font-size:10px;letter-spacing:.4px;color:var(--dsw-alias-text-3,rgba(255,255,255,.58));border-top:1px solid var(--dsw-alias-border-1,rgba(127,127,127,.22));padding-top:7px;margin-top:2px}
.bt-temp-list{display:flex;flex-direction:column;gap:1px}
.bt-temp-row{display:flex;align-items:center;gap:6px;padding:4px 6px;border-radius:5px}
.bt-temp-row:hover{background:var(--dsw-alias-bg-3,rgba(127,127,127,.13))}
.bt-temp-row .bt-pick-name{flex:1}
.bt-temp-action{border:0;background:transparent;color:var(--dsw-alias-text-3,rgba(255,255,255,.62));font:inherit;font-size:10.5px;cursor:pointer;padding:2px 4px;border-radius:3px}
.bt-temp-action:hover{background:var(--dsw-alias-bg-3,rgba(127,127,127,.16));color:var(--dsw-alias-text-1,inherit)}
.bt-swatch.is-temp{background:transparent !important;border:1px dashed currentColor}
.bt-chip-button:hover{filter:brightness(1.15)}
.bt-stamp{display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;border-radius:4px;border:1px solid rgba(79,191,130,.55);color:#4fbf82;flex:0 0 auto}
.bt-more{font-size:9.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.58));flex:0 0 auto}
.bt-action{display:grid;place-items:center;width:20px;height:20px;border:0;border-radius:4px;background:transparent;color:var(--dsw-alias-text-3,rgba(120,125,135,.95));cursor:pointer}
.bt-action:hover{background:var(--dsw-alias-bg-3,rgba(127,127,127,.14));color:var(--dsw-alias-text-1,inherit)}
.bt-action.is-on{color:#4fbf82}
.bt-menuitem{display:flex;align-items:center;gap:8px;width:100%;border:0;background:transparent;color:var(--dsw-alias-text-1,inherit);font:inherit;font-size:12px;text-align:left;padding:6px 8px;border-radius:5px;cursor:pointer}
.bt-menuitem:hover{background:var(--dsw-alias-bg-3,rgba(127,127,127,.14))}
.bt-menu-count{margin-left:auto;color:var(--dsw-alias-text-3,rgba(255,255,255,.58));font-size:11px}
.bt-hover{display:flex;flex-direction:column;gap:4px;margin:4px 0 6px;min-width:0}
.bt-hover-head{font-size:10px;letter-spacing:.4px;text-transform:uppercase;color:var(--dsw-alias-text-3,rgba(255,255,255,.58))}
.bt-hover-chips{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
.bt-head-tags{display:inline-flex;align-items:center;gap:4px;min-width:0;overflow:hidden;flex:0 1 auto}
.bt-head-tags .bt-chip{height:20px;max-width:110px;font-size:11px;padding:0 7px}
.bt-add-tag{height:22px;border:1px dashed var(--dsw-alias-border-2,rgba(127,127,127,.45));border-radius:4px;background:transparent;color:var(--dsw-alias-text-3,rgba(255,255,255,.58));font-size:11px;padding:0 7px;cursor:pointer;flex:0 0 auto}
.bt-add-tag:hover{color:var(--dsw-alias-text-1,inherit)}
.bt-overlay{position:fixed;inset:0;z-index:2147483000;pointer-events:auto}
.bt-picker{position:fixed;background:var(--dsw-alias-bg-1,#1e2129);border:1px solid var(--dsw-alias-border-1,rgba(127,127,127,.3));border-radius:10px;box-shadow:0 16px 44px rgba(0,0,0,.45);padding:8px;display:flex;flex-direction:column;gap:6px;max-height:min(470px,calc(100vh - 16px));overflow:auto}
.bt-picker-head{display:flex;align-items:center;gap:8px;font-size:11px;color:var(--dsw-alias-text-3,rgba(255,255,255,.58));padding:2px 4px}
.bt-picker-head-count{margin-left:auto;font-size:10px;color:var(--dsw-alias-text-3,rgba(127,127,127,.8))}
.bt-search-row{display:flex;gap:4px;align-items:center}
.bt-search{height:26px}
.bt-search-clear{display:grid;place-items:center;width:22px;height:22px;border:0;border-radius:4px;background:transparent;color:var(--dsw-alias-text-3,rgba(255,255,255,.62));font:inherit;font-size:14px;line-height:1;cursor:pointer;flex:0 0 auto}
.bt-search-clear:hover{background:var(--dsw-alias-bg-3,rgba(127,127,127,.16));color:var(--dsw-alias-text-1,inherit)}
.bt-picker-list{flex:1 1 auto;min-height:0;max-height:280px;overflow:auto;display:flex;flex-direction:column;gap:1px}
.bt-pick-row{display:flex;flex-wrap:wrap;align-items:center;gap:2px;padding:0 4px;border-radius:5px}
.bt-pick-row:hover,.bt-pick-row.is-on{background:var(--dsw-alias-bg-3,rgba(127,127,127,.13))}
.bt-pick-main{display:flex;align-items:center;gap:8px;flex:1;min-width:0;border:0;background:transparent;color:var(--dsw-alias-text-1,inherit);font:inherit;font-size:12px;text-align:left;padding:6px 2px;cursor:pointer}
.bt-pick-name{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-pick-check{color:#4fbf82;display:flex}
.bt-picker-empty{font-size:11.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.58));padding:6px}
.bt-picker-create-query{display:flex;align-items:center;gap:6px;border:0;background:transparent;color:var(--dsw-alias-text-1,inherit);font:inherit;font-size:12px;text-align:left;padding:6px;border-radius:5px;cursor:pointer}
.bt-picker-create-query:hover{background:var(--dsw-alias-bg-3,rgba(127,127,127,.13))}
.bt-color-wrap{display:contents}
.bt-color-dot{width:14px;height:14px;border-radius:50%;border:1px solid rgba(255,255,255,.35);padding:0;cursor:pointer;flex:0 0 auto;box-shadow:0 0 0 1px rgba(0,0,0,.18)}
.bt-color-dot:hover{transform:scale(1.15)}
.bt-color-dot.is-open{box-shadow:0 0 0 2px var(--dsw-alias-text-3,rgba(255,255,255,.58))}
.bt-color-pop{flex-basis:100%;display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:5px 4px 5px 10px;margin:0 0 3px;border-top:1px dashed var(--dsw-alias-border-1,rgba(127,127,127,.22))}
.bt-color-swatch{width:16px;height:16px;border-radius:4px;border:1px solid transparent;padding:0;cursor:pointer}
.bt-color-swatch.is-on{outline:2px solid var(--dsw-alias-text-1,#fff);outline-offset:1px}
.bt-color-random{height:16px;border-radius:4px;border:1px solid var(--dsw-alias-border-2,rgba(127,127,127,.4));background:transparent;color:var(--dsw-alias-text-3,rgba(255,255,255,.62));font:inherit;font-size:10px;line-height:1;padding:0 6px;cursor:pointer}
.bt-color-random:hover{background:var(--dsw-alias-bg-3,rgba(127,127,127,.16));color:var(--dsw-alias-text-1,inherit)}
.bt-picker-new{display:flex;gap:5px;border-top:1px solid var(--dsw-alias-border-1,rgba(127,127,127,.22));padding-top:7px}
.bt-input{flex:1;min-width:0;height:26px;border-radius:5px;border:1px solid var(--dsw-alias-border-2,rgba(127,127,127,.4));background:var(--dsw-alias-bg-2,rgba(127,127,127,.08));color:var(--dsw-alias-text-1,inherit);font:inherit;font-size:12px;padding:0 8px}
.bt-btn{height:26px;border-radius:5px;border:1px solid var(--dsw-alias-border-2,rgba(127,127,127,.4));background:var(--dsw-alias-bg-2,rgba(127,127,127,.08));color:var(--dsw-alias-text-1,inherit);font:inherit;font-size:12px;padding:0 10px;cursor:pointer}
.bt-btn:hover{background:var(--dsw-alias-bg-3,rgba(127,127,127,.16))}
.bt-btn.is-primary{background:#3b5bd6;border-color:#3b5bd6;color:#fff}
.bt-btn.bt-danger{color:#f07a7a;border-color:rgba(240,122,122,.4)}
.bt-link{border:0;background:transparent;color:var(--dsw-alias-text-3,rgba(255,255,255,.62));font:inherit;font-size:12px;text-align:left;padding:4px;cursor:pointer;text-decoration:underline}
.bt-swatch{width:8px;height:8px;border-radius:2px;flex:0 0 auto}
.bt-per{display:none}
.bt-panel :where(button,input,[tabindex]):focus-visible,
.bt-overlay :where(button,input):focus-visible,
.bt-modal :where(button,input,textarea):focus-visible,
.bt-action:focus-visible,
.bt-add-tag:focus-visible,
.bt-chip-button:focus-visible,
.bt-menuitem:focus-visible{outline:2px solid var(--dsw-alias-focus,#8ab4ff);outline-offset:2px}
.bt-row:focus-visible,.bt-group-head:focus-visible{outline-offset:-2px}
.bt-panel :where(button,[tabindex],input),
.bt-action,.bt-add-tag,.bt-chip-button,.bt-menuitem{transition:background-color 160ms ease,border-color 160ms ease,color 160ms ease,box-shadow 160ms ease}
@media (prefers-reduced-motion: reduce){
  .bt-panel *,.bt-overlay *,.bt-modal *,.bt-action,.bt-add-tag,.bt-chip-button,.bt-menuitem{transition:none!important}
}
.bt-panel{padding:0 24px 40px;height:100%;overflow:auto;color:var(--dsw-alias-text-1,inherit)}
.bt-panel-head{display:flex;align-items:flex-start;gap:12px;margin-bottom:10px;padding-top:20px;flex-wrap:wrap}
.bt-panel-title{margin:0;font-size:16px;font-weight:600}
.bt-panel-sub{font-size:11.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.58));margin-top:2px}
.bt-toolbar{display:flex;gap:6px;margin-left:auto;flex-wrap:wrap}
.bt-counts{display:flex;gap:16px;flex-wrap:wrap;font-size:11.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.62));margin:8px 0 12px}
.bt-count b{color:var(--dsw-alias-text-1,inherit);font-weight:600;margin-left:2px}
.bt-count.is-zero{opacity:.45}
.bt-count.is-pending b{color:#f0a35e}
.bt-count.is-unread b{color:#4fbf82}
.bt-count.is-running b{color:#5b8cff}
.bt-filters{display:flex;flex-direction:column;gap:8px;margin-bottom:12px;padding:8px 10px;border:1px solid var(--dsw-alias-border-1,rgba(127,127,127,.22));border-radius:8px;background:var(--dsw-alias-bg-2,rgba(127,127,127,.05))}
.bt-filter-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.bt-filter-row.is-second{justify-content:space-between}
.bt-tagsearch{position:relative;display:flex;align-items:center;gap:6px;flex:0 1 260px;min-width:180px;height:30px;padding:0 8px;border:1px solid var(--dsw-alias-border-2,rgba(127,127,127,.35));border-radius:6px;background:var(--dsw-alias-bg-2,rgba(127,127,127,.05))}
.bt-panel .bt-tagsearch .bt-taginput:focus-visible{outline:none}
.bt-tagsearch:focus-within{border-color:#6b7fc4;box-shadow:0 0 0 2px rgba(124,156,255,.45)}
.bt-tagsearch-icon{display:grid;place-items:center;flex:0 0 auto;color:var(--dsw-alias-text-3,rgba(255,255,255,.62))}
.bt-taginput{flex:1;min-width:0;height:100%;padding:0;border:0;background:transparent;color:inherit;font:inherit;font-size:12px;outline:none}
.bt-taginput::placeholder{color:var(--dsw-alias-text-3,rgba(255,255,255,.58))}
.bt-tagpop{position:absolute;top:calc(100% + 6px);left:0;width:340px;max-height:272px;overflow:auto;z-index:40;padding:8px;border:1px solid var(--dsw-alias-border-2,rgba(127,127,127,.42));border-radius:10px;background:var(--dsw-alias-bg-1,#1b1e26);box-shadow:0 16px 40px rgba(0,0,0,.45)}
.bt-tagpop::-webkit-scrollbar{width:10px}
.bt-tagpop::-webkit-scrollbar-thumb{background:rgba(127,127,127,.35);border-radius:6px;border:3px solid transparent;background-clip:content-box}
.bt-tagwall{display:flex;flex-wrap:wrap;gap:6px}
.bt-tagbubble{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 9px;border-radius:999px;cursor:pointer;font:inherit;font-size:11.5px;border:1px solid color-mix(in srgb, var(--bt-bubble) 42%, transparent);background:color-mix(in srgb, var(--bt-bubble) 13%, transparent);color:var(--bt-bubble)}
.bt-tagbubble:hover{background:color-mix(in srgb, var(--bt-bubble) 24%, transparent)}
.bt-tagbubble.is-selected{background:color-mix(in srgb, var(--bt-bubble) 26%, transparent);border-color:color-mix(in srgb, var(--bt-bubble) 72%, transparent);color:#fff}
.bt-tagbubble.is-active{outline:2px solid rgba(138,180,255,.95);outline-offset:-1px}
.bt-tagbubble-count{font-size:10px;opacity:.72;font-variant-numeric:tabular-nums}
.bt-tagpop-empty{padding:8px 6px;font-size:11.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.62))}
.bt-tagpop-hint{margin-top:8px;padding-top:6px;border-top:1px solid var(--dsw-alias-border-1,rgba(127,127,127,.18));font-size:10px;color:var(--dsw-alias-text-3,rgba(255,255,255,.58))}
.bt-selchips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;flex:1 1 auto;min-width:0}
.bt-selchip{display:inline-flex;align-items:center;gap:2px;height:24px;max-width:200px;padding:0 3px 0 8px;border-radius:999px;font-size:11px;font-variant-numeric:tabular-nums;background:color-mix(in srgb, var(--bt-chip) 18%, transparent);border:1px solid color-mix(in srgb, var(--bt-chip) 40%, transparent);color:var(--bt-chip)}
.bt-selchip-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-selchip-x{position:relative;display:grid;place-items:center;width:18px;height:18px;border:0;border-radius:50%;background:transparent;color:inherit;cursor:pointer;flex:0 0 auto}
.bt-selchip-x::after{content:'';position:absolute;inset:-3px;border-radius:50%}
.bt-selchip-x:hover{background:color-mix(in srgb, var(--bt-chip) 32%, transparent)}
.bt-filter-meta{font-size:10.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.58))}
.bt-filter-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.bt-mode{display:inline-flex;border:1px solid var(--dsw-alias-border-2,rgba(127,127,127,.35));border-radius:999px;overflow:hidden}
.bt-mode-btn{height:24px;padding:0 9px;border:0;background:transparent;color:var(--dsw-alias-text-3,rgba(255,255,255,.62));font:inherit;font-size:11px;cursor:pointer}
.bt-mode-btn.is-on{background:rgba(74,90,138,.26);color:var(--dsw-alias-text-1,inherit)}
.bt-mode-btn:hover{color:var(--dsw-alias-text-1,inherit)}
.bt-clear{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:0;border-radius:5px;background:transparent;color:var(--dsw-alias-text-3,rgba(255,255,255,.62));font:inherit;font-size:11px;cursor:pointer}
.bt-clear:hover{background:var(--dsw-alias-bg-3,rgba(127,127,127,.14));color:var(--dsw-alias-text-1,inherit)}
.bt-archived{display:inline-flex;align-items:center;gap:5px;font-size:11px;color:var(--dsw-alias-text-3,rgba(255,255,255,.58))}
.bt-list{display:flex;flex-direction:column;gap:1px}
.bt-row{scroll-margin-top:38px;display:flex;align-items:center;gap:10px;padding:7px 9px;border-radius:7px;cursor:pointer;min-width:0}
.bt-row:hover{background:var(--dsw-alias-bg-3,rgba(127,127,127,.12))}
.bt-row-title{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12.5px;color:var(--dsw-alias-text-1,inherit)}
.bt-group-rows .bt-row-title{color:var(--dsw-alias-text-2,rgba(255,255,255,.84))}
.bt-row-proj{display:inline-flex;align-items:center;gap:5px;flex:0 0 132px;min-width:0;font-size:11px;color:var(--dsw-alias-text-3,rgba(255,255,255,.62))}
.bt-row-proj-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bt-proj-dot{width:6px;height:6px;border-radius:50%;flex:0 0 auto;box-shadow:0 0 0 1px rgba(127,127,127,.2)}
.bt-viewtoggle{display:inline-flex;border:1px solid var(--dsw-alias-border-2,rgba(127,127,127,.35));border-radius:999px;overflow:hidden}
.bt-seg{height:24px;border:0;background:transparent;color:var(--dsw-alias-text-3,rgba(255,255,255,.62));font:inherit;font-size:11px;padding:0 10px;cursor:pointer}
.bt-seg.is-on{background:rgba(74,90,138,.22);color:var(--dsw-alias-text-1,inherit)}
.bt-seg:hover{color:var(--dsw-alias-text-1,inherit)}

/* ---- overview tabs and the activity panel ---- */
.bt-tabs{display:flex;gap:2px;margin-top:12px;border-bottom:1px solid var(--dsw-alias-border-1,rgba(127,127,127,.18))}
.bt-tab{height:30px;padding:0 14px;border:0;background:transparent;color:var(--dsw-alias-text-3,rgba(255,255,255,.62));font:inherit;font-size:12.5px;cursor:pointer;border-bottom:2px solid transparent;border-radius:6px 6px 0 0}
.bt-tab:hover{color:var(--dsw-alias-text-2,rgba(255,255,255,.78))}
.bt-tab.is-on{color:var(--dsw-alias-text-1,inherit);border-bottom-color:#7c9cff;font-weight:600}
.bt-act{display:flex;flex-direction:column;gap:14px;padding-top:12px;max-width:1400px;margin:0 auto}
.bt-act-bar{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.bt-act-windows{display:inline-flex;border:1px solid var(--dsw-alias-border-2,rgba(127,127,127,.35));border-radius:999px;overflow:hidden}
.bt-act-window{height:26px;padding:0 12px;border:0;background:transparent;color:var(--dsw-alias-text-3,rgba(255,255,255,.62));font:inherit;font-size:11.5px;cursor:pointer}
.bt-act-window:hover{color:var(--dsw-alias-text-2,rgba(255,255,255,.78))}
.bt-act-window.is-on{background:rgba(74,90,138,.30);color:var(--dsw-alias-text-1,inherit)}
.bt-act-status{margin-left:auto;display:flex;align-items:center;gap:10px;font-size:10.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.62))}
.bt-act-scan.is-busy{color:#f0a35e}
.bt-act-refresh{height:24px;font-size:11px}
.bt-act-progress{display:flex;flex-direction:column;gap:5px}
.bt-act-progress-bar{height:6px;border-radius:3px;background:var(--dsw-alias-bg-3,rgba(127,127,127,.16));overflow:hidden}
.bt-act-progress-bar i{display:block;height:100%;background:#f0a35e;transition:width .4s linear}
.bt-act-progress-text{font-size:10.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.62))}
.bt-act-section{display:flex;flex-direction:column;gap:8px}
.bt-act-section-head{display:flex;align-items:baseline;gap:8px}
.bt-act-section-head h3{margin:0;font-size:11.5px;font-weight:650;letter-spacing:.5px;color:var(--dsw-alias-text-2,rgba(255,255,255,.78));text-transform:uppercase}
.bt-act-section-head span{font-size:10.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.62))}
.bt-act-section-head i{flex:1;height:1px;background:var(--dsw-alias-border-1,rgba(127,127,127,.18))}
.bt-act-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.bt-act-kpi{border:1px solid var(--dsw-alias-border-1,rgba(127,127,127,.2));border-radius:8px;background:var(--dsw-alias-bg-2,rgba(127,127,127,.06));padding:8px 10px;min-width:0}
.bt-act-kpi-k{font-size:10.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.62));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bt-act-kpi-v{display:flex;align-items:baseline;gap:4px;margin-top:2px}
.bt-act-kpi-v b{font-size:18px;font-weight:650;line-height:1.1;font-variant-numeric:tabular-nums}
.bt-act-kpi-v i{font-style:normal;font-size:10.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.62))}
.bt-act-kpi-h{font-size:10px;color:var(--dsw-alias-text-3,rgba(255,255,255,.62));margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bt-act-card{border:1px solid var(--dsw-alias-border-1,rgba(127,127,127,.2));border-radius:10px;background:var(--dsw-alias-bg-2,rgba(127,127,127,.05));padding:10px 12px;min-width:0}
.bt-act-card h4{margin:0 0 2px;font-size:11.5px;font-weight:600;color:var(--dsw-alias-text-2,rgba(255,255,255,.78))}
.bt-act-hint{margin:0 0 8px;font-size:10px;color:var(--dsw-alias-text-3,rgba(255,255,255,.6));line-height:1.5}
.bt-act-duo{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.bt-act-panel{min-width:0}
.bt-act-panel-head{display:flex;align-items:baseline;gap:6px;font-size:10.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.62));margin-bottom:3px;min-width:0}
/* numbers carry the meaning; words around them stay quiet */
.bt-act-panel-meta{display:inline-flex;gap:6px;align-items:baseline;color:var(--dsw-alias-text-3,rgba(255,255,255,.55))}
.bt-act-panel-meta b{font-weight:650;color:var(--dsw-alias-text-2,rgba(255,255,255,.82));font-variant-numeric:tabular-nums}
.bt-act-sep{opacity:.45}
.bt-act-callout b,.bt-act-hit b{font-variant-numeric:tabular-nums}
.bt-act-panel-name{font-weight:600;white-space:nowrap}
.bt-act-panel-meta{font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bt-act-axis{font-size:8.5px;fill:var(--dsw-alias-text-3,rgba(255,255,255,.55))}
.bt-act-axis-line{stroke:var(--dsw-alias-border-1,rgba(127,127,127,.25));stroke-width:1}
.bt-act-axis-row{display:flex;justify-content:space-between;font-size:8.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.55));padding:0 22px;margin-top:-2px}
/* heatmap card: two view modes, and a layout that uses the whole card */
.bt-act-modes{display:inline-flex;gap:2px;margin-bottom:8px;padding:2px;border-radius:999px;background:rgba(127,127,127,.10)}
.bt-act-mode-btn{height:22px;padding:0 10px;border:0;border-radius:999px;background:transparent;color:var(--dsw-alias-text-3,rgba(255,255,255,.6));font:inherit;font-size:10.5px;cursor:pointer;transition:background-color .15s ease,color .15s ease}
.bt-act-mode-btn:hover{color:var(--dsw-alias-text-2,rgba(255,255,255,.8))}
.bt-act-mode-btn.is-on{background:rgba(94,114,170,.34);color:var(--dsw-alias-text-1,inherit)}
.bt-act-heat-body{display:grid;grid-template-columns:minmax(0,1fr) 176px;gap:18px;align-items:start}
.bt-act-weekdays{display:flex;flex-direction:column;gap:3px;font-size:10px;color:var(--dsw-alias-text-3,rgba(255,255,255,.6))}
.bt-act-weekdays-head{font-size:9.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.45));margin-bottom:2px}
.bt-act-weekday{display:flex;align-items:center;gap:6px;height:18px;border-radius:3px;padding:0 2px}
.bt-act-weekday.is-live{background:rgba(124,156,255,.14)}
.bt-act-weekday span{width:12px;flex:0 0 12px}
.bt-act-weekday i{display:block;height:6px;border-radius:3px;background:#7c9cff;opacity:.8;min-width:2px}
.bt-act-weekday b{margin-left:auto;font-weight:600;font-variant-numeric:tabular-nums;color:var(--dsw-alias-text-2,rgba(255,255,255,.8))}
.bt-act-cal{position:relative}
.bt-act-cal-months{position:relative;height:12px;font-size:9px;color:var(--dsw-alias-text-3,rgba(255,255,255,.5))}
.bt-act-cal-months span{position:absolute;top:0;white-space:nowrap}
.bt-act-cal-body{display:grid;grid-template-columns:22px minmax(0,1fr);gap:6px;align-items:start}
.bt-act-cal-days{display:grid;font-size:9px;line-height:1;color:var(--dsw-alias-text-3,rgba(255,255,255,.5))}
.bt-act-cal-days span{display:flex;align-items:center;height:100%}
.bt-act-cal-grid{display:grid;grid-auto-flow:column;justify-content:start}
.bt-act-cal-cell{border-radius:2px;background:rgba(127,127,127,.14);display:block}
.bt-act-cal-cell:focus-visible{outline:2px solid #8ab4ff;outline-offset:1px}
.bt-act-cal-cell:hover{outline:1px solid rgba(255,255,255,.5);outline-offset:1px}
.bt-act-cal-cell.is-blank{background:transparent}
@media (max-width:820px){
  .bt-act-heat-body{grid-template-columns:minmax(0,1fr)}
}
.bt-act-heat{display:grid;grid-template-columns:26px repeat(24,minmax(0,1fr));gap:2px;align-items:center}
.bt-act-hm-day{font-size:9px;color:var(--dsw-alias-text-3,rgba(255,255,255,.6));text-align:right;padding-right:4px}
.bt-act-hm-hour{font-size:8.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.5));text-align:center}
.bt-act-hm-cell{height:18px;border-radius:2px;background:rgba(127,127,127,.14)}
.bt-act-hm-cell.is-on{cursor:default}
.bt-act-hm-cell:focus-visible{outline:2px solid #8ab4ff;outline-offset:1px}
.bt-act-heat-foot{display:flex;align-items:center;gap:10px;margin-top:10px;font-size:10px;color:var(--dsw-alias-text-3,rgba(255,255,255,.62));flex-wrap:wrap}
.bt-act-scale{margin-left:auto;display:inline-flex;align-items:center;gap:4px;font-variant-numeric:tabular-nums}
.bt-act-scale i{display:inline-block;width:11px;height:9px;border-radius:2px}
.bt-act-split{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:10px;align-items:start}
.bt-act-col{display:flex;flex-direction:column;gap:10px;min-width:0}
.bt-act-table{width:100%;border-collapse:collapse}
.bt-act-table th{font-size:10px;font-weight:600;color:var(--dsw-alias-text-3,rgba(255,255,255,.6));text-align:right;padding:0 8px 6px;border-bottom:1px solid var(--dsw-alias-border-1,rgba(127,127,127,.18));white-space:nowrap}
.bt-act-table th:first-child{text-align:left}
.bt-act-table th.is-sortable{cursor:pointer;user-select:none}
.bt-act-table th.is-sortable:hover{color:var(--dsw-alias-text-2,rgba(255,255,255,.78))}
.bt-act-table th.is-on{color:#7c9cff}
.bt-help{position:relative;display:inline-flex;align-items:center;margin-left:5px;vertical-align:middle}
.bt-help-btn{width:14px;height:14px;padding:0;border-radius:50%;border:1px solid var(--dsw-alias-border-2,rgba(127,127,127,.45));background:transparent;color:var(--dsw-alias-text-3,rgba(255,255,255,.55));font-size:9px;line-height:1;display:inline-grid;place-items:center;cursor:help;transition:color 150ms ease,border-color 150ms ease}
.bt-help-btn:hover,.bt-help-btn:focus-visible{color:var(--dsw-alias-text-1,inherit);border-color:var(--dsw-alias-text-3,rgba(255,255,255,.55))}
.bt-help-pop{position:absolute;top:calc(100% + 6px);left:-6px;z-index:40;width:max-content;max-width:250px;min-width:110px;padding:8px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-2,rgba(127,127,127,.4));background:#222734;color:var(--dsw-alias-text-2,rgba(255,255,255,.8));font-size:11px;line-height:1.55;box-shadow:0 10px 28px rgba(0,0,0,.45);pointer-events:none}
.bt-act-card-head{display:flex;align-items:center;gap:2px;margin-bottom:2px}
.bt-act-col .bt-help-pop{left:auto;right:-6px}
.bt-act-card-head h4{margin:0}
.bt-act-kpi-k{display:flex;align-items:center;gap:1px}
.bt-act-spark{display:block}
.bt-act-pill rect{fill:#232936;stroke-opacity:.65;stroke-width:1;filter:drop-shadow(0 4px 10px rgba(0,0,0,.45))}
.bt-act-pill text{fill:#eceef3;font-size:10px;font-weight:600;font-variant-numeric:tabular-nums}
.bt-act-plot{outline:none;padding:2px 0 5px;touch-action:none}
.bt-act-plot:focus-visible{outline:2px solid #8ab4ff;outline-offset:1px;border-radius:5px}
.bt-act-callout.is-live{color:var(--dsw-alias-text-1,inherit);font-weight:600}
.bt-act-hm-cell{transition:outline-color 120ms ease}
.bt-act-hm-cell:hover{outline:1px solid rgba(255,255,255,.55);outline-offset:1px}
.bt-act-hist-col{border:0;background:none;padding:0;font:inherit;cursor:default;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;min-width:0;color:inherit}
.bt-act-hist-col:hover i,.bt-act-hist-col:focus-visible i,.bt-act-hist-col.is-live i{opacity:1;filter:brightness(1.2)}
.bt-act-hist-col:hover .bt-act-hist-num,.bt-act-hist-col.is-live .bt-act-hist-num,
.bt-act-hist-col:hover .bt-act-hist-label,.bt-act-hist-col.is-live .bt-act-hist-label{color:var(--dsw-alias-text-1,inherit)}
.bt-act-hist-col:focus-visible{outline:2px solid #8ab4ff;outline-offset:2px;border-radius:4px}
.bt-act-hist-num.is-live,.bt-act-hist-label.is-live{color:var(--dsw-alias-text-1,inherit)}
.bt-act-donut circle{transition:stroke-width 140ms ease,opacity 140ms ease;cursor:default}
.bt-act-details{margin-top:8px}
.bt-act-details summary{cursor:pointer;font-size:10px;color:var(--dsw-alias-text-3,rgba(255,255,255,.6))}
.bt-act-details summary:hover{color:var(--dsw-alias-text-2,rgba(255,255,255,.78))}
.bt-act-fallback{max-height:180px;overflow:auto;margin-top:6px;border:1px solid var(--dsw-alias-border-1,rgba(127,127,127,.18));border-radius:6px}
.bt-act-fallback table{width:100%;border-collapse:collapse;font-size:10px}
.bt-act-fallback td{padding:3px 6px;border-bottom:1px solid var(--dsw-alias-border-1,rgba(127,127,127,.12));color:var(--dsw-alias-text-3,rgba(255,255,255,.62));text-align:right;font-variant-numeric:tabular-nums}
.bt-act-fallback td:first-child{text-align:left}
.bt-act-table td{padding:5px 8px;border-bottom:1px solid var(--dsw-alias-border-1,rgba(127,127,127,.12));font-size:11.5px;text-align:right;font-variant-numeric:tabular-nums;color:var(--dsw-alias-text-2,rgba(255,255,255,.82));white-space:nowrap}
.bt-act-table td:first-child{text-align:left}
.bt-act-table tbody tr:hover{background:var(--dsw-alias-bg-3,rgba(127,127,127,.12))}
.bt-act-table tfoot td{padding-top:7px;font-size:10px;color:var(--dsw-alias-text-3,rgba(255,255,255,.6));border-bottom:0;border-top:1px solid var(--dsw-alias-border-1,rgba(127,127,127,.18))}
.bt-act-table td.is-warn{color:#f0a35e}
.bt-act-proj{display:inline-flex;align-items:center;gap:6px;min-width:0}
.bt-act-proj i{width:7px;height:7px;border-radius:50%;flex:0 0 auto}
.bt-act-proj b{font-weight:600;color:var(--dsw-alias-text-1,inherit);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:170px}
.bt-act-share{display:inline-block;vertical-align:middle;width:64px;height:7px;border-radius:4px;background:rgba(127,127,127,.18);overflow:hidden;margin-right:6px}
.bt-act-share i{display:block;height:100%}
.bt-act-share-num{font-size:10px;color:var(--dsw-alias-text-3,rgba(255,255,255,.6))}
.bt-act-hit{display:flex;align-items:baseline;gap:6px;margin:4px 0 10px}
.bt-act-hit b{font-size:22px;font-weight:650;color:#f0a35e;line-height:1}
.bt-act-hit span{font-size:10.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.62))}
.bt-act-costrow{display:flex;align-items:center;gap:8px;margin-bottom:6px;font-size:10.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.62))}
.bt-act-costrow > span:first-child{flex:0 0 56px}
.bt-act-track{flex:1;height:8px;border-radius:4px;background:rgba(127,127,127,.18);overflow:hidden}
.bt-act-track i{display:block;height:100%}
.bt-act-costrow b{flex:0 0 54px;text-align:right;font-weight:600;color:var(--dsw-alias-text-2,rgba(255,255,255,.8));font-variant-numeric:tabular-nums}
.bt-act-hist{display:flex;align-items:flex-end;gap:6px;height:96px}
.bt-act-hist-col{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;min-width:0}
.bt-act-hist-num{font-size:9.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.6));font-variant-numeric:tabular-nums}
.bt-act-hist-col i{width:100%;max-width:34px;border-radius:3px;background:#7c9cff;opacity:.75}
.bt-act-hist-label{font-size:9px;color:var(--dsw-alias-text-3,rgba(255,255,255,.55));white-space:nowrap}
.bt-act-zombies{display:flex;flex-direction:column}
.bt-act-zrow{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--dsw-alias-border-1,rgba(127,127,127,.12));font-size:11px}
.bt-act-zrow-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-text-2,rgba(255,255,255,.82))}
.bt-act-zrow-v{color:#f0a35e;font-variant-numeric:tabular-nums}
.bt-act-zrow-d{width:44px;text-align:right;color:var(--dsw-alias-text-3,rgba(255,255,255,.6));font-variant-numeric:tabular-nums}
.bt-act-donut{display:flex;align-items:center;gap:14px}
.bt-act-donut-legend{display:flex;flex-direction:column;gap:4px;font-size:10.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.62))}
.bt-act-donut-legend i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:6px}
.bt-act-donut-legend b{color:var(--dsw-alias-text-2,rgba(255,255,255,.8));font-weight:600;margin-left:4px;font-variant-numeric:tabular-nums}
.bt-act-donut-num{fill:var(--dsw-alias-text-1,#e9eaee);font-size:17px;font-weight:650}
.bt-act-donut-cap{fill:var(--dsw-alias-text-3,rgba(255,255,255,.6));font-size:9.5px}
.bt-act-problem{font-size:10.5px;color:#f0a35e;background:rgba(240,163,94,.08);border:1px solid rgba(240,163,94,.28);border-radius:6px;padding:6px 9px}
.bt-act-loading{padding:28px 4px;font-size:12px;color:var(--dsw-alias-text-3,rgba(255,255,255,.62))}
@media (max-width:980px){
  .bt-act-split{grid-template-columns:1fr}
}
@media (max-width:900px){
  .bt-act-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
  .bt-act-duo{grid-template-columns:1fr}
}

.bt-group{display:flex;flex-direction:column;gap:1px;padding-bottom:2px}
.bt-group + .bt-group{margin-top:12px}
.bt-group-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;width:100%;padding:8px 10px 8px 9px;border:0;border-radius:6px;background:color-mix(in srgb, var(--dsw-alias-bg-1,#171920) 93%, var(--dsw-alias-text-1,#e7e8ec) 7%);box-shadow:inset 3px 0 0 var(--bt-proj,#7c9cff),0 1px 0 var(--dsw-alias-border-1,rgba(127,127,127,.16));color:inherit;font:inherit;cursor:pointer;text-align:left}
.bt-group-head:hover{background:color-mix(in srgb, var(--dsw-alias-bg-1,#171920) 88%, var(--dsw-alias-text-1,#e7e8ec) 12%)}
.bt-group-caret{display:grid;place-items:center;width:12px;height:12px;color:var(--dsw-alias-text-2,rgba(255,255,255,.78));flex:0 0 auto;transition:transform 160ms ease}
.bt-group-caret.is-open{transform:rotate(90deg)}
.bt-group-name{font-size:12.5px;font-weight:650;color:var(--dsw-alias-text-1,inherit);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bt-group-count{font-size:10.5px;color:var(--dsw-alias-text-3,rgba(255,255,255,.62));font-variant-numeric:tabular-nums;padding:0 2px}
.bt-group-head .bt-count{font-size:10.5px;margin:0}
.bt-group-rows{display:flex;flex-direction:column;gap:1px;padding-left:8px}
.bt-group-rows .bt-row{padding-left:20px}
.bt-row-tags{display:flex;gap:3px;flex:0 1 auto;overflow:hidden;max-width:240px}
.bt-row-status{flex:0 0 62px;text-align:right;font-size:11px;color:var(--dsw-alias-text-3,rgba(255,255,255,.62));white-space:nowrap}
.bt-dot{width:7px;height:7px;border-radius:50%;flex:0 0 auto;background:#454a55}
.bt-dot.is-pending{background:#f0a35e}
.bt-dot.is-unread{background:#4fbf82}
.bt-dot.is-running{background:#5b8cff;box-shadow:0 0 0 3px rgba(91,140,255,.12)}
.bt-dot.is-done{background:transparent;border:1px solid #4fbf82}
.bt-empty-title{font-size:12.5px;font-weight:600;color:var(--dsw-alias-text-2,rgba(210,214,222,.95))}
.bt-empty-hint{font-size:11.5px;margin-top:2px}
.bt-empty.is-stacked{flex-direction:column;align-items:flex-start;gap:6px;text-align:left}
.bt-empty{padding:22px 4px;color:var(--dsw-alias-text-3,rgba(255,255,255,.58));font-size:12px;display:flex;gap:8px;align-items:center}
.bt-toast{pointer-events:none;position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--dsw-alias-bg-1,#1e2129);border:1px solid var(--dsw-alias-border-1,rgba(127,127,127,.3));border-radius:8px;padding:8px 12px;font-size:12px;display:flex;gap:10px;align-items:center;box-shadow:0 10px 30px rgba(0,0,0,.4);z-index:2147483001}
.bt-modal-back{position:fixed;inset:0;background:rgba(0,0,0,.45);display:grid;place-items:center;z-index:2147483002}
.bt-modal{width:min(560px,90vw);max-height:80vh;overflow:auto;background:var(--dsw-alias-bg-1,#1e2129);border:1px solid var(--dsw-alias-border-1,rgba(127,127,127,.3));border-radius:12px;padding:16px;box-shadow:0 24px 60px rgba(0,0,0,.5)}
.bt-modal-head{font-size:14px;font-weight:600;margin-bottom:8px}
.bt-modal-hint{font-size:12px;color:var(--dsw-alias-text-3,rgba(255,255,255,.58));margin-bottom:8px}
.bt-manager{display:flex;flex-direction:column;gap:8px;max-height:52vh;overflow:auto}
.bt-manager-head{display:flex;align-items:center;gap:8px}
.bt-manager-count{margin-left:auto;font-size:11px;font-weight:400;color:var(--dsw-alias-text-3,rgba(255,255,255,.58))}
.bt-manager-search{margin-bottom:8px}
.bt-manager-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:2px 0}
.bt-manager-name{flex:0 0 150px}
.bt-manager-delete{order:1;margin-left:auto}
.bt-manager-row .bt-color-pop{order:2}
.bt-textarea{width:100%;min-height:140px;border-radius:8px;border:1px solid var(--dsw-alias-border-2,rgba(127,127,127,.4));background:var(--dsw-alias-bg-2,rgba(127,127,127,.08));color:var(--dsw-alias-text-1,inherit);font:12px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;padding:8px;resize:vertical}
.bt-modal-foot{display:flex;gap:8px;justify-content:flex-end;margin-top:12px;flex-wrap:wrap}
`

    function installStyles () {
      try {
        if (typeof styles !== 'undefined' && styles !== null && typeof styles.insert === 'function') return styles.insert(CSS)
      } catch { /* fall through */ }
      const element = document.createElement('style')
      element.setAttribute('data-dsh-better-tag', '')
      element.textContent = CSS
      document.head.appendChild(element)
      return () => { element.remove() }
    }

    /* ------------------------------------------------------------------ */
    /* apply                                                               */
    /* ------------------------------------------------------------------ */

    let ctxRef = {}

    function service (name) {
      try { return ctxRef.get?.(name) } catch { return undefined }
    }

    function selectPanel (key) {
      try { service('layout')?.selectPanel?.(key) } catch { /* ignore */ }
    }

    function openSessionById (sessionId) {
      try { service('uiWorkspace')?.openSession?.(sessionId) } catch { /* ignore */ }
    }

    function installLocale (ctx) {
      try {
        if (ctx?.locale === undefined) return
        ctx.locale.register(NS, DICTS)
        translate = ctx.locale.bind(NS)
      } catch (error) {
        console.warn('[dsh-better-tag] locale registration failed; keeping Chinese copy', error)
      }
    }

    function MenuClearTempItem ({ sessionId, useMenuOpenState }) {
      const [, setMenuOpen] = useMenuOpenState()
      const { meta } = useSessionMeta(sessionId)
      if ((meta?.inlineTags?.length ?? 0) === 0) return null
      return h('button', {
        type: 'button', role: 'menuitem', className: 'bt-menuitem',
        onClick: () => { setMenuOpen(false); void saveSession(sessionId, { inlineTags: [] }) },
      }, t('menuClearTemp'))
    }

    function apply (ctx) {
      ctxRef = ctx
      installLocale(ctx)
      const disposers = []
      try {
        const disposeStyles = installStyles()
        if (typeof disposeStyles === 'function') disposers.push(disposeStyles)
      } catch (error) {
        console.warn('[dsh-better-tag] styles failed', error)
      }

      const contribute = (ownerKey, options, Component) => {
        try {
          disposers.push(ctx.slots.inject(ownerKey, () => ctx.slots.register(options, Component)))
        } catch (error) {
          console.warn('[dsh-better-tag] slot registration failed', ownerKey, error)
        }
      }

      contribute('sidebar.session.row.trailing', {
        name: 'sidebar.session.row.trailing', id: 'better-tag-chips', order: 100, locale: NS,
      }, RowTags)
      contribute('sidebar.session.row.hover', {
        name: 'sidebar.session.row.hover', id: 'better-tag-hover', order: 10, locale: NS,
      }, HoverTags)
      contribute('sidebar.workspaces.session.row.action', {
        name: 'sidebar.workspaces.session.row.action', id: 'better-tag-done', order: 150, locale: NS,
      }, DoneAction)
      contribute('sidebar.workspaces.session.menu.item', {
        name: 'sidebar.workspaces.session.menu.item', id: 'better-tag-menu-clear-temp', order: 390, locale: NS,
      }, MenuClearTempItem)
      contribute('sidebar.workspaces.session.menu.item', {
        name: 'sidebar.workspaces.session.menu.item', id: 'better-tag-menu-done', order: 400, locale: NS,
      }, MenuDoneItem)
      contribute('sidebar.workspaces.session.menu.item', {
        name: 'sidebar.workspaces.session.menu.item', id: 'better-tag-menu-tags', order: 410, locale: NS,
      }, MenuTagsItem)
      contribute('conversation.session.header.actions', {
        name: 'conversation.session.header.actions', id: 'better-tag-header', order: 60, locale: NS,
      }, HeaderTags)
      contribute('shell.overlay', {
        name: 'shell.overlay', id: 'better-tag-picker', order: 60, locale: NS,
      }, PickerOverlay)
      contribute('main', { name: 'main', key: PANEL_ID, locale: NS }, OverviewPanel)
      contribute('sidebar.panellist', {
        name: 'sidebar.panellist', id: PANEL_ID, order: 55, locale: NS,
        label: () => t('nav'),
      }, PanelIcon)

      void refresh()

      try {
        const onVisible = () => { if (document.visibilityState === 'visible') void refresh() }
        document.addEventListener('visibilitychange', onVisible)
        disposers.push(() => document.removeEventListener('visibilitychange', onVisible))
      } catch { /* ignore */ }

      return () => {
        for (const dispose of disposers.reverse()) {
          try { dispose() } catch { /* ignore */ }
        }
      }
    }

    // Pure helpers, exported for test/client-projects.test.js; the loader only
    // reads `inject` and `apply`.
    const __test = { ancestorWorkspace, baseName, cleanPath, projectColors, seedHash, tagFilterMatches, STATUS, COUNTED }

    return { inject: ['slots', 'locale'], apply, __test }
  },
})
