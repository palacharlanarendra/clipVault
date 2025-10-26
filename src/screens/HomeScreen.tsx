import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Alert,
  RefreshControl,
} from 'react-native';
import {
  Text,
  Searchbar,
  FAB,
  Card,
  IconButton,
  Chip,
  Portal,
  Dialog,
  TextInput,
  Button,
  useTheme,
  Snackbar,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useClipStore } from '../store/clipStore';
import { clipboardService } from '../services/clipboardService';
import { ClipItem } from '../types';

export default function HomeScreen() {
  const theme = useTheme();
  const {
    clips,
    searchQuery,
    selectedCategory,
    setSearchQuery,
    setSelectedCategory,
    addClip,
    deleteClip,
    togglePin,
    updateClip,
    settings,
    updateSettings,
  } = useClipStore();

  const [refreshing, setRefreshing] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newClipText, setNewClipText] = useState('');
  const [newClipCategory, setNewClipCategory] = useState('');
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  // Dark mode toggle handler
  const handleToggleDarkMode = () => {
    updateSettings({ darkMode: !settings.darkMode });
  };

  // Start clipboard monitoring when component mounts
  useEffect(() => {
    clipboardService.startMonitoring();
    return () => {
      clipboardService.stopMonitoring();
    };
  }, []);

  // Filter clips based on search query and category
  const filteredClips = clips.filter(clip => {
    const matchesSearch = clip.text.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !selectedCategory || clip.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Sort clips: pinned first, then by timestamp
  const sortedClips = [...filteredClips].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return b.timestamp - a.timestamp;
  });

  // Get unique categories
  const categories = Array.from(new Set(clips.map(clip => clip.category).filter((category): category is string => Boolean(category))));

  const handleCopyToClipboard = async (text: string) => {
    try {
      await clipboardService.copyToClipboard(text);
      setSnackbarMessage('Copied to clipboard!');
      setSnackbarVisible(true);
    } catch (error) {
      Alert.alert('Error', 'Failed to copy to clipboard');
    }
  };

  const handleDeleteClip = async (clip: ClipItem) => {
    Alert.alert(
      'Delete Clip',
      'Are you sure you want to delete this clip?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteClip(clip.id) },
      ]
    );
  };

  const handleAddClip = () => {
    if (newClipText.trim()) {
      const category = newClipCategory.trim();
      // Only pass category if it's not empty
      addClip(newClipText.trim(), category || undefined);
      setNewClipText('');
      setNewClipCategory('');
      setShowAddDialog(false);
      setSnackbarMessage('Clip added successfully!');
      setSnackbarVisible(true);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    // Simulate refresh delay
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      const minutes = Math.floor(diffInHours * 60);
      return `${minutes}m ago`;
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}h ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const renderClipItem = ({ item }: { item: ClipItem }) => (
    <Card style={[styles.clipCard, { backgroundColor: theme.colors.surface }]} mode="outlined">
      <Card.Content>
        <View style={styles.clipHeader}>
          <View style={styles.clipInfo}>
            {item.category && item.category.trim() && (
              <Chip
                mode="outlined"
                compact
                style={[styles.categoryChip, { backgroundColor: theme.colors.primaryContainer }]}
                textStyle={[styles.categoryText, { color: theme.colors.onPrimaryContainer }]}
              >
                {item.category}
              </Chip>
            )}
            <Text variant="bodySmall" style={{ color: theme.colors.outline }}>
              {formatTimestamp(item.timestamp)}
            </Text>
          </View>
          <View style={styles.clipActions}>
            <IconButton
              icon={item.pinned ? 'pin' : 'pin-outline'}
              size={20}
              iconColor={item.pinned ? theme.colors.primary : theme.colors.outline}
              onPress={() => togglePin(item.id)}
            />
            <IconButton
              icon="content-copy"
              size={20}
              iconColor={theme.colors.outline}
              onPress={() => handleCopyToClipboard(item.text)}
            />
            <IconButton
              icon="delete-outline"
              size={20}
              iconColor={theme.colors.error}
              onPress={() => handleDeleteClip(item)}
            />
          </View>
        </View>
        <Text
          variant="bodyMedium"
          style={[styles.clipText, { color: theme.colors.onSurface }]}
          numberOfLines={3}
        >
          {item.text}
        </Text>
      </Card.Content>
    </Card>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text variant="headlineSmall" style={[styles.emptyTitle, { color: theme.colors.outline }]}>
        📋
      </Text>
      <Text variant="titleMedium" style={[styles.emptyTitle, { color: theme.colors.outline }]}>
        No clips yet
      </Text>
      <Text variant="bodyMedium" style={[styles.emptySubtitle, { color: theme.colors.outline }]}>
        Copy some text or add clips manually to get started
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text variant="headlineMedium" style={[styles.title, { color: theme.colors.primary }]}>
            ClipVault
          </Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.outline }}>
            {clips.length} clips saved
          </Text>
        </View>
        <IconButton
          icon={settings.darkMode ? "weather-sunny" : "weather-night"}
          size={24}
          onPress={handleToggleDarkMode}
          iconColor={theme.colors.outline}
        />
      </View>

      {/* Search Bar */}
      <Searchbar
        placeholder="Search clips..."
        onChangeText={setSearchQuery}
        value={searchQuery}
        style={styles.searchBar}
      />

      {/* Category Filter */}
      {categories.length > 0 && (
        <View style={styles.categoryContainer}>
          <Chip
            mode={selectedCategory === null ? 'flat' : 'outlined'}
            selected={selectedCategory === null}
            onPress={() => setSelectedCategory(null)}
            style={styles.categoryFilter}
          >
            All
          </Chip>
          {categories.map(category => (
            <Chip
              key={category}
              mode={selectedCategory === category ? 'flat' : 'outlined'}
              selected={selectedCategory === category}
              onPress={() => setSelectedCategory(category)}
              style={styles.categoryFilter}
            >
              {category}
            </Chip>
          ))}
        </View>
      )}

      {/* Clips List */}
      <FlatList
        data={sortedClips}
        renderItem={renderClipItem}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={renderEmptyState}
      />

      {/* Floating Action Button */}
      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={() => setShowAddDialog(true)}
      />

      {/* Add Clip Dialog */}
      <Portal>
        <Dialog visible={showAddDialog} onDismiss={() => setShowAddDialog(false)}>
          <Dialog.Title>Add New Clip</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Clip Text"
              value={newClipText}
              onChangeText={setNewClipText}
              multiline
              numberOfLines={4}
              style={styles.textInput}
            />
            <TextInput
              label="Category (optional)"
              value={newClipCategory}
              onChangeText={setNewClipCategory}
              style={styles.textInput}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowAddDialog(false)}>Cancel</Button>
            <Button onPress={handleAddClip} disabled={!newClipText.trim()}>
              Add
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Snackbar */}
      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={2000}
      >
        {snackbarMessage}
      </Snackbar>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  headerContent: {
    flex: 1,
  },
  title: {
    fontWeight: 'bold',
  },
  searchBar: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  categoryContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  categoryFilter: {
    marginRight: 8,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingBottom: 80,
  },
  clipCard: {
    marginBottom: 12,
  },
  clipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  clipInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clipActions: {
    flexDirection: 'row',
  },
  categoryChip: {
    height: 28,
    marginRight: 8,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '500',
  },
  clipText: {
    lineHeight: 20,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtitle: {
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 60,
  },
  textInput: {
    marginBottom: 16,
  },
});