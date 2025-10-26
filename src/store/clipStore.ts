import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ClipVaultStore, ClipItem, AppSettings } from '../types';

const defaultSettings: AppSettings = {
  darkMode: false,
  encryptionEnabled: false,
  isFirstLaunch: true,
};

export const useClipStore = create<ClipVaultStore>()(
  persist(
    (set, get) => ({
      clips: [],
      settings: defaultSettings,
      searchQuery: '',
      selectedCategory: null,

      addClip: (text: string, category?: string) => {
        const clips = get().clips;
        
        // Check if clip already exists
        const existingClip = clips.find(clip => clip.text === text);
        if (existingClip) return;

        const newClip: ClipItem = {
          id: Date.now().toString(),
          text,
          timestamp: Date.now(),
          pinned: false,
          category,
        };

        // Keep only 50 clips, remove oldest non-pinned clips first
        let updatedClips = [newClip, ...clips];
        if (updatedClips.length > 50) {
          const pinnedClips = updatedClips.filter(clip => clip.pinned);
          const unpinnedClips = updatedClips.filter(clip => !clip.pinned);
          
          // Keep all pinned clips and newest unpinned clips
          const maxUnpinned = 50 - pinnedClips.length;
          updatedClips = [...pinnedClips, ...unpinnedClips.slice(0, maxUnpinned)];
        }

        set({ clips: updatedClips });
      },

      deleteClip: (id: string) => {
        set(state => ({
          clips: state.clips.filter(clip => clip.id !== id)
        }));
      },

      togglePin: (id: string) => {
        set(state => ({
          clips: state.clips.map(clip =>
            clip.id === id ? { ...clip, pinned: !clip.pinned } : clip
          )
        }));
      },

      updateClip: (id: string, updates: Partial<ClipItem>) => {
        set(state => ({
          clips: state.clips.map(clip =>
            clip.id === id ? { ...clip, ...updates } : clip
          )
        }));
      },

      clearAllClips: () => {
        set({ clips: [] });
      },

      setSearchQuery: (query: string) => {
        set({ searchQuery: query });
      },

      setSelectedCategory: (category: string | null) => {
        set({ selectedCategory: category });
      },

      updateSettings: (newSettings: Partial<AppSettings>) => {
        set(state => ({
          settings: { ...state.settings, ...newSettings }
        }));
      },

      exportData: async () => {
        const { clips, settings } = get();
        return JSON.stringify({ clips, settings }, null, 2);
      },

      importData: async (data: string) => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.clips && Array.isArray(parsed.clips)) {
            set({
              clips: parsed.clips,
              settings: { ...defaultSettings, ...parsed.settings }
            });
          }
        } catch (error) {
          throw new Error('Invalid data format');
        }
      },
    }),
    {
      name: 'clipvault-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);