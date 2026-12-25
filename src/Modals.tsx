import React, { useState } from 'react';
import {
  Alert, Modal, Pressable, ScrollView, Share, StyleSheet, Switch,
  Text, TextInput, View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowDownToLine, ArrowRight, Bookmark, Dices, Download, Eraser, Eye, EyeOff,
  FileDown, History, Info, KeyRound, Layers, Monitor, Moon, Plus, Puzzle, Star,
  StickyNote, Sun, Trash2, Upload, VenetianMask, Volume2, X
} from 'lucide-react-native';
import { HOME_URI, SEARCH_ENGINES, useBrowser, WALLPAPERS } from './store';
import { TabGridModal } from './TabGridModal';

function generateStrongPassword(len = 16) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*_-';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

export function BrowserModals({
  pal,
  activeTab,
  isHome,
  settingsOpen,
  setSettingsOpen,
  tabsModal,
  setTabsModal,
  onClearCache,
  onAutofill,
}: {
  pal: any;
  activeTab: any;
  isHome: boolean;
  settingsOpen: boolean;
  setSettingsOpen: (v: boolean) => void;
  tabsModal: boolean;
  setTabsModal: (v: boolean) => void;
  onClearCache: () => void;
  onAutofill: (login: string, pass: string) => void;
}) {
  const inset = useSafeAreaInsets();
  const {
    tabs, darkMode, bottomBar, desktopMode, searchEngine,
    wallpaper, forceDark, bgAudio, notes, bookmarks, passwords, downloads, history, extensions,
    setDarkMode, setBottomBar, setDesktopMode, setSearchEngine, setWallpaper,
    toggleFlag, openUrl, addTab, closeTab, switchTab,
    addNote, deleteNote, removeBookmark,
    addPassword, deletePassword, removeDownload, clearBrowserData,
    toggleExtension, addCustomExtension, removeExtension
  } = useBrowser();

  const [extOpen, setExtOpen] = useState(false);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [passwordsOpen, setPasswordsOpen] = useState(false);
  const [downloadsOpen, setDownloadsOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [noteDraft, setNoteDraft] = useState('');
  const [extName, setExtName] = useState('');
  const [extCode, setExtCode] = useState('');
  const [pwSite, setPwSite] = useState('');
  const [pwLogin, setPwLogin] = useState('');
  const [pwPass, setPwPass] = useState('');
  const [importText, setImportText] = useState('');
  const [revealedPwId, setRevealedPwId] = useState<string | null>(null);

  const confirmClearData = () => {
    Alert.alert(
      'Удалить историю и cookie?',
      'Будут удалены история посещений, файлы cookie и кэш всех сайтов.',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Удалить всё',
          style: 'destructive',
          onPress: () => {
            onClearCache();
            clearBrowserData();
          },
        },
      ]
    );
  };

  const handleExportPasswords = async () => {
    if (passwords.length === 0) {
      Alert.alert('Сейф пуст', 'Нет сохранённых паролей для экспорта.');
      return;
    }
    const payload = JSON.stringify(
      passwords.map(({ site, login, pass }) => ({ site, login, pass })),
      null,
      2
    );
    await Share.share({ message: payload, title: 'GlassFlow Passwords' });
  };

  const handleImportPasswords = () => {
    const raw = importText.trim();
    if (!raw) return;
    let count = 0;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          const site = item.site || item.url || item.name;
          const login = item.login || item.username || item.user;
          const pass = item.pass || item.password;
          if (site && login && pass) {
            addPassword(String(site), String(login), String(pass));
            count++;
          }
        }
      }
    } catch {
      const lines = raw.split(/\r?\n/);
      for (const line of lines) {
        const parts = line.split(',').map((x) => x.trim().replace(/^"|"$/g, ''));
        if (parts.length >= 4 && parts[0].toLowerCase() !== 'name') {
          addPassword(parts[1] || parts[0], parts[2], parts[3]);
          count++;
        } else if (parts.length === 3 && parts[0].toLowerCase() !== 'site') {
          addPassword(parts[0], parts[1], parts[2]);
          count++;
        }
      }
    }
    setImportText('');
    setImportOpen(false);
    Alert.alert('Импорт завершён', `Добавлено паролей: ${count}`);
  };

  return (
    <>
      <Modal visible={settingsOpen} transparent animationType="slide" onRequestClose={() => setSettingsOpen(false)}>
        <View style={s.sheetBackdrop}>
          <View style={[s.settingsSheet, { paddingBottom: Math.max(inset.bottom, 20), backgroundColor: pal.bar, borderTopColor: pal.border }]}>
            <View style={s.grabHandle} />
            <View style={s.drawerHeader}>
              <Text style={[s.drawerTitle, { color: pal.text }]}>Настройки</Text>
              <Pressable hitSlop={10} onPress={() => setSettingsOpen(false)}><X size={22} color={pal.text} /></Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 20, paddingBottom: 24 }}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable onPress={() => { addTab(HOME_URI, false); setSettingsOpen(false); }} style={[s.quickBoxBtn, { backgroundColor: pal.card, borderColor: pal.border }]}>
                  <Plus size={18} color={pal.accent} />
                  <Text style={{ color: pal.text, fontSize: 13, fontWeight: '700' }}>Новая вкладка</Text>
                </Pressable>
                <Pressable onPress={() => { addTab(HOME_URI, true); setSettingsOpen(false); }} style={[s.quickBoxBtn, { backgroundColor: '#231736', borderColor: '#7E22CE' }]}>
                  <VenetianMask size={18} color="#C084FC" />
                  <Text style={{ color: '#F3E8FF', fontSize: 13, fontWeight: '700' }}>Инкогнито</Text>
                </Pressable>
              </View>

              <View>
                <Text style={[s.secCaption, { color: pal.dim }]}>ДАННЫЕ И ПРИВАТНОСТЬ</Text>
                <View style={[s.groupCard, { backgroundColor: pal.card, borderColor: pal.border }]}>
                  <Pressable onPress={() => { setSettingsOpen(false); setDownloadsOpen(true); }} style={s.prefRow}>
                    <FileDown size={18} color="#38BDF8" />
                    <Text style={[s.prefLabel, { color: pal.text }]}>Загрузки ({downloads.length})</Text>
                    <ArrowRight size={17} color={pal.dim} />
                  </Pressable>
                  <Pressable onPress={() => { setSettingsOpen(false); setBookmarksOpen(true); }} style={s.prefRow}>
                    <Bookmark size={18} color="#F59E0B" />
                    <Text style={[s.prefLabel, { color: pal.text }]}>Закладки ({bookmarks.length})</Text>
                    <ArrowRight size={17} color={pal.dim} />
                  </Pressable>
                  <Pressable onPress={() => { setSettingsOpen(false); setPwSite(isHome ? '' : activeTab.url.replace(/^https?:\/\//, '').split('/')[0]); setPasswordsOpen(true); }} style={s.prefRow}>
                    <KeyRound size={18} color="#10B981" />
                    <Text style={[s.prefLabel, { color: pal.text }]}>Менеджер паролей ({passwords.length})</Text>
                    <ArrowRight size={17} color={pal.dim} />
                  </Pressable>
                  <Pressable onPress={() => { setSettingsOpen(false); setHistoryOpen(true); }} style={s.prefRow}>
                    <History size={18} color={pal.accent} />
                    <Text style={[s.prefLabel, { color: pal.text }]}>История посещений ({history.length})</Text>
                    <ArrowRight size={17} color={pal.dim} />
                  </Pressable>
                  <Pressable onPress={confirmClearData} style={s.prefRow}>
                    <Eraser size={18} color="#EA4335" />
                    <Text style={[s.prefLabel, { color: '#EA4335' }]}>Удалить историю, cookie и кэш</Text>
                  </Pressable>
                </View>
              </View>

              <View>
                <Text style={[s.secCaption, { color: pal.dim }]}>ПОИСКОВАЯ СИСТЕМА</Text>
                <View style={[s.groupCard, { backgroundColor: pal.card, borderColor: pal.border }]}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {SEARCH_ENGINES.map((eng) => {
                      const active = searchEngine === eng.id;
                      return (
                        <Pressable key={eng.id} onPress={() => setSearchEngine(eng.id)} style={[s.engineChip, { backgroundColor: active ? pal.accent : pal.pill }]}>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: active ? pal.accentText : pal.text }}>{eng.name}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </View>

              <View>
                <Text style={[s.secCaption, { color: pal.dim }]}>РАСШИРЕНИЯ И РЕЖИМЫ</Text>
                <View style={[s.groupCard, { backgroundColor: pal.card, borderColor: pal.border }]}>
                  <Pressable onPress={() => { setSettingsOpen(false); setExtOpen(true); }} style={s.prefRow}>
                    <Puzzle size={18} color="#34A853" />
                    <Text style={[s.prefLabel, { color: pal.text }]}>Расширения и uBlock ({extensions.filter((e) => e.enabled).length} активных)</Text>
                    <ArrowRight size={17} color={pal.dim} />
                  </Pressable>
                  <View style={s.prefRow}>
                    <Monitor size={18} color={pal.accent} />
                    <Text style={[s.prefLabel, { color: pal.text }]}>Версия для ПК (Desktop Mode)</Text>
                    <Switch value={desktopMode} onValueChange={setDesktopMode} trackColor={{ true: pal.accent }} />
                  </View>
                  <View style={s.prefRow}>
                    <Volume2 size={18} color="#FBBC04" />
                    <Text style={[s.prefLabel, { color: pal.text }]}>Фоновое воспроизведение звука</Text>
                    <Switch value={bgAudio} onValueChange={() => toggleFlag('bgAudio')} trackColor={{ true: pal.accent }} />
                  </View>
                  <View style={s.prefRow}>
                    <Moon size={18} color="#4285F4" />
                    <Text style={[s.prefLabel, { color: pal.text }]}>Тёмный режим для сайтов</Text>
                    <Switch value={forceDark} onValueChange={() => toggleFlag('forceDark')} trackColor={{ true: pal.accent }} />
                  </View>
                </View>
              </View>

              <View>
                <Text style={[s.secCaption, { color: pal.dim }]}>ВНЕШНИЙ ВИД И РАБОЧИЙ СТОЛ</Text>
                <View style={[s.groupCard, { backgroundColor: pal.card, borderColor: pal.border }]}>
                  <View style={s.prefRow}>
                    {darkMode ? <Moon size={18} color={pal.accent} /> : <Sun size={18} color={pal.accent} />}
                    <Text style={[s.prefLabel, { color: pal.text }]}>{darkMode ? 'Тёмная тема' : 'Светлая тема'}</Text>
                    <Switch value={darkMode} onValueChange={setDarkMode} trackColor={{ true: pal.accent }} />
                  </View>
                  <View style={s.prefRow}>
                    <ArrowDownToLine size={18} color={pal.accent} />
                    <Text style={[s.prefLabel, { color: pal.text }]}>{bottomBar ? 'Адресная строка снизу' : 'Адресная строка сверху'}</Text>
                    <Switch value={bottomBar} onValueChange={setBottomBar} trackColor={{ true: pal.accent }} />
                  </View>
                  <Text style={[s.secCaption, { color: pal.dim, marginTop: 4 }]}>ОБОИ</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                    {WALLPAPERS.map((wp) => {
                      const active = wallpaper === wp.id;
                      return (
                        <Pressable key={wp.id} onPress={() => setWallpaper(wp.id)} style={{ alignItems: 'center', gap: 5 }}>
                          <LinearGradient colors={darkMode ? wp.dark : wp.light} style={[s.wpSwatch, { borderColor: active ? pal.accent : pal.border, borderWidth: active ? 2.5 : 1 }]} />
                          <Text style={{ fontSize: 11, fontWeight: active ? '700' : '500', color: active ? pal.accent : pal.dim }}>{wp.name}</Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              </View>

              <View>
                <Text style={[s.secCaption, { color: pal.dim }]}>ЗАМЕТКИ</Text>
                <View style={s.noteForm}>
                  <TextInput value={noteDraft} onChangeText={setNoteDraft} placeholder="Быстрая заметка..." placeholderTextColor={pal.dim} style={[s.noteField, { backgroundColor: pal.card, color: pal.text, borderColor: pal.border }]} />
                  <Pressable onPress={() => { addNote(noteDraft, activeTab.url); setNoteDraft(''); }} style={[s.noteSubmit, { backgroundColor: pal.accent }]}>
                    <StickyNote size={16} color={pal.accentText} />
                  </Pressable>
                </View>
                {notes.map((n) => (
                  <View key={n.id} style={[s.noteListCard, { backgroundColor: pal.card, borderColor: pal.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: pal.text, fontSize: 13, fontWeight: '600' }}>{n.text}</Text>
                      <Text numberOfLines={1} style={{ color: pal.dim, fontSize: 11, marginTop: 2 }}>{n.sourceUrl}</Text>
                    </View>
                    <Pressable hitSlop={8} onPress={() => deleteNote(n.id)}><Trash2 size={15} color="#EA4335" /></Pressable>
                  </View>
                ))}
              </View>

              <View>
                <Text style={[s.secCaption, { color: pal.dim }]}>О БРАУЗЕРЕ</Text>
                <View style={[s.groupCard, { backgroundColor: pal.card, borderColor: pal.border }]}>
                  <View style={s.prefRow}>
                    <Info size={18} color={pal.accent} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: pal.text, fontSize: 14, fontWeight: '700' }}>GlassFlow Browser v1.0.0</Text>
                      <Text style={{ color: pal.dim, fontSize: 12, marginTop: 2 }}>4PDA: Ba Labol · GitHub: MrTelevizr227Dev (Mr_Telek227)</Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 2 }}>
                    <Pressable onPress={() => { setSettingsOpen(false); openUrl('https://github.com' + '/MrTelevizr227Dev'); }} style={[s.engineChip, { backgroundColor: pal.pill }]}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: pal.accent }}>GitHub: MrTelevizr227Dev</Text>
                    </Pressable>
                    <Pressable onPress={() => { setSettingsOpen(false); openUrl('https://4pda.to' + '/forum/index.php?act=search&source=pst&query=Ba+Labol'); }} style={[s.engineChip, { backgroundColor: pal.pill }]}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: pal.accent }}>4PDA: Ba Labol</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={downloadsOpen} transparent animationType="slide" onRequestClose={() => setDownloadsOpen(false)}>
        <View style={s.sheetBackdrop}>
          <View style={[s.tabsSheet, { paddingBottom: Math.max(inset.bottom, 16), backgroundColor: pal.bar, borderTopColor: pal.border }]}>
            <View style={s.grabHandle} />
            <View style={s.drawerHeader}>
              <Text style={[s.drawerTitle, { color: pal.text }]}>Загрузки ({downloads.length})</Text>
              <Pressable onPress={() => setDownloadsOpen(false)}><X size={21} color={pal.text} /></Pressable>
            </View>
            <ScrollView contentContainerStyle={{ gap: 8 }}>
              {downloads.length === 0 ? (
                <Text style={{ color: pal.dim, fontSize: 14 }}>Загрузок пока нет. Зажмите картинку или нажмите на файл на сайте, чтобы скачать.</Text>
              ) : (
                downloads.map((dl) => (
                  <Pressable key={dl.id} onPress={() => Share.share({ url: dl.localUri, message: dl.localUri, title: dl.name })} style={[s.tabRowCard, { backgroundColor: pal.card, borderColor: pal.border }]}>
                    <FileDown size={18} color="#38BDF8" />
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ color: pal.text, fontSize: 13, fontWeight: '700' }}>{dl.name}</Text>
                      <Text numberOfLines={1} style={{ color: pal.dim, fontSize: 11 }}>{dl.sizeText} · Нажмите, чтобы открыть/сохранить</Text>
                    </View>
                    <Pressable hitSlop={8} onPress={() => removeDownload(dl.id)}><Trash2 size={15} color="#EA4335" /></Pressable>
                  </Pressable>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={bookmarksOpen} transparent animationType="slide" onRequestClose={() => setBookmarksOpen(false)}>
        <View style={s.sheetBackdrop}>
          <View style={[s.tabsSheet, { paddingBottom: Math.max(inset.bottom, 16), backgroundColor: pal.bar, borderTopColor: pal.border }]}>
            <View style={s.grabHandle} />
            <View style={s.drawerHeader}>
              <Text style={[s.drawerTitle, { color: pal.text }]}>Закладки ({bookmarks.length})</Text>
              <Pressable onPress={() => setBookmarksOpen(false)}><X size={21} color={pal.text} /></Pressable>
            </View>
            <ScrollView contentContainerStyle={{ gap: 8 }}>
              {bookmarks.length === 0 ? (
                <Text style={{ color: pal.dim, fontSize: 14 }}>Нажмите ★ в адресной строке, чтобы сохранить сайт.</Text>
              ) : (
                bookmarks.map((bm) => (
                  <Pressable key={bm.id} onPress={() => { openUrl(bm.url); setBookmarksOpen(false); }} style={[s.tabRowCard, { backgroundColor: pal.card, borderColor: pal.border }]}>
                    <Star size={16} color="#F59E0B" fill="#F59E0B" />
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ color: pal.text, fontSize: 13, fontWeight: '600' }}>{bm.title}</Text>
                      <Text numberOfLines={1} style={{ color: pal.dim, fontSize: 11 }}>{bm.url}</Text>
                    </View>
                    <Pressable hitSlop={8} onPress={() => removeBookmark(bm.id)}><Trash2 size={15} color="#EA4335" /></Pressable>
                  </Pressable>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={passwordsOpen} transparent animationType="slide" onRequestClose={() => setPasswordsOpen(false)}>
        <View style={s.sheetBackdrop}>
          <View style={[s.settingsSheet, { paddingBottom: Math.max(inset.bottom, 20), backgroundColor: pal.bar, borderTopColor: pal.border }]}>
            <View style={s.grabHandle} />
            <View style={s.drawerHeader}>
              <Text style={[s.drawerTitle, { color: pal.text }]}>Пароли</Text>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <Pressable onPress={() => { setPasswordsOpen(false); setImportOpen(true); }} style={[s.miniPill, { backgroundColor: pal.pill }]}>
                  <Upload size={14} color={pal.accent} />
                  <Text style={{ color: pal.accent, fontSize: 12, fontWeight: '700' }}>Импорт</Text>
                </Pressable>
                <Pressable onPress={handleExportPasswords} style={[s.miniPill, { backgroundColor: pal.pill }]}>
                  <Download size={14} color={pal.accent} />
                  <Text style={{ color: pal.accent, fontSize: 12, fontWeight: '700' }}>Экспорт</Text>
                </Pressable>
                <Pressable onPress={() => setPasswordsOpen(false)}><X size={21} color={pal.text} /></Pressable>
              </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 20 }}>
              <View style={[s.groupCard, { backgroundColor: pal.card, borderColor: pal.border }]}>
                <TextInput value={pwSite} onChangeText={setPwSite} placeholder="Сайт (например, github.com)" placeholderTextColor={pal.dim} autoCapitalize="none" style={[s.dialogField, { backgroundColor: pal.bar, color: pal.text }]} />
                <TextInput value={pwLogin} onChangeText={setPwLogin} placeholder="Логин или почта" placeholderTextColor={pal.dim} autoCapitalize="none" style={[s.dialogField, { backgroundColor: pal.bar, color: pal.text }]} />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput value={pwPass} onChangeText={setPwPass} placeholder="Пароль" placeholderTextColor={pal.dim} style={[s.dialogField, { flex: 1, backgroundColor: pal.bar, color: pal.text }]} />
                  <Pressable onPress={() => setPwPass(generateStrongPassword(16))} style={[s.genBtn, { backgroundColor: pal.pill }]}>
                    <Dices size={17} color={pal.accent} />
                    <Text style={{ color: pal.accent, fontSize: 12, fontWeight: '700' }}>Генерировать</Text>
                  </Pressable>
                </View>
                <Pressable onPress={() => { if (pwSite.trim() && pwLogin.trim() && pwPass.trim()) { addPassword(pwSite, pwLogin, pwPass); setPwSite(''); setPwLogin(''); setPwPass(''); } }} style={[s.dialogAction, { backgroundColor: pal.accent }]}>
                  <Text style={{ color: pal.accentText, fontWeight: '700' }}>Сохранить пароль</Text>
                </Pressable>
              </View>

              {passwords.map((item) => {
                const shown = revealedPwId === item.id;
                return (
                  <View key={item.id} style={[s.groupCard, { backgroundColor: pal.card, borderColor: pal.border }]}>
                    <View style={s.prefRow}>
                      <KeyRound size={17} color="#10B981" />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: pal.text, fontSize: 14, fontWeight: '700' }}>{item.site}</Text>
                        <Text style={{ color: pal.dim, fontSize: 12, marginTop: 2 }}>Логин: {item.login}</Text>
                        <Text style={{ color: pal.accent, fontSize: 12, marginTop: 2 }}>Пароль: {shown ? item.pass : '••••••••'}</Text>
                      </View>
                      {!isHome && (
                        <Pressable onPress={() => { onAutofill(item.login, item.pass); setPasswordsOpen(false); }} style={[s.miniPill, { backgroundColor: pal.pill }]}>
                          <Text style={{ color: pal.accent, fontSize: 11, fontWeight: '700' }}>Вставить</Text>
                        </Pressable>
                      )}
                      <Pressable hitSlop={8} onPress={() => setRevealedPwId(shown ? null : item.id)}>
                        {shown ? <EyeOff size={17} color={pal.dim} /> : <Eye size={17} color={pal.dim} />}
                      </Pressable>
                      <Pressable hitSlop={8} onPress={() => deletePassword(item.id)}><Trash2 size={16} color="#EA4335" /></Pressable>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={importOpen} transparent animationType="fade" onRequestClose={() => setImportOpen(false)}>
        <View style={s.modalCenter}>
          <View style={[s.dialog, { backgroundColor: pal.bar, borderColor: pal.border }]}>
            <Text style={[s.dialogHeading, { color: pal.text }]}>Импорт паролей</Text>
            <Text style={{ color: pal.dim, fontSize: 12, lineHeight: 17 }}>Вставьте JSON или CSV (site,login,password) из Chrome или Яндекс Браузера:</Text>
            <TextInput value={importText} onChangeText={setImportText} placeholder="github.com,mylogin,mypassword" placeholderTextColor={pal.dim} multiline style={[s.dialogField, { height: 110, paddingTop: 10, backgroundColor: pal.card, color: pal.text }]} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable onPress={() => setImportOpen(false)} style={[s.dialogAction, { backgroundColor: pal.card }]}><Text style={{ color: pal.text, fontWeight: '600' }}>Отмена</Text></Pressable>
              <Pressable onPress={handleImportPasswords} style={[s.dialogAction, { backgroundColor: pal.accent }]}><Text style={{ color: pal.accentText, fontWeight: '700' }}>Импортировать</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={extOpen} transparent animationType="slide" onRequestClose={() => setExtOpen(false)}>
        <View style={s.sheetBackdrop}>
          <View style={[s.settingsSheet, { paddingBottom: Math.max(inset.bottom, 20), backgroundColor: pal.bar, borderTopColor: pal.border }]}>
            <View style={s.grabHandle} />
            <View style={s.drawerHeader}>
              <Text style={[s.drawerTitle, { color: pal.text }]}>Расширения</Text>
              <Pressable onPress={() => setExtOpen(false)}><X size={21} color={pal.text} /></Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 20 }}>
              {extensions.map((ext) => (
                <View key={ext.id} style={[s.groupCard, { backgroundColor: pal.card, borderColor: pal.border }]}>
                  <View style={s.prefRow}>
                    <Puzzle size={18} color={ext.enabled ? '#34A853' : pal.dim} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: pal.text, fontSize: 14, fontWeight: '700' }}>{ext.name}</Text>
                      <Text style={{ color: pal.dim, fontSize: 12, marginTop: 2 }}>{ext.desc}</Text>
                    </View>
                    <Switch value={ext.enabled} onValueChange={() => toggleExtension(ext.id)} trackColor={{ true: pal.accent }} />
                  </View>
                  {!ext.builtin && (
                    <Pressable onPress={() => removeExtension(ext.id)} style={{ alignSelf: 'flex-end' }}>
                      <Text style={{ color: '#EA4335', fontSize: 12, fontWeight: '600' }}>Удалить скрипт</Text>
                    </Pressable>
                  )}
                </View>
              ))}
              <View style={[s.groupCard, { backgroundColor: pal.card, borderColor: pal.border }]}>
                <TextInput value={extName} onChangeText={setExtName} placeholder="Название скрипта" placeholderTextColor={pal.dim} style={[s.dialogField, { backgroundColor: pal.bar, color: pal.text }]} />
                <TextInput value={extCode} onChangeText={setExtCode} placeholder="JS-код UserScript..." placeholderTextColor={pal.dim} multiline style={[s.dialogField, { height: 80, paddingTop: 10, backgroundColor: pal.bar, color: pal.text }]} />
                <Pressable onPress={() => { if (extName.trim() && extCode.trim()) { addCustomExtension(extName, 'Пользовательский скрипт', extCode); setExtName(''); setExtCode(''); } }} style={[s.dialogAction, { backgroundColor: pal.accent }]}>
                  <Text style={{ color: pal.accentText, fontWeight: '700' }}>Установить скрипт</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={historyOpen} transparent animationType="slide" onRequestClose={() => setHistoryOpen(false)}>
        <View style={s.sheetBackdrop}>
          <View style={[s.tabsSheet, { paddingBottom: Math.max(inset.bottom, 16), backgroundColor: pal.bar, borderTopColor: pal.border }]}>
            <View style={s.grabHandle} />
            <View style={s.drawerHeader}>
              <Text style={[s.drawerTitle, { color: pal.text }]}>История</Text>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                {history.length > 0 && (
                  <Pressable onPress={confirmClearData}><Text style={{ color: '#EA4335', fontSize: 13, fontWeight: '700' }}>Очистить</Text></Pressable>
                )}
                <Pressable onPress={() => setHistoryOpen(false)}><X size={21} color={pal.text} /></Pressable>
              </View>
            </View>
            <ScrollView contentContainerStyle={{ gap: 8 }}>
              {history.length === 0 ? (
                <Text style={{ color: pal.dim, fontSize: 14 }}>История посещений пуста</Text>
              ) : (
                history.map((h) => (
                  <Pressable key={h.id} onPress={() => { openUrl(h.url); setHistoryOpen(false); }} style={[s.tabRowCard, { backgroundColor: pal.card, borderColor: pal.border }]}>
                    <History size={16} color={pal.accent} />
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ color: pal.text, fontSize: 13, fontWeight: '600' }}>{h.title}</Text>
                      <Text numberOfLines={1} style={{ color: pal.dim, fontSize: 11 }}>{h.url}</Text>
                    </View>
                  </Pressable>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <TabGridModal pal={pal} visible={tabsModal} onClose={() => setTabsModal(false)} />
    </>
  );
}

const s = StyleSheet.create({
  secCaption: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 8 },
  modalCenter: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', paddingHorizontal: 22 },
  dialog: { borderRadius: 24, borderWidth: 1, padding: 20, gap: 12 },
  dialogHeading: { fontSize: 18, fontWeight: '700' },
  dialogField: { height: 44, borderRadius: 12, paddingHorizontal: 14, fontSize: 14 },
  genBtn: { height: 44, paddingHorizontal: 12, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
  miniPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  dialogAction: { flex: 1, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sheetBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  settingsSheet: { maxHeight: '86%', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 18, paddingTop: 10, borderTopWidth: 1 },
  tabsSheet: { maxHeight: '72%', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 18, paddingTop: 10, borderTopWidth: 1 },
  grabHandle: { width: 38, height: 4, borderRadius: 2, backgroundColor: 'rgba(150,150,150,0.4)', alignSelf: 'center', marginBottom: 12 },
  drawerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  drawerTitle: { fontSize: 20, fontWeight: '700' },
  quickBoxBtn: { flex: 1, height: 48, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  groupCard: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 12 },
  engineChip: { flex: 1, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  prefRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  prefLabel: { flex: 1, fontSize: 13, fontWeight: '500' },
  wpSwatch: { width: 42, height: 42, borderRadius: 21 },
  noteForm: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  noteField: { flex: 1, height: 40, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 13 },
  noteSubmit: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  noteListCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12, borderWidth: 1, marginBottom: 6 },
  addTabPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  tabRowCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1 },
});

