import { create } from 'zustand';
import * as SQLite from 'expo-sqlite';

export type TabItem = {
  id: string;
  title: string;
  url: string;
  incognito?: boolean;
  canGoBack?: boolean;
  canGoForward?: boolean;
};

export type NoteItem = { id: string; text: string; sourceUrl: string; createdAt: number };
export type BookmarkItem = { id: string; title: string; url: string; createdAt: number };
export type PasswordItem = { id: string; site: string; login: string; pass: string };
export type ShortcutItem = { id: string; name: string; url: string; icon: string; color: string };
export type HistoryItem = { id: string; title: string; url: string; visitedAt: number };
export type DownloadItem = { id: string; name: string; url: string; localUri: string; sizeText: string; createdAt: number };
export type ExtensionItem = { id: string; name: string; desc: string; enabled: boolean; code: string; builtin?: boolean };

export const ICON_CHOICES = [
  { id: 'globe', label: 'Сайт' },
  { id: 'play', label: 'Видео' },
  { id: 'music', label: 'Музыка' },
  { id: 'chat', label: 'Чат' },
  { id: 'game', label: 'Игры' },
  { id: 'spark', label: 'ИИ' },
  { id: 'shop', label: 'Маркет' },
  { id: 'code', label: 'Код' },
  { id: 'book', label: 'Статьи' },
] as const;

export const COLOR_CHOICES = [
  '#0B57D0', '#FF0033', '#F59E0B', '#10B981', '#8B5CF6', '#EC4899', '#FF5500', '#64748B'
];

export const SEARCH_ENGINES = [
  { id: 'yandex', name: 'Яндекс', base: 'https://ya.ru' + '/search/?text=' },
  { id: 'google', name: 'Google', base: 'https://google.com' + '/search?q=' },
  { id: 'ddg', name: 'DuckDuckGo', base: 'https://duckduckgo.com' + '/?q=' },
] as const;

export const WALLPAPERS = [
  { id: 'graphite', name: 'Графит', dark: ['#16181F', '#0F1115'] as const, light: ['#ECEFF4', '#F8F9FA'] as const },
  { id: 'sapphire', name: 'Сапфир', dark: ['#131C2E', '#0D111A'] as const, light: ['#E3ECFA', '#F7F9FC'] as const },
  { id: 'sage', name: 'Шалфей', dark: ['#13211D', '#0D1412'] as const, light: ['#E2F0EC', '#F6FAF9'] as const },
  { id: 'sand', name: 'Песок', dark: ['#211B16', '#13100E'] as const, light: ['#F4EDE6', '#FAF8F6'] as const },
  { id: 'oled', name: 'OLED', dark: ['#000000', '#000000'] as const, light: ['#FFFFFF', '#F4F5F7'] as const },
];

const BUILTIN_EXTENSIONS: ExtensionItem[] = [
  {
    id: 'ext_ublock',
    name: 'uBlock Origin Lite',
    desc: 'Блокировка баннеров, AdFox, RTB и рекламных трекеров',
    enabled: true,
    builtin: true,
    code: `
      const sel = '[id*="yandex_rtb"],[id*="adfox"],[class*="adfox"],[class*="ad-banner"],[class*="adsbox"],[class*="b-banner"],[id^="div-gpt-ad"],ins.adsbygoogle,.ytp-ad-module,ytd-ad-slot-renderer,[id*="mgid"],[class*="mgid"],[id*="smi2"],[class*="smi2"],iframe[src*="doubleclick"],iframe[src*="yandex"],iframe[src*="adfox"],iframe[src*="begun"],iframe[src*="adriver"],iframe[src*="googleads"],[data-ad],[data-banner]';
      const clean = () => { document.querySelectorAll(sel).forEach(e => e.remove()); };
      clean(); setInterval(clean, 800);
    `,
  },
  {
    id: 'ext_copy',
    name: 'Unlock Copy & Select',
    desc: 'Разрешает копирование и выделение текста на любых сайтах',
    enabled: true,
    builtin: true,
    code: `
      const st = document.createElement('style');
      st.innerHTML = '* { -webkit-user-select: text !important; user-select: text !important; }';
      (document.head || document.documentElement).appendChild(st);
      ['copy','cut','paste','selectstart','contextmenu'].forEach(ev => {
        window.addEventListener(ev, e => e.stopPropagation(), true);
      });
    `,
  },
  {
    id: 'ext_yt_clean',
    name: 'YouTube Enhancer',
    desc: 'Скрывает Shorts и рекламные оверлеи в веб-версии YouTube',
    enabled: false,
    builtin: true,
    code: `
      const st = document.createElement('style');
      st.innerHTML = 'ytm-reel-shelf-renderer, ytd-reel-shelf-renderer, [is-shorts], ytm-promoted-sparkles-web-renderer { display: none !important; }';
      (document.head || document.documentElement).appendChild(st);
    `,
  },
];

