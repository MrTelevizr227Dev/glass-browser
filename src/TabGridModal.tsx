import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Compass, Globe, Plus, VenetianMask, X } from 'lucide-react-native';
import { HOME_URI, TabItem, useBrowser, WALLPAPERS } from './store';

export function TabGridModal({
  pal,
  visible,
  onClose,
}: {
  pal: any;
  visible: boolean;
  onClose: () => void;
}) {
  const inset = useSafeAreaInsets();
  const {
    tabs, activeId, darkMode, wallpaper,
    addTab, closeTab, switchTab
  } = useBrowser();

  const wpObj = WALLPAPERS.find((w) => w.id === wallpaper) || WALLPAPERS[0];
  const wpColors = darkMode ? wpObj.dark : wpObj.light;

  const closeAllTabs = () => {
    tabs.forEach((t) => closeTab(t.id));
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <View
          style={[
            s.sheet,
            {
              paddingTop: Math.max(inset.top, 16),
              paddingBottom: Math.max(inset.bottom, 16),
              backgroundColor: pal.bg,
            },
          ]}
        >
          {/* Верхняя панель менеджера вкладок */}
          <View style={[s.header, { borderBottomColor: pal.border }]}>
            <Text style={[s.title, { color: pal.text }]}>Вкладки ({tabs.length})</Text>

            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Pressable
                onPress={() => { addTab(HOME_URI, true); onClose(); }}
                style={[s.pillBtn, { backgroundColor: '#2E1A47', borderWidth: 1, borderColor: '#7E22CE' }]}
              >
                <VenetianMask size={14} color="#C084FC" />
                <Text style={{ color: '#F3E8FF', fontWeight: '700', fontSize: 12 }}>Инкогнито</Text>
              </Pressable>

              <Pressable
                onPress={() => { addTab(HOME_URI, false); onClose(); }}
                style={[s.pillBtn, { backgroundColor: pal.accent }]}
              >
                <Plus size={15} color={pal.accentText} />
                <Text style={{ color: pal.accentText, fontWeight: '700', fontSize: 12 }}>Новая</Text>
              </Pressable>

              <Pressable hitSlop={10} onPress={onClose} style={{ marginLeft: 4 }}>
                <X size={22} color={pal.text} />
              </Pressable>
            </View>
          </View>

          {/* Сетка прямоугольных карточек вкладок */}
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.grid}>
            {tabs.map((tab: TabItem) => {
              const isCurrent = tab.id === activeId;
              const isInc = !!tab.incognito;
              const isHome = tab.url === HOME_URI;

              const borderCol = isCurrent
                ? (isInc ? '#C084FC' : pal.accent)
                : pal.border;

              return (
                <Pressable
                  key={tab.id}
                  onPress={() => { switchTab(tab.id); onClose(); }}
                  style={[
                    s.card,
                    {
                      backgroundColor: isInc ? '#1F162E' : pal.card,
                      borderColor: borderCol,
                      borderWidth: isCurrent ? 2.2 : 1,
                    },
                  ]}
                >
                  {/* Шапка карточки вкладки */}
                  <View style={[s.cardHeader, { backgroundColor: isInc ? '#2A1D3D' : pal.bar }]}>
                    {isInc ? (
                      <VenetianMask size={13} color="#C084FC" />
                    ) : (
                      <Globe size={13} color={isCurrent ? pal.accent : pal.dim} />
                    )}
                    <Text
                      numberOfLines={1}
                      style={[s.cardTitle, { color: isInc ? '#F3E8FF' : pal.text }]}
                    >
                      {tab.title || (isHome ? 'Новая вкладка' : tab.url)}
                    </Text>
                    <Pressable hitSlop={8} onPress={() => closeTab(tab.id)}>
                      <X size={15} color={pal.dim} />
                    </Pressable>
                  </View>

                  {/* Прямоугольное превью содержимого вкладки */}
                  <View style={s.previewBox} pointerEvents="none">
                    {isHome ? (
                      <LinearGradient
                        colors={isInc ? ['#1A1326', '#0E0B14'] : wpColors}
                        style={s.homePreview}
                      >
                        {isInc ? (
                          <VenetianMask size={28} color="#C084FC" />
                        ) : (
                          <Compass size={28} color={pal.accent} />
                        )}
                        <Text style={{ color: isInc ? '#E9D5FF' : pal.text, fontSize: 12, fontWeight: '700' }}>
                          {isInc ? 'Инкогнито' : 'GlassFlow'}
                        </Text>
                        <View style={[s.fakeSearch, { backgroundColor: pal.card, borderColor: pal.border }]}>
                          <Text style={{ color: pal.dim, fontSize: 9 }}>Поиск или URL</Text>
                        </View>
                      </LinearGradient>
                    ) : (
                      <View style={{ flex: 1, overflow: 'hidden' }}>
                        <WebView
                          source={{ uri: tab.url }}
                          style={{ flex: 1, backgroundColor: pal.bg }}
                          scrollEnabled={false}
                          javaScriptEnabled={false}
                          incognito={isInc}
                        />
                        <View style={[s.urlBadge, { backgroundColor: 'rgba(0,0,0,0.65)' }]}>
                          <Text numberOfLines={1} style={{ color: '#FFFFFF', fontSize: 9 }}>
                            {tab.url.replace(/^https?:\/\//, '')}
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          {tabs.length > 1 && (
            <Pressable
              onPress={closeAllTabs}
              style={[s.closeAllBtn, { backgroundColor: pal.card, borderColor: pal.border }]}
            >
              <Text style={{ color: '#EA4335', fontSize: 13, fontWeight: '700' }}>Закрыть все вкладки</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { flex: 1, paddingHorizontal: 14 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    marginBottom: 14,
    borderBottomWidth: 1,
  },
  title: { fontSize: 20, fontWeight: '700' },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
    paddingBottom: 20,
  },
  card: {
    width: '48%',
    height: 215,
    borderRadius: 18,
    overflow: 'hidden',
  },
  cardHeader: {
    height: 34,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTitle: { flex: 1, fontSize: 11, fontWeight: '700' },
  previewBox: { flex: 1 },
  homePreview: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  fakeSearch: {
    width: '100%',
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  urlBadge: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    right: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  closeAllBtn: {
    height: 44,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
});
