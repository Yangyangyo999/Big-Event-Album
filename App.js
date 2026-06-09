import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, TextInput, Image, Alert, Platform, Modal } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'babyTimelineEntries';

const ALBUMS = [
  {
    id: 'moonlight',
    title: '月光记录册',
    subtitle: '柔和暖色调，简约留白，温柔记录每一个瞬间。',
    accent: '#c68fff',
    background: '#f9eefb',
  },
  {
    id: 'forest',
    title: '森林日记本',
    subtitle: '自然木质感，温润配色，让成长更有仪式感。',
    accent: '#7ca87d',
    background: '#eef6f0',
  },
  {
    id: 'cloud',
    title: '云朵相册',
    subtitle: '轻盈梦幻风，柔雅圆角与温馨布局。',
    accent: '#6a9bdc',
    background: '#e9f5ff',
  },
];

export default function App() {
  const [entries, setEntries] = useState([]);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [imageUri, setImageUri] = useState(null);
  const [currentScreen, setCurrentScreen] = useState('home');
  const [selectedAlbum, setSelectedAlbum] = useState(ALBUMS[0].id);
  const [openMenuEntryId, setOpenMenuEntryId] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [pendingDeleteEntryId, setPendingDeleteEntryId] = useState(null);

  const DateTimePicker = Platform.OS !== 'web' ? require('@react-native-community/datetimepicker').default : null;

  useEffect(() => {
    loadEntries();
    requestPermissions();
  }, []);

  async function requestPermissions() {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('权限请求', '需要允许访问相册才能添加宝宝照片。');
      }
    }
  }

  function sortEntriesByDate(entriesToSort) {
    return [...entriesToSort].sort((a, b) => {
      const timeA = new Date(a.date).getTime();
      const timeB = new Date(b.date).getTime();

      if (isNaN(timeA) || isNaN(timeB)) {
        return String(a.date).localeCompare(String(b.date));
      }
      return timeA - timeB;
    });
  }

  async function loadEntries() {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const saved = raw ? JSON.parse(raw) : [];
      setEntries(sortEntriesByDate(saved));
    } catch (error) {
      console.error('加载记录失败', error);
    }
  }

  async function saveEntries(newEntries) {
    const sortedEntries = sortEntriesByDate(newEntries);
    setEntries(sortedEntries);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(sortedEntries));
    } catch (error) {
      console.error('保存记录失败', error);
    }
  }

  function formatDateValue(dateValue) {
    return dateValue.toISOString().slice(0, 10);
  }

  function resetForm() {
    setTitle('');
    setNote('');
    setDate('');
    setSelectedDate(new Date());
    setShowDatePicker(false);
    setImageUri(null);
  }

  async function addEntry() {
    if (!title.trim() || !date.trim()) {
      Alert.alert('填写信息', '请填写日期和标题。');
      return;
    }

    const newEntry = {
      id: Date.now().toString(),
      title: title.trim(),
      note: note.trim(),
      date: date.trim(),
      imageUri,
    };

    const updated = [...entries, newEntry];
    await saveEntries(updated);
    resetForm();
  }

  async function pickImage() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.7,
      });

      if (!result.canceled) {
        setImageUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error('选择图片失败', error);
    }
  }

  function openTimeline() {
    setCurrentScreen('timeline');
  }

  function openAlbumPreview(albumId) {
    setSelectedAlbum(albumId);
    setCurrentScreen('preview');
  }

  function openAddRecord() {
    setCurrentScreen('timeline');
  }

  function goHome() {
    setCurrentScreen('home');
  }

  function toggleMenu(entryId) {
    setOpenMenuEntryId(openMenuEntryId === entryId ? null : entryId);
  }

  function handleMenuDelete(entryId) {
    setPendingDeleteEntryId(entryId);
    setShowDeleteModal(true);
    setOpenMenuEntryId(null);
  }

  function deleteEntry(entryId) {
    const updated = entries.filter(e => e.id !== entryId);
    saveEntries(updated);
  }

  function confirmDeleteEntry() {
    if (pendingDeleteEntryId) {
      deleteEntry(pendingDeleteEntryId);
    }
    setShowDeleteModal(false);
    setPendingDeleteEntryId(null);
  }

  // Home Screen
  if (currentScreen === 'home') {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={[styles.topBar, { paddingHorizontal: 20 }]}> 
          <Text style={styles.heading}>宝宝相册</Text>
        </View>

        <Text style={styles.homeSubtitle}>挑选一个温馨相册样式，开启宝宝成长记录。</Text>

        {ALBUMS.map((album) => (
          <TouchableOpacity key={album.id} style={[styles.albumCard, { backgroundColor: album.background }]} onPress={() => openAlbumPreview(album.id)}>
            <View style={[styles.albumImage, { backgroundColor: album.accent + '22' }]}>
              <Text style={[styles.albumImageLabel, { color: album.accent }]}>封面</Text>
            </View>
            <View style={styles.albumText}>
              <Text style={[styles.albumTitle, { color: album.accent }]}>{album.title}</Text>
              <Text style={styles.albumDescription}>{album.subtitle}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  }

  if (currentScreen === 'preview') {
    const album = ALBUMS.find((item) => item.id === selectedAlbum) || ALBUMS[0];

    return (
      <View style={styles.container}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={goHome} style={styles.backButton}>
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.heading}>{album.title} 预览</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <View style={[styles.previewCard, { backgroundColor: album.background }]}> 
            <View style={styles.previewBookWrapper}>
              <View style={[styles.previewCover, { backgroundColor: album.accent, shadowColor: album.accent }]}> 
                <Text style={styles.previewCoverLabel}>相册封面</Text>
                <Text style={styles.previewCoverTitle}>{album.title}</Text>
                <Text style={styles.previewCoverSubtitle}>宝宝成长记</Text>
              </View>
              <View style={styles.previewPages}>
                <View style={[styles.previewPage, { borderColor: album.accent + '66' }]}> 
                  <Text style={[styles.previewPageHeading, { color: album.accent }]}>第1页</Text>
                  <Text style={styles.previewPageText}>2026年06月09日 · 第一次相拥</Text>
                  <Text style={styles.previewPageNote}>温柔的文字与留白结合，呈现真实相册内页的纸张质感。</Text>
                </View>
                <View style={[styles.previewPage, { borderColor: album.accent + '66', backgroundColor: '#ffffff' }]}> 
                  <Text style={[styles.previewPageHeading, { color: album.accent }]}>第2页</Text>
                  <Text style={styles.previewPageText}>小脚丫、暖阳午后、宝宝第一次微笑。</Text>
                  <Text style={styles.previewPageNote}>内页设计简约且层次分明，适合记录每一个温馨瞬间。</Text>
                </View>
              </View>
            </View>

            <View style={styles.previewDetails}>
              <Text style={styles.previewSectionTitle}>真实相册质感</Text>
              <Text style={styles.previewText}>封面与内页双重展示，模拟相册翻阅体验，整体风格简洁大方，温馨而有质感。</Text>
              <View style={styles.previewBadgeRow}>
                <View style={[styles.previewBadge, { backgroundColor: album.accent + '22' }]}> 
                  <Text style={[styles.previewBadgeText, { color: album.accent }]}>简约</Text>
                </View>
                <View style={[styles.previewBadge, { backgroundColor: album.accent + '22' }]}> 
                  <Text style={[styles.previewBadgeText, { color: album.accent }]}>温馨</Text>
                </View>
                <View style={[styles.previewBadge, { backgroundColor: album.accent + '22' }]}> 
                  <Text style={[styles.previewBadgeText, { color: album.accent }]}>舒适</Text>
                </View>
              </View>
            </View>
          </View>

          <TouchableOpacity style={[styles.previewAddButton, { backgroundColor: album.accent }]} onPress={openAddRecord}>
            <Text style={styles.previewAddButtonText}>+ 新增记录</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // Timeline Screen
  return (
    <>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={goHome} style={styles.backButton}>
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.heading}>宝宝成长记录</Text>
          <View style={{ width: 36 }} />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>添加成长记录</Text>

          {Platform.OS === 'web' ? (
            <TextInput
              style={styles.input}
              placeholder="请选择日期（YYYY-MM-DD）"
              value={date}
              onChangeText={setDate}
            />
          ) : (
            <>
              <TouchableOpacity style={[styles.input, styles.datePickerButton]} onPress={() => setShowDatePicker(true)}>
                <Text style={[styles.datePickerButtonText, !date && styles.datePlaceholder]}>
                  {date || '请选择日期'}
                </Text>
              </TouchableOpacity>
              {showDatePicker && DateTimePicker && (
                <DateTimePicker
                  value={selectedDate}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'calendar'}
                  onChange={(event, selected) => {
                    if (event.type === 'dismissed') {
                      setShowDatePicker(false);
                      return;
                    }
                    const currentDate = selected || selectedDate;
                    setSelectedDate(currentDate);
                    setDate(formatDateValue(currentDate));
                    if (Platform.OS !== 'ios') {
                      setShowDatePicker(false);
                    }
                  }}
                />
              )}
            </>
          )}
          <TextInput
            style={styles.input}
            placeholder="标题，例如 第一次翻身"
            value={title}
            onChangeText={setTitle}
          />
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="记录说明（可选）"
            multiline
            value={note}
            onChangeText={setNote}
          />

          <TouchableOpacity style={styles.photoButton} onPress={pickImage}>
            <Text style={styles.photoButtonText}>{imageUri ? '已选择照片，点击可替换' : '选择宝宝照片'}</Text>
          </TouchableOpacity>

          {imageUri ? <Image source={{ uri: imageUri }} style={styles.previewImage} /> : null}

          <TouchableOpacity style={styles.addButton} onPress={addEntry}>
            <Text style={styles.addButtonText}>保存记录</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>成长时间线</Text>
          {entries.length === 0 ? (
            <Text style={styles.emptyText}>暂无记录，添加宝宝第一个美好瞬间吧。</Text>
          ) : (
            entries.map((entry) => (
              <View key={entry.id} style={[styles.entryCard, styles.cardRow]}>
                <View style={styles.thumbnailWrap}>
                  {entry.imageUri ? (
                    <Image source={{ uri: entry.imageUri }} style={styles.thumbnail} />
                  ) : (
                    <View style={styles.thumbnailPlaceholder}>
                      <Text style={styles.thumbnailPlaceholderText}>无图</Text>
                    </View>
                  )}
                </View>

                <View style={styles.entryContent}>
                  <Text style={styles.entryDate}>{entry.date}</Text>
                  <Text style={styles.entryTitle}>{entry.title}</Text>
                  {entry.note ? <Text numberOfLines={3} style={styles.entryNote}>{entry.note}</Text> : null}
                </View>

                <View style={styles.entryActionWrap}>
                  <TouchableOpacity style={styles.moreButtonSmall} onPress={() => toggleMenu(entry.id)}>
                    <Text style={styles.moreButtonText}>...</Text>
                  </TouchableOpacity>
                  {openMenuEntryId === entry.id ? (
                    <View style={styles.menuOverlay}>
                      <TouchableOpacity style={styles.menuItem} onPress={() => handleMenuDelete(entry.id)}>
                        <Text style={styles.menuItemText}>删除</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <Modal transparent visible={showDeleteModal} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.deleteConfirmModal}>
            <Text style={styles.modalTitle}>确认删除</Text>
            <Text style={styles.modalMessage}>删除后无法恢复，确定要删除这条记录吗？</Text>
            <View style={styles.modalButtonGroup}>
              <TouchableOpacity style={[styles.modalButton, styles.cancelButton]} onPress={() => {
                setShowDeleteModal(false);
                setPendingDeleteEntryId(null);
              }}>
                <Text style={styles.cancelButtonText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.confirmButton]} onPress={confirmDeleteEntry}>
                <Text style={styles.confirmButtonText}>删除</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f7f4ff',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  homeCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  homePlusButton: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#4b2c83',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  homePlusText: {
    color: '#fff',
    fontSize: 56,
    fontWeight: '900',
    lineHeight: 56,
  },
  homeTip: {
    color: '#6d5aa5',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 18,
  },
  homeSubtitle: {
    color: '#7d6da9',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  albumCard: {
    borderRadius: 20,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#9277d8',
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  albumImage: {
    height: 160,
    justifyContent: 'center',
    alignItems: 'center',
  },
  albumImageLabel: {
    fontSize: 18,
    fontWeight: '700',
  },
  albumText: {
    padding: 18,
  },
  albumTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  albumDescription: {
    fontSize: 15,
    color: '#5e4f82',
    lineHeight: 22,
  },
  previewCard: {
    borderRadius: 22,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 7,
  },
  previewBanner: {
    borderRadius: 16,
    paddingVertical: 22,
    alignItems: 'center',
    marginBottom: 18,
  },
  previewBannerText: {
    fontSize: 18,
    fontWeight: '700',
  },
  previewBody: {
    marginBottom: 18,
  },
  previewDetails: {
    marginTop: 18,
  },
  previewSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
    color: '#322f51',
  },
  previewText: {
    fontSize: 15,
    color: '#5e4f82',
    lineHeight: 22,
  },
  previewBookWrapper: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 20,
  },
  previewCover: {
    width: 130,
    borderRadius: 22,
    padding: 16,
    justifyContent: 'center',
    shadowOpacity: 0.2,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  previewCoverLabel: {
    color: '#fff',
    fontSize: 12,
    marginBottom: 10,
  },
  previewCoverTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  previewCoverSubtitle: {
    color: '#fff',
    fontSize: 13,
    opacity: 0.9,
  },
  previewPages: {
    flex: 1,
    justifyContent: 'space-between',
  },
  previewPage: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    backgroundColor: '#fefeff',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  previewPageHeading: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  previewPageText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#423f5e',
    marginBottom: 6,
  },
  previewPageNote: {
    fontSize: 13,
    color: '#7d6da9',
    lineHeight: 20,
  },
  previewBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  previewBadge: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  previewBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  previewAddButton: {
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  previewAddButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: '#4b2c83',
    marginBottom: 20,
    textAlign: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 18,
    color: '#4b2c83',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 18,
    marginBottom: 18,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 14,
    color: '#321f6f',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0d7f8',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    backgroundColor: '#faf7ff',
    marginBottom: 12,
  },
  multiline: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
  photoButton: {
    backgroundColor: '#8f6ae4',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 14,
  },
  photoButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
  datePickerButton: {
    justifyContent: 'center',
    minHeight: 52,
  },
  datePickerButtonText: {
    fontSize: 16,
    color: '#333',
  },
  datePlaceholder: {
    color: '#999',
  },
  addButton: {
    backgroundColor: '#4b2c83',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  previewImage: {
    width: '100%',
    height: 220,
    borderRadius: 16,
    marginBottom: 14,
  },
  emptyText: {
    color: '#7d6da9',
    fontSize: 15,
    lineHeight: 22,
  },
  entryCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#8f6ae4',
    paddingLeft: 14,
    paddingVertical: 14,
    marginBottom: 14,
    backgroundColor: '#f3efff',
    borderRadius: 14,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  thumbnailWrap: {
    width: 80,
    height: 80,
    marginRight: 12,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#ece8fb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbnail: {
    width: 80,
    height: 80,
    resizeMode: 'cover',
  },
  thumbnailPlaceholder: {
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbnailPlaceholderText: {
    color: '#7d6da9',
    fontSize: 12,
  },
  entryContent: {
    flex: 1,
    paddingRight: 8,
  },
  entryDate: {
    fontSize: 13,
    color: '#8f6ae4',
    marginBottom: 4,
  },
  entryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#321f6f',
    marginBottom: 4,
  },
  entryNote: {
    fontSize: 14,
    color: '#7d6da9',
    lineHeight: 18,
  },
  entryActionWrap: {
    width: 44,
    alignItems: 'flex-end',
  },
  moreButtonSmall: {
    backgroundColor: '#ebe6f8',
    borderRadius: 12,
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  moreButtonText: {
    fontSize: 18,
    color: '#8f6ae4',
    fontWeight: 'bold',
  },
  menuOverlay: {
    position: 'absolute',
    top: 36,
    right: 0,
    backgroundColor: '#fff',
    borderRadius: 8,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
    zIndex: 999,
  },
  menuItem: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    minWidth: 80,
  },
  menuItemText: {
    fontSize: 14,
    color: '#d32f2f',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteConfirmModal: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    minWidth: 280,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#321f6f',
    marginBottom: 8,
  },
  modalMessage: {
    fontSize: 15,
    color: '#7d6da9',
    marginBottom: 20,
    lineHeight: 20,
  },
  modalButtonGroup: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f0ecf8',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#321f6f',
  },
  confirmButton: {
    backgroundColor: '#d32f2f',
  },
  confirmButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
});