const YM_DIRECT = 'https://yandex.ru' + 'home';

const DEFAULT_SHORTCUTS: ShortcutItem[] = [
  { id: 's_1', name: 'YouTube', url: 'https://youtube.com', icon: 'play', color: '#FF0033' },
  { id: 's_2', name: 'Яндекс Музыка', url: YM_DIRECT, icon: 'music', color: '#F59E0B' },
  { id: 's_3', name: 'SoundCloud', url: 'https://soundcloud.com', icon: 'music', color: '#FF5500' },
  { id: 's_4', name: 'GitHub', url: 'https://github.com', icon: 'code', color: '#8B949E' },
  { id: 's_5', name: '4PDA', url: 'https://4pda.to', icon: 'game', color: '#007AFF' },
  { id: 's_6', name: 'Reddit', url: 'https://reddit.com', icon: 'chat', color: '#FF4500' },
  { id: 's_7', name: 'Wikipedia', url: 'https://wikipedia.org', icon: 'book', color: '#64748B' },
];

const db = SQLite.openDatabaseSync('glassflow_pixel_v9.db');
db.execSync(`
  CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY, text TEXT, sourceUrl TEXT, createdAt INTEGER);
  CREATE TABLE IF NOT EXISTS bookmarks (id TEXT PRIMARY KEY, title TEXT, url TEXT, createdAt INTEGER);
  CREATE TABLE IF NOT EXISTS passwords (id TEXT PRIMARY KEY, site TEXT, login TEXT, pass TEXT);
  CREATE TABLE IF NOT EXISTS downloads (id TEXT PRIMARY KEY, name TEXT, url TEXT, localUri TEXT, sizeText TEXT, createdAt INTEGER);
  CREATE TABLE IF NOT EXISTS shortcuts (id TEXT PRIMARY KEY, name TEXT, url TEXT, icon TEXT, color TEXT);
  CREATE TABLE IF NOT EXISTS history (id TEXT PRIMARY KEY, title TEXT, url TEXT, visitedAt INTEGER);
  CREATE TABLE IF NOT EXISTS extensions (id TEXT PRIMARY KEY, name TEXT, desc TEXT, enabled INTEGER, code TEXT, builtin INTEGER);
  CREATE TABLE IF NOT EXISTS prefs (k TEXT PRIMARY KEY, v TEXT);
`);

const getPref = (k: string, def: string) =>
  db.getFirstSync<{ v: string }>('SELECT v FROM prefs WHERE k = ?', k)?.v ?? def;

const setPref = (k: string, v: string) =>
  db.runSync('INSERT OR REPLACE INTO prefs VALUES (?, ?)', k, v);

const loadNotes = (): NoteItem[] => db.getAllSync<NoteItem>('SELECT * FROM notes ORDER BY createdAt DESC LIMIT 100');
const loadBookmarks = (): BookmarkItem[] => db.getAllSync<BookmarkItem>('SELECT * FROM bookmarks ORDER BY createdAt DESC LIMIT 200');
const loadPasswords = (): PasswordItem[] => db.getAllSync<PasswordItem>('SELECT * FROM passwords ORDER BY rowid DESC LIMIT 200');
const loadDownloads = (): DownloadItem[] => db.getAllSync<DownloadItem>('SELECT * FROM downloads ORDER BY createdAt DESC LIMIT 100');
const loadHistory = (): HistoryItem[] => db.getAllSync<HistoryItem>('SELECT * FROM history ORDER BY visitedAt DESC LIMIT 60');

