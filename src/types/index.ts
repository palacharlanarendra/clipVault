export interface ClipItem {
  id: string;
  text: string;
  timestamp: number;
  pinned: boolean;
  category?: string;
}

export interface AppSettings {
  darkMode: boolean;
  encryptionEnabled: boolean;
  isFirstLaunch: boolean;
}

export interface ClipVaultState {
  clips: ClipItem[];
  settings: AppSettings;
  searchQuery: string;
  selectedCategory: string | null;
}

export interface ClipVaultActions {
  addClip: (text: string, category?: string) => void;
  deleteClip: (id: string) => void;
  togglePin: (id: string) => void;
  updateClip: (id: string, updates: Partial<ClipItem>) => void;
  clearAllClips: () => void;
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (category: string | null) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
  exportData: () => Promise<string>;
  importData: (data: string) => Promise<void>;
}

export type ClipVaultStore = ClipVaultState & ClipVaultActions;