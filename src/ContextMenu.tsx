import React from 'react';
import { Clipboard, Modal, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import {
  Copy, Download, ExternalLink, Image as ImageIcon, Link2, Search, Share2, StickyNote, VenetianMask, X
} from 'lucide-react-native';

export type ContextPayload = {
  linkUrl?: string;
  linkText?: string;
  imgUrl?: string;
  selText?: string;
};

export function ContextActionSheet({
  pal,
  payload,
  onClose,
  onOpenNewTab,
  onOpenIncognito,
  onDownload,
  onSearchText,
  onSaveNote,
}: {
  pal: any;
  payload: ContextPayload | null;
  onClose: () => void;
  onOpenNewTab: (url: string) => void;
  onOpenIncognito: (url: string) => void;
  onDownload: (url: string) => void;
  onSearchText: (q: string) => void;
  onSaveNote: (text: string) => void;
}) {
  if (!payload) return null;
  const { linkUrl, imgUrl, selText } = payload;

  const copyAndClose = (val: string) => {
    Clipboard.setString(val);
    onClose();
  };

  const shareAndClose = async (val: string) => {
    onClose();
    await Share.share({ message: val });
  };

  return (
    <Modal visible={!!payload} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose}>
        <Pressable style={[s.card, { backgroundColor: pal.bar, borderColor: pal.border }]} onPress={() => {}}>
          <View style={s.head}>
            <Text numberOfLines={1} style={[s.title, { color: pal.text }]}>
              {imgUrl ? imgUrl : linkUrl ? linkUrl : `«${selText}»`}
            </Text>
            <Pressable hitSlop={10} onPress={onClose}><X size={19} color={pal.dim} /></Pressable>
          </View>

          {linkUrl ? (
            <>
              <Pressable style={s.row} onPress={() => { onOpenNewTab(linkUrl); onClose(); }}>
                <ExternalLink size={18} color={pal.accent} />
                <Text style={[s.label, { color: pal.text }]}>Открыть в новой вкладке</Text>
              </Pressable>
              <Pressable style={s.row} onPress={() => { onOpenIncognito(linkUrl); onClose(); }}>
                <VenetianMask size={18} color="#C084FC" />
                <Text style={[s.label, { color: pal.text }]}>Открыть в режиме Инкогнито</Text>
              </Pressable>
              <Pressable style={s.row} onPress={() => copyAndClose(linkUrl)}>
                <Link2 size={18} color={pal.accent} />
                <Text style={[s.label, { color: pal.text }]}>Копировать адрес ссылки</Text>
              </Pressable>
              <Pressable style={s.row} onPress={() => shareAndClose(linkUrl)}>
                <Share2 size={18} color={pal.accent} />
                <Text style={[s.label, { color: pal.text }]}>Поделиться ссылкой</Text>
              </Pressable>
            </>
          ) : null}

          {imgUrl ? (
            <>
              <Pressable style={s.row} onPress={() => { onDownload(imgUrl); onClose(); }}>
                <Download size={18} color="#34A853" />
                <Text style={[s.label, { color: pal.text }]}>Скачать изображение</Text>
              </Pressable>
              <Pressable style={s.row} onPress={() => { onOpenNewTab(imgUrl); onClose(); }}>
                <ImageIcon size={18} color={pal.accent} />
                <Text style={[s.label, { color: pal.text }]}>Открыть изображение в новой вкладке</Text>
              </Pressable>
              <Pressable style={s.row} onPress={() => copyAndClose(imgUrl)}>
                <Copy size={18} color={pal.accent} />
                <Text style={[s.label, { color: pal.text }]}>Копировать ссылку на изображение</Text>
              </Pressable>
              <Pressable style={s.row} onPress={() => shareAndClose(imgUrl)}>
                <Share2 size={18} color={pal.accent} />
                <Text style={[s.label, { color: pal.text }]}>Отправить изображение</Text>
              </Pressable>
            </>
          ) : null}

          {selText ? (
            <>
              <Pressable style={s.row} onPress={() => copyAndClose(selText)}>
                <Copy size={18} color={pal.accent} />
                <Text style={[s.label, { color: pal.text }]}>Копировать текст</Text>
              </Pressable>
              <Pressable style={s.row} onPress={() => { onSearchText(selText); onClose(); }}>
                <Search size={18} color={pal.accent} />
                <Text style={[s.label, { color: pal.text }]}>Найти «{selText.slice(0, 24)}»</Text>
              </Pressable>
              <Pressable style={s.row} onPress={() => { onSaveNote(selText); onClose(); }}>
                <StickyNote size={18} color="#F59E0B" />
                <Text style={[s.label, { color: pal.text }]}>Сохранить в заметки</Text>
              </Pressable>
              <Pressable style={s.row} onPress={() => shareAndClose(selText)}>
                <Share2 size={18} color={pal.accent} />
                <Text style={[s.label, { color: pal.text }]}>Поделиться текстом</Text>
              </Pressable>
            </>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', paddingHorizontal: 22 },
  card: { borderRadius: 24, borderWidth: 1, padding: 18, gap: 6 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 8, marginBottom: 4, borderBottomWidth: 1, borderBottomColor: 'rgba(150,150,150,0.2)' },
  title: { flex: 1, fontSize: 12, fontWeight: '600', marginRight: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  label: { fontSize: 14, fontWeight: '500' },
});
