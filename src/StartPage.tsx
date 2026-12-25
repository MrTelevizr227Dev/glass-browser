import React, { useState } from 'react';
import {
  Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  BookOpen, Code2, Compass, Gamepad2, MessageSquare, Music, Play,
  Plus, Search, Settings, ShoppingBag, Sparkles, VenetianMask
} from 'lucide-react-native';
import { COLOR_CHOICES, ICON_CHOICES, SEARCH_ENGINES, useBrowser } from './store';

function renderShortcutIcon(iconId: string, color: string, size = 24) {
  const props = { size, color, strokeWidth: 2.2 };
  switch (iconId) {
    case 'play': return <Play {...props} />;
    case 'music': return <Music {...props} />;
    case 'chat': return <MessageSquare {...props} />;
    case 'game': return <Gamepad2 {...props} />;
    case 'spark': return <Sparkles {...props} />;
    case 'shop': return <ShoppingBag {...props} />;
    case 'code': return <Code2 {...props} />;
    case 'book': return <BookOpen {...props} />;
    default: return <Compass {...props} />;
  }
}

function guessIconAndColor(url: string): { icon: string; color: string } | null {
  const u = url.toLowerCase();
  if (u.includes('vk.com') || u.includes('t.me') || u.includes('telegram') || u.includes('discord')) return { icon: 'chat', color: '#0077FF' };
  if (u.includes('twitch') || u.includes('rutube') || u.includes('kinopoisk') || u.includes('tiktok')) return { icon: 'play', color: '#9146FF' };
  if (u.includes('spotify') || u.includes('music') || u.includes('zvuk')) return { icon: 'music', color: '#1DB954' };
  if (u.includes('ozon') || u.includes('wildberries') || u.includes('wb.ru') || u.includes('market')) return { icon: 'shop', color: '#EC4899' };
  if (u.includes('chatgpt') || u.includes('openai') || u.includes('claude') || u.includes('gemini')) return { icon: 'spark', color: '#10B981' };
  if (u.includes('steam') || u.includes('roblox') || u.includes('minecraft')) return { icon: 'game', color: '#F59E0B' };
  return null;
}

