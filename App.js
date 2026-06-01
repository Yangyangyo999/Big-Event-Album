import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, TextInput, Image, Alert, Platform, Modal } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'babyTimelineEntries';

export default function App() {
  const [entries, setEntries] = useState([]);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [imageUri, setImageUri] = useState(null);
  const [openMenuEntryId, setOpenMenuEntryId] = useState(null);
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

  function parseDateForSort(dateText) {
    if (typeof dateText !== 'string') {
      return NaN;
    }

    const patterns = [
      /^(\d{4})-(\d{1,2})-(\d{1,2})$/,
      /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/,
      /^(\d{4})年(\d{1,2})月(\d{1,2})日$/,
      /^(\d{4})(\d{2})(\d{2})$/,
    ];

    for (const pattern of patterns) {
      const match = dateText.match(pattern);
      if (match) {
        const [, year, month, day] = match;
        return new Date(Number(year), Number(month) - 1, Number(day)).getTime();
      }
    }

    const parsed = Date.parse(dateText);
    return isNaN(parsed) ? NaN : parsed;
  }

  function sortEntriesByDate(entriesToSort) {
    return [...entriesToSort].sort((a, b) => {
      const timeA = parseDateForSort(a.date);
      const timeB = parseDateForSort(b.date);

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

  async function deleteEntry(entryId) {
    const updated = entries.filter((item) => item.id !== entryId);
    await saveEntries(updated);
  }

  function toggleMenu(entryId) {
    setOpenMenuEntryId((current) => (current === entryId ? null : entryId));
  }

  function handleMenuDelete(entryId) {
    setOpenMenuEntryId(null);
    setPendingDeleteEntryId(entryId);
  }

  function closeDeleteConfirm() {
    setPendingDeleteEntryId(null);
  }

  function confirmDeleteEntry() {
    if (!pendingDeleteEntryId) {
      return;
    }
    deleteEntry(pendingDeleteEntryId);
    setPendingDeleteEntryId(null);
  }

  function formatEntryDate(dateText) {
    const time = parseDateForSort(dateText);
    if (isNaN(time)) {
      return dateText;
    }
    const dateObj = new Date(time);
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}年${month}月${day}日`;
  }

  function formatDateValue(dateValue) {
    const dateString = dateValue instanceof Date ? dateValue.toISOString().slice(0, 10) : String(dateValue);
    return formatEntryDate(dateString);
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

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>宝宝成长timeline</Text>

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
            <View key={entry.id} style={styles.entryCard}>
              <View style={styles.entryHeader}>
                <View>
                  <Text style={styles.entryDate}>{formatEntryDate(entry.date)}</Text>
                  <Text style={styles.entryTitle}>{entry.title}</Text>
                </View>
                <View style={styles.entryActions}>
                  <TouchableOpacity style={styles.moreButton} onPress={() => toggleMenu(entry.id)}>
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
              {entry.imageUri ? <Image source={{ uri: entry.imageUri }} style={styles.entryImage} /> : null}
              {entry.note ? <Text style={styles.entryNote}>{entry.note}</Text> : null}
            </View>
          ))
        )}
        <Modal visible={pendingDeleteEntryId !== null} transparent animationType="fade" onRequestClose={closeDeleteConfirm}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>删除确认</Text>
              <Text style={styles.modalMessage}>确定要删除这条成长记录吗？</Text>
              <View style={styles.modalActions}>
                <TouchableOpacity style={[styles.modalButton, styles.modalCancelButton]} onPress={closeDeleteConfirm}>
                  <Text style={styles.modalCancelText}>取消</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalButton, styles.modalDeleteButton]} onPress={confirmDeleteEntry}>
                  <Text style={styles.modalDeleteText}>删除</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </ScrollView>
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
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: '#4b2c83',
    marginBottom: 20,
    textAlign: 'center',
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
  moreButton: {
    backgroundColor: '#ebe6f8',
    borderRadius: 16,
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  moreButtonText: {
    fontSize: 20,
    color: '#4b2c83',
    fontWeight: '700',
  },
  deleteButton: {
    backgroundColor: '#f25454',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignSelf: 'flex-start',
  },
  deleteButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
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
    overflow: 'visible',
  },
  entryHeader: {
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    position: 'relative',
    zIndex: 99,
  },
  entryActions: {
    alignItems: 'flex-end',
    position: 'relative',
    zIndex: 99,
  },
  menuOverlay: {
    position: 'absolute',
    top: 42,
    right: 0,
    width: 110,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e0d7f8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 16,
    zIndex: 999,
  },
  menuItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  menuItemText: {
    color: '#d9382c',
    fontSize: 15,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    zIndex: 1000,
  },
  modalContent: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#321f6f',
    marginBottom: 10,
  },
  modalMessage: {
    fontSize: 15,
    color: '#4b4274',
    marginBottom: 22,
    lineHeight: 22,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    flex: 1,
    alignItems: 'center',
  },
  modalCancelButton: {
    backgroundColor: '#f3efff',
    marginRight: 10,
  },
  modalDeleteButton: {
    backgroundColor: '#d9382c',
  },
  modalCancelText: {
    color: '#4b4274',
    fontSize: 15,
    fontWeight: '700',
  },
  modalDeleteText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  entryDate: {
    fontSize: 13,
    color: '#6d5aa5',
    marginBottom: 4,
  },
  entryTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#321f6f',
  },
  entryImage: {
    width: '100%',
    height: 180,
    borderRadius: 14,
    marginBottom: 10,
  },
  entryNote: {
    color: '#4b4274',
    fontSize: 15,
    lineHeight: 22,
  },
});