const loadShortcuts = (): ShortcutItem[] => {
  const rows = db.getAllSync<ShortcutItem>('SELECT * FROM shortcuts');
  if (rows.length > 0) return rows;
  if (getPref('seeded_px_v9', '0') === '0') {
    for (const s of DEFAULT_SHORTCUTS) {
      db.runSync('INSERT OR REPLACE INTO shortcuts VALUES (?, ?, ?, ?, ?)', s.id, s.name, s.url, s.icon, s.color);
    }
    setPref('seeded_px_v9', '1');
    return DEFAULT_SHORTCUTS;
  }
  return [];
};

const loadExtensions = (): ExtensionItem[] => {
  const rows = db.getAllSync<any>('SELECT * FROM extensions');
  if (rows.length > 0) return rows.map((r) => ({ ...r, enabled: !!r.enabled, builtin: !!r.builtin }));
  for (const e of BUILTIN_EXTENSIONS) {
    db.runSync('INSERT OR REPLACE INTO extensions VALUES (?, ?, ?, ?, ?, ?)', e.id, e.name, e.desc, e.enabled ? 1 : 0, e.code, 1);
  }
  return BUILTIN_EXTENSIONS;
};

export const HOME_URI = 'glassflow://home';

const DEFAULT_TAB: TabItem = { id: 'tab_1', title: 'Новая вкладка', url: HOME_URI, incognito: false };

type BrowserState = {
  tabs: TabItem[];
  activeId: string;
  splitUrl: string | null;
  darkMode: boolean;
  bottomBar: boolean;
  desktopMode: boolean;
  searchEngine: string;
  wallpaper: string;
  forceDark: boolean;
  bgAudio: boolean;
  notes: NoteItem[];
  bookmarks: BookmarkItem[];
  passwords: PasswordItem[];
  downloads: DownloadItem[];
  shortcuts: ShortcutItem[];
  history: HistoryItem[];
  extensions: ExtensionItem[];
  cacheKey: number;
  setDarkMode: (v: boolean) => void;
  setBottomBar: (v: boolean) => void;
  setDesktopMode: (v: boolean) => void;
  setSearchEngine: (id: string) => void;
  setWallpaper: (id: string) => void;
  toggleFlag: (key: 'forceDark' | 'bgAudio') => void;
  openUrl: (raw: string) => void;
  goHome: () => void;
  addTab: (url?: string, incognito?: boolean) => void;
  closeTab: (id: string) => void;
  switchTab: (id: string) => void;
  updateTab: (id: string, patch: Partial<TabItem>) => void;
  setSplitUrl: (url: string | null) => void;
  addNote: (text: string, sourceUrl: string) => void;
  deleteNote: (id: string) => void;
  toggleBookmark: (title: string, url: string) => void;
  removeBookmark: (id: string) => void;
  addPassword: (site: string, login: string, pass: string) => void;
  deletePassword: (id: string) => void;
  addDownload: (item: DownloadItem) => void;
  removeDownload: (id: string) => void;
  addShortcut: (name: string, rawUrl: string, icon: string, color: string) => void;
  removeShortcut: (id: string) => void;
  pushHistory: (title: string, url: string) => void;
  clearBrowserData: () => void;
  toggleExtension: (id: string) => void;
  addCustomExtension: (name: string, desc: string, code: string) => void;
  removeExtension: (id: string) => void;
};

