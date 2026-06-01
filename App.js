import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, TextInput, Image, Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'babyTimelineEntries';

export default function App() {
  const [entries, setEntries] = useState([]);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState('');
  const [imageUri, setImageUri] = useState(null);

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

  async function loadEntries() {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const saved = raw ? JSON.parse(raw) : [];
      setEntries(saved);
    } catch (error) {
      console.error('加载记录失败', error);
    }
  }

  async function saveEntries(newEntries) {
    setEntries(newEntries);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newEntries));
    } catch (error) {
      console.error('保存记录失败', error);
    }
  }

  function resetForm() {
    setTitle('');
    setNote('');
    setDate('');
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

    const updated = [newEntry, ...entries];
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

        <TextInput
          style={styles.input}
          placeholder="日期（例如 2026-06-01）"
          value={date}
          onChangeText={setDate}
        />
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
                <Text style={styles.entryDate}>{entry.date}</Text>
                <Text style={styles.entryTitle}>{entry.title}</Text>
              </View>
              {entry.imageUri ? <Image source={{ uri: entry.imageUri }} style={styles.entryImage} /> : null}
              {entry.note ? <Text style={styles.entryNote}>{entry.note}</Text> : null}
            </View>
          ))
        )}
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
  entryHeader: {
    marginBottom: 10,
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