export function StartPage({
  pal,
  wpColors,
  isIncognito,
  onNavigate,
  onOpenSettings,
}: {
  pal: any;
  wpColors: readonly [string, string];
  isIncognito?: boolean;
  onNavigate: (url: string) => void;
  onOpenSettings: () => void;
}) {
  const [q, setQ] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [scName, setScName] = useState('');
  const [scUrl, setScUrl] = useState('');
  const [scIcon, setScIcon] = useState('globe');
  const [scColor, setScColor] = useState('#0B57D0');

  const notes = useBrowser((x) => x.notes);
  const shortcuts = useBrowser((x) => x.shortcuts);
  const searchEngine = useBrowser((x) => x.searchEngine);
  const { addShortcut, removeShortcut } = useBrowser.getState();

  const activeEngine = SEARCH_ENGINES.find((e) => e.id === searchEngine) || SEARCH_ENGINES[0];

  const handleUrlTyping = (val: string) => {
    setScUrl(val);
    const guessed = guessIconAndColor(val);
    if (guessed) {
      setScIcon(guessed.icon);
      setScColor(guessed.color);
    }
  };

  const confirmDelete = (id: string, name: string) => {
    Alert.alert('Удалить ярлык?', `Убрать «${name}» с рабочего стола?`, [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Удалить', style: 'destructive', onPress: () => removeShortcut(id) },
    ]);
  };

  return (
    <LinearGradient colors={isIncognito ? ['#1A1326', '#0E0B14'] : wpColors} style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 24, paddingBottom: 22 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            {isIncognito && <VenetianMask size={24} color="#C084FC" />}
            <Text style={[s.brandTitle, { color: isIncognito ? '#F3E8FF' : pal.text, marginBottom: 0 }]}>
              {isIncognito ? 'Режим Инкогнито' : 'GlassFlow'}
            </Text>
          </View>

          {isIncognito && (
            <View style={[s.incognitoBanner, { borderColor: '#7E22CE', backgroundColor: 'rgba(126, 34, 206, 0.16)' }]}>
              <Text style={{ color: '#E9D5FF', fontSize: 12, lineHeight: 17 }}>
                История посещений, файлы cookie и кэш этой вкладки не сохраняются на устройстве.
              </Text>
            </View>
          )}

          <View style={[s.searchPill, { backgroundColor: pal.card, borderColor: isIncognito ? '#7E22CE' : pal.border }]}>
            <Search size={18} color={isIncognito ? '#C084FC' : pal.accent} />
            <TextInput
              value={q}
              onChangeText={setQ}
              onSubmitEditing={() => { if (q.trim()) { onNavigate(q); setQ(''); } }}
              placeholder={isIncognito ? 'Приватный поиск...' : `Поиск в ${activeEngine.name} или URL`}
              placeholderTextColor={pal.dim}
              returnKeyType="search"
              autoCapitalize="none"
              style={[s.searchInput, { color: pal.text }]}
            />
          </View>

          <View style={s.gridWrap}>
            {shortcuts.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => onNavigate(item.url)}
                onLongPress={() => confirmDelete(item.id, item.name)}
                style={({ pressed }) => [s.tileCell, { opacity: pressed ? 0.72 : 1 }]}
              >
                <View style={[s.tileIconBox, { backgroundColor: pal.card, borderColor: pal.border }]}>
                  {renderShortcutIcon(item.icon, item.color || pal.accent, 24)}
                </View>
                <Text numberOfLines={1} style={[s.tileLabel, { color: pal.text }]}>{item.name}</Text>
              </Pressable>
            ))}

            {!isIncognito && (
              <Pressable
                onPress={() => { setScIcon('globe'); setScColor(pal.accent); setAddOpen(true); }}
                style={({ pressed }) => [s.tileCell, { opacity: pressed ? 0.72 : 1 }]}
              >
                <View style={[s.tileIconBox, { backgroundColor: pal.pill, borderColor: 'transparent' }]}>
                  <Plus size={22} color={pal.accent} />
                </View>
                <Text numberOfLines={1} style={[s.tileLabel, { color: pal.dim }]}>Добавить</Text>
              </Pressable>
            )}
          </View>

          {!isIncognito && notes.length > 0 && (
            <View style={{ marginTop: 26 }}>
              <Text style={[s.secCaption, { color: pal.dim }]}>ЗАМЕТКИ</Text>
              <View style={{ gap: 8 }}>
                {notes.slice(0, 3).map((n) => (
                  <Pressable key={n.id} onPress={() => onNavigate(n.sourceUrl)} style={[s.noteCard, { backgroundColor: pal.card, borderColor: pal.border }]}>
                    <Text numberOfLines={2} style={{ color: pal.text, fontSize: 13, fontWeight: '600' }}>{n.text}</Text>
                    <Text numberOfLines={1} style={{ color: pal.dim, fontSize: 11, marginTop: 3 }}>{n.sourceUrl}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </View>

        <Pressable
          onPress={onOpenSettings}
          style={({ pressed }) => [s.customizeFooter, { backgroundColor: pal.card, borderColor: pal.border, opacity: pressed ? 0.75 : 1 }]}
        >
          <Settings size={16} color={pal.accent} />
          <Text style={[s.customizeFooterText, { color: pal.text }]}>Настройки</Text>
        </Pressable>
      </ScrollView>

      <Modal visible={addOpen} transparent animationType="fade" onRequestClose={() => setAddOpen(false)}>
        <View style={s.modalCenter}>
          <View style={[s.dialog, { backgroundColor: pal.bar, borderColor: pal.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={[s.dialogHeading, { color: pal.text }]}>Новый ярлык</Text>
              <View style={[s.previewMiniBox, { backgroundColor: pal.card, borderColor: pal.border }]}>
                {renderShortcutIcon(scIcon, scColor, 20)}
              </View>
            </View>
            <TextInput
              value={scName}
              onChangeText={setScName}
              placeholder="Название (например, VK или Twitch)"
              placeholderTextColor={pal.dim}
              style={[s.dialogField, { backgroundColor: pal.card, color: pal.text }]}
            />
            <TextInput
              value={scUrl}
              onChangeText={handleUrlTyping}
              placeholder="Адрес сайта (например, vk.com)"
              placeholderTextColor={pal.dim}
              autoCapitalize="none"
              keyboardType="url"
              style={[s.dialogField, { backgroundColor: pal.card, color: pal.text }]}
            />
            <Text style={[s.secCaption, { color: pal.dim, marginBottom: 0 }]}>ВЫБЕРИТЕ ИКОНКУ</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {ICON_CHOICES.map((ic) => {
                const selected = scIcon === ic.id;
                return (
                  <Pressable
                    key={ic.id}
                    onPress={() => setScIcon(ic.id)}
                    style={[s.iconSelectBtn, { backgroundColor: selected ? pal.pill : pal.card, borderColor: selected ? scColor : pal.border }]}
                  >
                    {renderShortcutIcon(ic.id, selected ? scColor : pal.dim, 18)}
                    <Text style={{ fontSize: 10, fontWeight: '600', color: selected ? pal.text : pal.dim }}>{ic.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Text style={[s.secCaption, { color: pal.dim, marginBottom: 0 }]}>ЦВЕТ ЗНАЧКА</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              {COLOR_CHOICES.map((col) => {
                const active = scColor === col;
                return (
                  <Pressable
                    key={col}
                    onPress={() => setScColor(col)}
                    style={[s.colorDot, { backgroundColor: col, borderWidth: active ? 3 : 0, borderColor: pal.text }]}
                  />
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
              <Pressable onPress={() => setAddOpen(false)} style={[s.dialogAction, { backgroundColor: pal.card }]}>
                <Text style={{ color: pal.text, fontWeight: '600' }}>Отмена</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (scName.trim() && scUrl.trim()) {
                    addShortcut(scName, scUrl, scIcon, scColor);
                    setScName(''); setScUrl(''); setAddOpen(false);
                  }
                }}
                style={[s.dialogAction, { backgroundColor: pal.accent }]}
              >
                <Text style={{ color: pal.accentText, fontWeight: '700' }}>Добавить</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  brandTitle: { fontSize: 24, fontWeight: '700', letterSpacing: -0.5, marginBottom: 16 },
  incognitoBanner: { padding: 12, borderRadius: 14, borderWidth: 1, marginBottom: 14 },
  searchPill: { height: 50, borderRadius: 25, borderWidth: 1, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  searchInput: { flex: 1, fontSize: 15, fontWeight: '400' },
  gridWrap: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 24, rowGap: 18 },
  tileCell: { width: '25%', alignItems: 'center', gap: 6 },
  tileIconBox: { width: 56, height: 56, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  tileLabel: { fontSize: 12, fontWeight: '500', textAlign: 'center', paddingHorizontal: 4 },
  secCaption: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 8 },
  noteCard: { padding: 12, borderRadius: 14, borderWidth: 1 },
  customizeFooter: { marginTop: 28, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20, borderWidth: 1 },
  customizeFooterText: { fontSize: 13, fontWeight: '600' },
  modalCenter: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', paddingHorizontal: 22 },
  dialog: { borderRadius: 24, borderWidth: 1, padding: 20, gap: 12 },
  dialogHeading: { fontSize: 18, fontWeight: '700' },
  previewMiniBox: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dialogField: { height: 44, borderRadius: 12, paddingHorizontal: 14, fontSize: 14 },
  iconSelectBtn: { width: 56, height: 54, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', gap: 3 },
  colorDot: { width: 28, height: 28, borderRadius: 14 },
  dialogAction: { flex: 1, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