export const normalizeUrl = (raw: string, engineId = 'yandex'): string => {
  const s = raw.trim();
  if (!s || s === HOME_URI) return HOME_URI;
  if (/^https?:\/\//i.test(s)) return s;
  if (s.includes('.') && !s.includes(' ')) return 'https://' + s;
  const eng = SEARCH_ENGINES.find((e) => e.id === engineId) || SEARCH_ENGINES[0];
  return eng.base + encodeURIComponent(s);
};

export const useBrowser = create<BrowserState>((set, get) => ({
  tabs: [DEFAULT_TAB],
  activeId: DEFAULT_TAB.id,
  splitUrl: null,
  darkMode: getPref('darkMode', '1') === '1',
  bottomBar: getPref('bottomBar', '1') === '1',
  desktopMode: getPref('desktopMode', '0') === '1',
  searchEngine: getPref('searchEngine', 'yandex'),
  wallpaper: getPref('wallpaper', 'graphite'),
  forceDark: getPref('forceDark', '0') === '1',
  bgAudio: getPref('bgAudio', '1') === '1',
  notes: loadNotes(),
  bookmarks: loadBookmarks(),
  passwords: loadPasswords(),
  downloads: loadDownloads(),
  shortcuts: loadShortcuts(),
  history: loadHistory(),
  extensions: loadExtensions(),
  cacheKey: 1,

  setDarkMode: (darkMode) => { setPref('darkMode', darkMode ? '1' : '0'); set({ darkMode }); },
  setBottomBar: (bottomBar) => { setPref('bottomBar', bottomBar ? '1' : '0'); set({ bottomBar }); },
  setDesktopMode: (desktopMode) => { setPref('desktopMode', desktopMode ? '1' : '0'); set({ desktopMode }); },
  setSearchEngine: (searchEngine) => { setPref('searchEngine', searchEngine); set({ searchEngine }); },
  setWallpaper: (wallpaper) => { setPref('wallpaper', wallpaper); set({ wallpaper }); },

  toggleFlag: (key) => {
    const next = !get()[key];
    setPref(key, next ? '1' : '0');
    set({ [key]: next } as any);
  },

  openUrl: (raw) => {
    const url = normalizeUrl(raw, get().searchEngine);
    const { tabs, activeId } = get();
    set({
      tabs: tabs.map((t) =>
        t.id === activeId ? { ...t, url, title: url === HOME_URI ? (t.incognito ? 'Инкогнито' : 'Новая вкладка') : url } : t
      ),
    });
  },

  goHome: () => {
    const { tabs, activeId } = get();
    set({
      tabs: tabs.map((t) =>
        t.id === activeId ? { ...t, url: HOME_URI, title: t.incognito ? 'Инкогнито' : 'Новая вкладка', canGoBack: true } : t
      ),
    });
  },

  addTab: (raw = HOME_URI, incognito = false) => {
    const id = `tab_${Date.now()}`;
    const url = normalizeUrl(raw, get().searchEngine);
    const title = url === HOME_URI ? (incognito ? 'Инкогнито' : 'Новая вкладка') : url;
    set((s) => ({
      tabs: [...s.tabs, { id, title, url, incognito }],
      activeId: id,
    }));
  },

  closeTab: (id) => {
    const { tabs, activeId } = get();
    if (tabs.length === 1) {
      const freshId = `tab_${Date.now()}`;
      set({ tabs: [{ ...DEFAULT_TAB, id: freshId }], activeId: freshId });
      return;
    }
    const filtered = tabs.filter((t) => t.id !== id);
    const nextActive = activeId === id ? filtered[filtered.length - 1].id : activeId;
    set({ tabs: filtered, activeId: nextActive });
  },

  switchTab: (activeId) => set({ activeId }),

  updateTab: (id, patch) =>
    set((s) => ({
      tabs: s.tabs.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    })),

  setSplitUrl: (splitUrl) => set({ splitUrl }),

  addNote: (text, sourceUrl) => {
    const clean = text.trim();
    if (!clean) return;
    const item: NoteItem = { id: `n_${Date.now()}`, text: clean, sourceUrl, createdAt: Date.now() };
    db.runSync('INSERT OR REPLACE INTO notes VALUES (?, ?, ?, ?)', item.id, item.text, item.sourceUrl, item.createdAt);
    set({ notes: loadNotes() });
  },

  deleteNote: (id) => {
    db.runSync('DELETE FROM notes WHERE id = ?', id);
    set({ notes: loadNotes() });
  },

  toggleBookmark: (title, url) => {
    if (!url || url === HOME_URI) return;
    const exists = get().bookmarks.find((b) => b.url === url);
    if (exists) {
      db.runSync('DELETE FROM bookmarks WHERE id = ?', exists.id);
    } else {
      db.runSync('INSERT OR REPLACE INTO bookmarks VALUES (?, ?, ?, ?)', `bm_${Date.now()}`, title || url, url, Date.now());
    }
    set({ bookmarks: loadBookmarks() });
  },

  removeBookmark: (id) => {
    db.runSync('DELETE FROM bookmarks WHERE id = ?', id);
    set({ bookmarks: loadBookmarks() });
  },

  addPassword: (site, login, pass) => {
    if (!site.trim() || !login.trim() || !pass.trim()) return;
    db.runSync('INSERT OR REPLACE INTO passwords VALUES (?, ?, ?, ?)', `pw_${Date.now()}`, site.trim(), login.trim(), pass.trim());
    set({ passwords: loadPasswords() });
  },

  deletePassword: (id) => {
    db.runSync('DELETE FROM passwords WHERE id = ?', id);
    set({ passwords: loadPasswords() });
  },

  addDownload: (item) => {
    db.runSync('INSERT OR REPLACE INTO downloads VALUES (?, ?, ?, ?, ?, ?)', item.id, item.name, item.url, item.localUri, item.sizeText, item.createdAt);
    set({ downloads: loadDownloads() });
  },

  removeDownload: (id) => {
    db.runSync('DELETE FROM downloads WHERE id = ?', id);
    set({ downloads: loadDownloads() });
  },

  addShortcut: (name, rawUrl, icon, color) => {
    const cleanName = name.trim();
    const cleanUrl = normalizeUrl(rawUrl, get().searchEngine);
    if (!cleanName || cleanUrl === HOME_URI) return;
    const item: ShortcutItem = { id: `sc_${Date.now()}`, name: cleanName, url: cleanUrl, icon, color };
    db.runSync('INSERT OR REPLACE INTO shortcuts VALUES (?, ?, ?, ?, ?)', item.id, item.name, item.url, item.icon, item.color);
    set({ shortcuts: loadShortcuts() });
  },

  removeShortcut: (id) => {
    db.runSync('DELETE FROM shortcuts WHERE id = ?', id);
    set({ shortcuts: loadShortcuts() });
  },

  pushHistory: (title, url) => {
    if (!url || url === HOME_URI || url === 'about:blank') return;
    const id = `h_${Date.now()}`;
    db.runSync('INSERT OR REPLACE INTO history VALUES (?, ?, ?, ?)', id, title || url, url, Date.now());
    set({ history: loadHistory() });
  },

  clearBrowserData: () => {
    db.runSync('DELETE FROM history');
    set((s) => ({ history: [], cacheKey: s.cacheKey + 1 }));
  },

  toggleExtension: (id) => {
    const target = get().extensions.find((e) => e.id === id);
    if (!target) return;
    const next = target.enabled ? 0 : 1;
    db.runSync('UPDATE extensions SET enabled = ? WHERE id = ?', next, id);
    set({ extensions: loadExtensions() });
  },

  addCustomExtension: (name, desc, code) => {
    if (!name.trim() || !code.trim()) return;
    const id = `ext_custom_${Date.now()}`;
    db.runSync('INSERT OR REPLACE INTO extensions VALUES (?, ?, ?, ?, ?, ?)', id, name.trim(), desc.trim() || 'Пользовательский скрипт', 1, code, 0);
    set({ extensions: loadExtensions() });
  },

  removeExtension: (id) => {
    db.runSync('DELETE FROM extensions WHERE id = ? AND builtin = 0', id);
    set({ extensions: loadExtensions() });
  },
}));
