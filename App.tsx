import React, { useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Clipboard, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft, ArrowRight, Columns2, Copy, Globe, Home, Lock, Plus,
  RotateCw, Search, Settings, Share2, Star, StickyNote, VenetianMask, X
} from 'lucide-react-native';
import { HOME_URI, useBrowser, WALLPAPERS } from './src/store';
import { buildAutofillScript, buildInjectedScript } from './src/scripts';
import { BrowserModals } from './src/Modals';
import { StartPage } from './src/StartPage';
import { ContextActionSheet, ContextPayload } from './src/ContextMenu';

const DESKTOP_UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function BrowserShell() {
  const inset = useSafeAreaInsets();
  const {
    tabs, activeId, splitUrl, darkMode, bottomBar, desktopMode,
    wallpaper, forceDark, bgAudio, bookmarks, passwords, extensions, cacheKey,
    openUrl, goHome, addTab, switchTab, updateTab, setSplitUrl, toggleBookmark,
    addPassword, addDownload, addNote, pushHistory
  } = useBrowser();

  const pal = darkMode
    ? { bg: '#111318', bar: '#181A20', card: '#20232B', pill: '#282C37', accent: '#A8C7FA', accentText: '#062E6F', text: '#E3E2E6', dim: '#9AA0A6', border: '#2D313C' }
    : { bg: '#F8F9FA', bar: '#FFFFFF', card: '#FFFFFF', pill: '#EDF2FA', accent: '#0B57D0', accentText: '#FFFFFF', text: '#1F1F1F', dim: '#5F6368', border: '#E0E3E7' };

  const wpObj = WALLPAPERS.find((w) => w.id === wallpaper) || WALLPAPERS[0];
  const wpColors = darkMode ? wpObj.dark : wpObj.light;

  const activeTab = tabs.find((t) => t.id === activeId) || tabs[0];
  const isHome = activeTab.url === HOME_URI;
  const isIncognito = !!activeTab.incognito;
  const isBookmarked = !isHome && bookmarks.some((b) => b.url === activeTab.url);
  const webRef = useRef<WebView>(null);

  const [address, setAddress] = useState(isHome ? '' : activeTab.url);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tabsModal, setTabsModal] = useState(false);
  const [ctxMenu, setCtxMenu] = useState<ContextPayload | null>(null);
  const [selectedText, setSelectedText] = useState('');

  useEffect(() => {
    setAddress(activeTab.url === HOME_URI ? '' : activeTab.url);
    setSelectedText('');
  }, [activeTab.id, activeTab.url]);

  useEffect(() => {
    const onBack = () => {
      if (ctxMenu) { setCtxMenu(null); return true; }
      if (selectedText) { setSelectedText(''); return true; }
      if (settingsOpen) { setSettingsOpen(false); return true; }
      if (tabsModal) { setTabsModal(false); return true; }
      if (splitUrl) { setSplitUrl(null); return true; }
      if (!isHome) {
        if (activeTab.canGoBack) {
          webRef.current?.goBack();
        } else {
          goHome();
        }
        return true;
      }
      if (tabs.length > 1) {
        const idx = tabs.findIndex((x) => x.id === activeTab.id);
        const prev = tabs[idx > 0 ? idx - 1 : tabs.length - 1];
        if (prev) switchTab(prev.id);
        return true;
      }
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => sub.remove();
  });

  const startDownloadFile = async (fileUrl: string) => {
    try {
      const cleanName = decodeURIComponent(fileUrl.split('?')[0].split('/').pop() || `file_${Date.now()}.bin`);
      const targetUri = (FileSystem.documentDirectory || FileSystem.cacheDirectory || '') + cleanName;
      Alert.alert('Загрузка начата', `Скачиваем «${cleanName}»...`);
      const res = await FileSystem.downloadAsync(fileUrl, targetUri);
      const info = await FileSystem.getInfoAsync(res.uri);
      const bytes = (info as any)?.size || 0;
      const sizeText = bytes > 1048576 ? `${(bytes / 1048576).toFixed(1)} МБ` : `${Math.max(1, Math.round(bytes / 1024))} КБ`;
      addDownload({
        id: `dl_${Date.now()}`,
        name: cleanName,
        url: fileUrl,
        localUri: res.uri,
        sizeText,
        createdAt: Date.now(),
      });
      Alert.alert('Файл скачан', `«${cleanName}» (${sizeText}) сохранён в Загрузки.`, [
        { text: 'ОК', style: 'cancel' },
        { text: 'Открыть / Сохранить', onPress: () => Share.share({ url: res.uri, message: res.uri, title: cleanName }) },
      ]);
    } catch {
      Alert.alert('Ошибка загрузки', 'Не удалось скачать файл по этой ссылке.');
    }
  };

  const injectedJS = buildInjectedScript({ forceDark, bgAudio, extensions, trackPasswords: !isIncognito });

  const handleWebMessage = (event: any) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg?.type === 'TEXT_SELECTED') {
        setSelectedText(String(msg.text || ''));
      } else if (msg?.type === 'CONTEXT_MENU') {
        setCtxMenu({
          linkUrl: msg.linkUrl || undefined,
          linkText: msg.linkText || undefined,
          imgUrl: msg.imgUrl || undefined,
          selText: selectedText || undefined,
        });
      } else if (msg?.type === 'SAVE_PASSWORD' && msg.site && msg.login && msg.pass && !isIncognito) {
        const exists = passwords.some((p) => p.site === msg.site && p.login === msg.login && p.pass === msg.pass);
        if (!exists) {
          Alert.alert('Сохранить пароль?', `Сайт: ${msg.site}\nЛогин: ${msg.login}`, [
            { text: 'Не сейчас', style: 'cancel' },
            { text: 'Сохранить', onPress: () => addPassword(msg.site, msg.login, msg.pass) },
          ]);
        }
      }
    } catch {}
  };

  const handleShouldStart = (req: any) => {
    const u = String(req?.url || '');
    if (!u.startsWith('http://') && !u.startsWith('https://') && u !== 'about:blank') return false;
    if (u.includes('music.yandex.') && (u.includes('/app') || u.includes('mobile-app'))) return false;
    if (/\.(apk|zip|rar|7z|pdf|mp3|mp4|exe|dmg|iso)(\?|$)/i.test(u)) {
      startDownloadFile(u);
      return false;
    }
    return true;
  };

  const shouldUseDesktop = (url: string) =>
    desktopMode || url.includes('music.yandex.') || url.includes('soundcloud.com');

  const barBg = isIncognito ? '#1D142B' : pal.bar;
  const pillBg = isIncognito ? '#2D1F42' : pal.pill;
  const activeAccent = isIncognito ? '#C084FC' : pal.accent;

  const Toolbar = (
    <View
      style={[
        s.dock,
        bottomBar
          ? { paddingTop: 10, paddingBottom: Math.max(inset.bottom, 10), borderTopWidth: 1, borderTopColor: pal.border }
          : { paddingTop: 8, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: pal.border },
        { backgroundColor: barBg },
      ]}
    >
      <View style={s.addrRow}>
        <View style={[s.urlPill, { backgroundColor: pillBg }]}>
          {isIncognito ? <VenetianMask size={16} color="#C084FC" /> : isHome ? <Globe size={15} color={pal.dim} /> : <Lock size={14} color="#34A853" />}
          <TextInput
            value={address}
            onChangeText={setAddress}
            onSubmitEditing={() => openUrl(address)}
            selectTextOnFocus
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="go"
            placeholder={isIncognito ? 'Инкогнито · Поиск или URL' : 'Поиск или адрес сайта'}
            placeholderTextColor={pal.dim}
            style={[s.urlField, { color: pal.text }]}
          />
          {!isHome && (
            <Pressable hitSlop={8} onPress={() => toggleBookmark(activeTab.title, activeTab.url)}>
              <Star size={16} color={isBookmarked ? '#F59E0B' : pal.dim} fill={isBookmarked ? '#F59E0B' : 'transparent'} />
            </Pressable>
          )}
          {!isHome && (
            <Pressable hitSlop={8} onPress={() => webRef.current?.reload()}>
              <RotateCw size={15} color={pal.dim} />
            </Pressable>
          )}
        </View>

        <Pressable hitSlop={8} onPress={() => addTab(HOME_URI, isIncognito)} style={[s.quickPlusBox, { backgroundColor: pillBg }]}>
          <Plus size={18} color={activeAccent} />
        </Pressable>

        <Pressable hitSlop={8} onPress={() => setTabsModal(true)} style={[s.tabCountBox, { borderColor: isIncognito ? '#C084FC' : pal.text }]}>
          <Text style={[s.tabCountNum, { color: isIncognito ? '#C084FC' : pal.text }]}>{tabs.length}</Text>
        </Pressable>
      </View>

      <View style={s.actionsBar}>
        <Pressable hitSlop={10} onPress={() => (isHome ? null : activeTab.canGoBack ? webRef.current?.goBack() : goHome())} style={s.actionBtn}>
          <ArrowLeft size={20} color={!isHome ? pal.text : pal.dim} />
        </Pressable>
        <Pressable hitSlop={10} onPress={() => webRef.current?.goForward()} disabled={!activeTab.canGoForward} style={s.actionBtn}>
          <ArrowRight size={20} color={activeTab.canGoForward ? pal.text : pal.dim} />
        </Pressable>
        <Pressable hitSlop={10} onPress={goHome} style={[s.actionBtn, isHome && { backgroundColor: pillBg }]}>
          <Home size={19} color={isHome ? activeAccent : pal.text} />
        </Pressable>
        <Pressable hitSlop={10} onPress={() => setSplitUrl(splitUrl ? null : 'https://youtube.com')} style={[s.actionBtn, splitUrl && { backgroundColor: pillBg }]}>
          <Columns2 size={19} color={splitUrl ? activeAccent : pal.text} />
        </Pressable>
        <Pressable hitSlop={10} onPress={() => setSettingsOpen(true)} style={s.actionBtn}>
          <Settings size={20} color={pal.text} />
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <SafeAreaView edges={bottomBar ? ['top'] : ['top', 'bottom']} style={{ flex: 1 }}>
        {!bottomBar && Toolbar}

        {!isHome && selectedText.length > 0 && (
          <View style={[s.selBar, { backgroundColor: pal.bar, borderBottomColor: pal.border }]}>
            <Pressable
              onPress={() => {
                Clipboard.setString(selectedText);
                setSelectedText('');
              }}
              style={[s.selChip, { backgroundColor: pal.pill }]}
            >
              <Copy size={14} color={pal.accent} />
              <Text style={{ color: pal.text, fontSize: 12, fontWeight: '700' }}>Копировать</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                addTab(selectedText, isIncognito);
                setSelectedText('');
              }}
              style={[s.selChip, { backgroundColor: pal.pill }]}
            >
              <Search size={14} color={pal.accent} />
              <Text style={{ color: pal.text, fontSize: 12, fontWeight: '700' }}>Найти</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                addNote(selectedText, activeTab.url);
                setSelectedText('');
                Alert.alert('Сохранено', 'Текст добавлен в ваши Заметки.');
              }}
              style={[s.selChip, { backgroundColor: pal.pill }]}
            >
              <StickyNote size={14} color="#F59E0B" />
              <Text style={{ color: pal.text, fontSize: 12, fontWeight: '700' }}>В заметки</Text>
            </Pressable>

            <Pressable
              onPress={async () => {
                const txt = selectedText;
                setSelectedText('');
                await Share.share({ message: txt });
              }}
              style={[s.selChip, { backgroundColor: pal.pill }]}
            >
              <Share2 size={14} color={pal.accent} />
              <Text style={{ color: pal.text, fontSize: 12, fontWeight: '700' }}>Отправить</Text>
            </Pressable>

            <Pressable hitSlop={8} onPress={() => setSelectedText('')}>
              <X size={16} color={pal.dim} />
            </Pressable>
          </View>
        )}

        <View style={{ flex: 1 }}>
          {tabs.map((tab) => {
            const isCurrent = tab.id === activeTab.id;
            const tabIsHome = tab.url === HOME_URI;
            return (
              <View
                key={`${tab.id}_${cacheKey}`}
                style={[StyleSheet.absoluteFill, { opacity: isCurrent ? 1 : 0, zIndex: isCurrent ? 2 : 1 }]}
                pointerEvents={isCurrent ? 'auto' : 'none'}
              >
                {tabIsHome ? (
                  <StartPage pal={pal} wpColors={wpColors} isIncognito={tab.incognito} onNavigate={openUrl} onOpenSettings={() => setSettingsOpen(true)} />
                ) : (
                  <WebView
                    ref={isCurrent ? webRef : undefined}
                    source={{ uri: tab.url }}
                    userAgent={shouldUseDesktop(tab.url) ? DESKTOP_UA : undefined}
                    style={{ flex: 1, backgroundColor: pal.bg }}
                    injectedJavaScript={injectedJS}
                    onMessage={handleWebMessage}
                    onFileDownload={({ nativeEvent }) => startDownloadFile(nativeEvent.downloadUrl)}
                    incognito={!!tab.incognito}
                    allowsInlineMediaPlayback
                    mediaPlaybackRequiresUserAction={false}
                    javaScriptEnabled
                    domStorageEnabled={!tab.incognito}
                    sharedCookiesEnabled={!tab.incognito}
                    thirdPartyCookiesEnabled={!tab.incognito}
                    setSupportMultipleWindows={false}
                    onShouldStartLoadWithRequest={handleShouldStart}
                    onNavigationStateChange={(nav) => {
                      updateTab(tab.id, { url: nav.url, title: nav.title || nav.url, canGoBack: nav.canGoBack, canGoForward: nav.canGoForward });
                      if (isCurrent) setAddress(nav.url);
                      if (!tab.incognito && !nav.loading && nav.url.startsWith('http')) {
                        pushHistory(nav.title || nav.url, nav.url);
                      }
                    }}
                  />
                )}
              </View>
            );
          })}
        </View>

        {splitUrl && (
          <View style={[s.splitPane, { borderTopColor: activeAccent }]}>
            <View style={[s.splitHeader, { backgroundColor: barBg }]}>
              <Columns2 size={14} color={activeAccent} />
              <Text numberOfLines={1} style={[s.splitUrlText, { color: pal.text }]}>{splitUrl}</Text>
              <Pressable hitSlop={10} onPress={() => setSplitUrl(null)}><X size={16} color={pal.text} /></Pressable>
            </View>
            <WebView
              source={{ uri: splitUrl }}
              userAgent={shouldUseDesktop(splitUrl) ? DESKTOP_UA : undefined}
              style={{ flex: 1, backgroundColor: pal.bg }}
              injectedJavaScript={injectedJS}
              incognito={isIncognito}
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              javaScriptEnabled
              setSupportMultipleWindows={false}
              onShouldStartLoadWithRequest={handleShouldStart}
            />
          </View>
        )}

        {bottomBar && Toolbar}
      </SafeAreaView>

      <ContextActionSheet
        pal={pal}
        payload={ctxMenu}
        onClose={() => setCtxMenu(null)}
        onOpenNewTab={(url) => addTab(url, false)}
        onOpenIncognito={(url) => addTab(url, true)}
        onDownload={startDownloadFile}
        onSearchText={(q) => addTab(q, isIncognito)}
        onSaveNote={(text) => addNote(text, activeTab.url)}
      />

      <BrowserModals
        pal={pal}
        activeTab={activeTab}
        isHome={isHome}
        settingsOpen={settingsOpen}
        setSettingsOpen={setSettingsOpen}
        tabsModal={tabsModal}
        setTabsModal={setTabsModal}
        onClearCache={() => webRef.current?.clearCache?.(true)}
        onAutofill={(login, pass) => webRef.current?.injectJavaScript(buildAutofillScript(login, pass))}
      />

      <StatusBar style={darkMode ? 'light' : 'dark'} />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <BrowserShell />
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  selBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, paddingVertical: 8, borderBottomWidth: 1, gap: 6 },
  selChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  splitPane: { height: '42%', borderTopWidth: 2 },
  splitHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, height: 32 },
  splitUrlText: { flex: 1, fontSize: 12, fontWeight: '500' },
  dock: { paddingHorizontal: 14, gap: 8 },
  addrRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  urlPill: { flex: 1, height: 42, borderRadius: 21, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8 },
  urlField: { flex: 1, fontSize: 14, fontWeight: '400' },
  quickPlusBox: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tabCountBox: { width: 30, height: 30, borderRadius: 9, borderWidth: 1.6, alignItems: 'center', justifyContent: 'center' },
  tabCountNum: { fontSize: 12, fontWeight: '700' },
  actionsBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  actionBtn: { width: 42, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
