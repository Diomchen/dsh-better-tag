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
    const { useSyncExternalStore, useEffect, useRef, useState } = React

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

    function OverviewPanel (props) {
      const ids = props.useSessions(state => state.ids)
      const byId = props.useSessions(state => state.byId)
      const workspaceItems = props.useWorkspaces(state => state.items)
      const archivedIds = props.useWorkspaces(state => state.archivedSessionIds)
      const statuses = props.useSessionStatus(map => map)
      const snap = useStore()
      const currentUi = useUi()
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
      const counts = Object.fromEntries(COUNTED.map(status => [status, 0]))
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
            h('span', { className: 'bt-filter-meta' },
              selectedTags.length === 0
                ? t('filterHint')
                : `${t('selectedTags', { n: selectedTags.length })} · ${t('filteredOf', { n: rows.length, total: all.length })}`),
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
          viewPrefs.flat ? rows.map(row => rowNode(row, true)) : groups.map(groupNode)),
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
