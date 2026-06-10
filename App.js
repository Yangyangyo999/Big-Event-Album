import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, TextInput, Image, Alert, Platform, Modal } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'babyTimelineEntries';

const ALBUMS = [
  {
    id: 'minimalist',
    title: '简约风格',
    subtitle: '简洁大气、简洁明亮',
    accent: '#5a5a5a',
    background: '#f5f5f5',
    layoutType: 'minimalist',
  },
  {
    id: 'literary',
    title: '文艺风格',
    subtitle: '清新文艺、古色古韵',
    accent: '#9b8b7e',
    background: '#faf6f3',
    layoutType: 'literary',
  },
  {
    id: 'golden',
    title: '时尚金黄风',
    subtitle: '时尚气质、重点突出',
    accent: '#d4a574',
    background: '#fffbf0',
    layoutType: 'golden',
  },
  {
    id: 'cream',
    title: '淡奶油风',
    subtitle: '淡奶油色、温柔明朗',
    accent: '#e8c9b0',
    background: '#fffef9',
    layoutType: 'cream',
  },
  {
    id: 'retro',
    title: '复古相册风',
    subtitle: '复古典雅、怀旧质感',
    accent: '#6b4423',
    background: '#f2e8d8',
    layoutType: 'retro',
  },
  {
    id: 'natural',
    title: '清新自然风',
    subtitle: '清新自然、高级质感',
    accent: '#7a9b7f',
    background: '#f0f5f1',
    layoutType: 'natural',
  },
  {
    id: 'handmade',
    title: '创意手账风',
    subtitle: '手账风格、创意精致',
    accent: '#c97c5c',
    background: '#fff8f5',
    layoutType: 'handmade',
  },
  {
    id: 'fullscreen',
    title: '全屏浏览式',
    subtitle: '全屏浏览、大气展示',
    accent: '#2a2a2a',
    background: '#ffffff',
    layoutType: 'fullscreen',
  },
  {
    id: '3dflip',
    title: '3D翻书效果',
    subtitle: '3D翻页、灵动呈现',
    accent: '#8b7355',
    background: '#faf5ef',
    layoutType: '3dflip',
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
      if (!saved || saved.length === 0) {
        // 初始化样例条目，包含远程示意图片（用于本地预览）
        const sampleSeeds = ['a1','b2','c3','d4','e5','f6'];
        const sample = sampleSeeds.slice(0,6).map((s, i) => ({
          id: `sample_${i+1}`,
          title: `示例 ${i+1}`,
          note: '这是示意说明，用于预览相册布局。',
          date: new Date(Date.now() - (6 - i) * 86400000).toISOString().slice(0,10),
          imageUri: `https://picsum.photos/seed/${s}/800/600`,
        }));
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(sample));
        setEntries(sortEntriesByDate(sample));
      } else {
        setEntries(sortEntriesByDate(saved));
      }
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
    setOpenMenuEntryId((prev) => (prev === entryId ? null : entryId));
  }

  function handleMenuDelete(entryId) {
    setOpenMenuEntryId(null);
    setPendingDeleteEntryId(entryId);
    setShowDeleteModal(true);
  }

  async function confirmDeleteEntry() {
    if (!pendingDeleteEntryId) {
      setShowDeleteModal(false);
      return;
    }
    const updated = entries.filter((e) => e.id !== pendingDeleteEntryId);
    await saveEntries(updated);
    setPendingDeleteEntryId(null);
    setShowDeleteModal(false);
  }

  if (currentScreen === 'home') {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.homeContent}>
        <View style={styles.homeHeader}>
          <Text style={styles.homeTitle}>电子相册</Text>
          <Text style={styles.homeSubtitle}>挑选一个温馨相册样式，开启宝宝成长记录。</Text>
        </View>

        <View style={styles.albumList}>
          {ALBUMS.map((album, index) => (
            <TouchableOpacity key={album.id} style={[styles.albumListItem, { backgroundColor: '#fff' }]} onPress={() => openAlbumPreview(album.id)}>
              <View style={[styles.albumListImage, { backgroundColor: album.background }]}> 
                <View style={[styles.albumListImageInner, { backgroundColor: album.accent + '14', justifyContent: 'center', alignItems: 'center' }]}>
                  <Text style={[styles.albumListImageLabel, { color: album.accent }]}>{String(index + 1).padStart(2, '0')}</Text>
                </View>
              </View>

              <View style={styles.albumListInfo}>
                <View style={styles.albumListHeaderRow}>
                  <Text style={[styles.albumListTitle, { color: '#222' }]}>{album.title}</Text>
                </View>
                <Text style={styles.albumListSubtitle}>{album.subtitle}</Text>

                <View style={styles.albumThumbRow}>
                  {entries.slice(-3).map((e) => (
                    <View key={e.id} style={styles.albumThumbWrap}>
                      {e.imageUri ? (
                        <Image source={{ uri: e.imageUri }} style={styles.albumThumb} />
                      ) : (
                        <View style={[styles.albumThumb, { backgroundColor: '#eee', justifyContent: 'center', alignItems: 'center' }]}>
                          <Text style={{ color: '#999', fontSize: 10 }}>无图</Text>
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    );
  }
  if (currentScreen === 'preview') {
    const album = ALBUMS.find((item) => item.id === selectedAlbum) || ALBUMS[0];
    
    // 按日期排序的条目
    const albumEntries = sortEntriesByDate(entries);
    
    // 根据样式决定每页显示的照片数量
    const photosPerPage = {
      minimalist: 1,
      literary: 2,
      golden: 1,
      cream: 3,
      retro: 2,
      natural: 3,
      handmade: 2,
      fullscreen: 1,
      '3dflip': 2,
    }[album.layoutType] || 2;

    // 分页逻辑：将照片分成多个页面
    const pages = [];
    for (let i = 0; i < albumEntries.length; i += photosPerPage) {
      pages.push(albumEntries.slice(i, i + photosPerPage));
    }

    return (
      <View style={styles.container}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={goHome} style={styles.backButton}>
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.heading}>{album.title}</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView contentContainerStyle={styles.previewContent}>
          <View style={[styles.previewCard, { backgroundColor: album.background }]}>
            {/* 相册封面 */}
            <View style={styles.previewBookWrapper}>
              <View style={[styles.previewCover, { backgroundColor: album.accent, shadowColor: album.accent }]}>
                <Text style={styles.previewCoverLabel}>相册</Text>
                <Text style={styles.previewCoverTitle}>{album.title}</Text>
                <Text style={styles.previewCoverSubtitle}>宝宝成长</Text>
              </View>
              
              {/* 相册内容页 */}
              <View style={styles.previewPagesContainer}>
                {albumEntries.length === 0 ? (
                  <View style={[styles.previewPage, { backgroundColor: '#fff', borderColor: album.accent + '22', borderWidth: 1 }]}>
                    <Text style={[styles.previewPageHeading, { color: album.accent }]}>暂无照片</Text>
                    <Text style={styles.previewPageText}>点击"新增记录"添加宝宝照片</Text>
                  </View>
                ) : (
                  pages.map((page, pageIndex) => (
                    <View key={pageIndex} style={[styles.previewPage, { backgroundColor: '#fff', borderColor: album.accent + '22', borderWidth: 1 }]}>
                      <Text style={[styles.previewPageNumber, { color: album.accent }]}>
                        第 {pageIndex + 1} 页
                      </Text>
                      
                      <View style={[styles[`previewPageLayout_${photosPerPage}`], { marginTop: 12 }]}>
                        {page.map((entry) => (
                          <View key={entry.id} style={styles.photoItem}>
                            {entry.imageUri ? (
                              <Image source={{ uri: entry.imageUri }} style={styles.photoItemImage} />
                            ) : (
                              <View style={styles.photoItemPlaceholder}>
                                <Text style={styles.photoItemPlaceholderText}>无图</Text>
                              </View>
                            )}
                            <Text style={[styles.photoItemTitle, { color: album.accent }]} numberOfLines={1}>
                              {entry.title}
                            </Text>
                            <Text style={styles.photoItemDate}>{entry.date}</Text>
                            {entry.note && (
                              <Text style={styles.photoItemNote} numberOfLines={2}>{entry.note}</Text>
                            )}
                          </View>
                        ))}
                      </View>
                    </View>
                  ))
                )}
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
  homeContent: {
    padding: 0,
    paddingBottom: 40,
  },
  homeHeader: {
    backgroundColor: '#f7f4ff',
    paddingHorizontal: 20,
    paddingVertical: 24,
    paddingTop: 32,
  },
  homeTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#4b2c83',
    marginBottom: 8,
  },
  homeSubtitle: {
    color: '#7d6da9',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 0,
  },
  albumGridContainer: {
    padding: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  albumGridItem: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1.5,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  albumGridPreview: {
    width: '100%',
    height: '40%',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  albumGridNumber: {
    fontSize: 28,
    fontWeight: '900',
  },
  albumGridInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  albumGridTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 3,
  },
  albumGridSubtitle: {
    fontSize: 9,
    color: '#999',
    lineHeight: 12,
  },
  albumGridPlayButton: {
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 8,
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  albumGridPlayIcon: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  previewContent: {
    padding: 20,
    paddingBottom: 40,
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
  previewPagesContainer: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 12,
  },
  previewPage: {
    borderRadius: 12,
    padding: 14,
    backgroundColor: '#fefeff',
  },
  previewPageNumber: {
    fontSize: 13,
    fontWeight: '700',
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
  previewPageLayout_1: {
    flexDirection: 'column',
    gap: 12,
  },
  previewPageLayout_2: {
    flexDirection: 'row',
    gap: 12,
  },
  previewPageLayout_3: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photoItem: {
    flex: 1,
  },
  photoItemImage: {
    width: '100%',
    height: 80,
    borderRadius: 8,
    marginBottom: 6,
    resizeMode: 'cover',
  },
  photoItemPlaceholder: {
    width: '100%',
    height: 80,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  photoItemPlaceholderText: {
    color: '#999',
    fontSize: 12,
  },
  photoItemTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  photoItemDate: {
    fontSize: 11,
    color: '#999',
    marginBottom: 3,
  },
  photoItemNote: {
    fontSize: 10,
    color: '#ccc',
    lineHeight: 13,
  },
  /* new home list styles */
  albumList: {
    paddingHorizontal: 12,
    paddingBottom: 40,
  },
  albumListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginVertical: 8,
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  albumListImage: {
    width: '42%',
    height: 120,
    borderRadius: 10,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  albumListImageInner: {
    width: '92%',
    height: '86%',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  albumListImageLabel: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  albumListInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  albumListHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  albumListIndex: {
    fontSize: 14,
    fontWeight: '900',
    marginRight: 8,
  },
  albumListTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  albumListSubtitle: {
    color: '#7d6da9',
    fontSize: 13,
    marginBottom: 10,
  },
  albumThumbRow: {
    flexDirection: 'row',
    gap: 8,
  },
  albumThumbWrap: {
    width: 48,
    height: 48,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#fafafa',
  },
  albumThumb: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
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
    paddingHorizontal: 20,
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
