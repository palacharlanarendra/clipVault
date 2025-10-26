import * as ExpoClipboard from 'expo-clipboard';
import { Platform } from 'react-native';
import { useClipStore } from '../store/clipStore';

// Conditional imports for native platforms only
let BackgroundTask: any = null;
let TaskManager: any = null;

if (Platform.OS !== 'web') {
  try {
    BackgroundTask = require('expo-background-task');
    TaskManager = require('expo-task-manager');
  } catch (error) {
    console.warn('Background task modules not available:', error);
  }
}

const BACKGROUND_CLIPBOARD_TASK = 'background-clipboard-task';

// Define the background task for clipboard monitoring (native platforms only)
if (Platform.OS !== 'web' && TaskManager && BackgroundTask) {
  TaskManager.defineTask(BACKGROUND_CLIPBOARD_TASK, async () => {
    try {
      console.log('Background clipboard task running...');
      
      // Get current clipboard content
      const clipboardContent = await ExpoClipboard.getStringAsync();

      if (clipboardContent && clipboardContent.trim() !== '') {
        // Get the current state from the store
        const { clips, addClip } = useClipStore.getState();
        
        // Check if this content already exists
        const existingClip = clips.find(clip => clip.text === clipboardContent.trim());
        if (!existingClip) {
          addClip(clipboardContent.trim());
          console.log('New clipboard content saved from background:', clipboardContent.substring(0, 50) + '...');
        }
      }

      return BackgroundTask.BackgroundTaskResult.Success;
    } catch (error) {
      console.error('Background clipboard task error:', error);
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

// Web-compatible clipboard implementation
class WebClipboard {
  async getString(): Promise<string> {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.readText) {
      try {
        return await navigator.clipboard.readText();
      } catch (error) {
        console.warn('Clipboard read permission denied or not available');
        return '';
      }
    }
    return '';
  }

  async setString(text: string): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
      } catch (error) {
        console.warn('Clipboard write permission denied or not available');
        // Fallback to creating a temporary textarea for copying
        this.fallbackCopy(text);
      }
    } else {
      this.fallbackCopy(text);
    }
  }

  private fallbackCopy(text: string): void {
    if (typeof document !== 'undefined') {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
      } catch (error) {
        console.warn('Fallback copy failed');
      }
      document.body.removeChild(textarea);
    }
  }
}

// Use expo-clipboard for native platforms, web implementation for web
const Clipboard = Platform.OS === 'web' ? new WebClipboard() : ExpoClipboard;

class ClipboardService {
  private intervalId: NodeJS.Timeout | null = null;
  private lastClipboardContent: string = '';
  private isMonitoring: boolean = false;
  private backgroundTaskRegistered: boolean = false;

  async startMonitoring(): Promise<void> {
    if (this.isMonitoring) {
      console.log('Clipboard monitoring is already active');
      return;
    }

    console.log('Starting clipboard monitoring...');
    this.isMonitoring = true;

    // Start foreground monitoring (when app is active)
    this.startForegroundMonitoring();

    // Register background task for native platforms
    if (Platform.OS !== 'web') {
      await this.registerBackgroundTask();
    }
  }

  private startForegroundMonitoring(): void {
    // Poll clipboard every 2 seconds when app is in foreground
    this.intervalId = setInterval(async () => {
      try {
        const currentContent = await this.getCurrentClipboard();
        
        if (currentContent && 
            currentContent.trim() !== '' && 
            currentContent !== this.lastClipboardContent) {
          
          const { addClip } = useClipStore.getState();
          addClip(currentContent.trim());
          this.lastClipboardContent = currentContent;
          console.log('New clipboard content detected:', currentContent.substring(0, 50) + '...');
        }
      } catch (error) {
        console.error('Error monitoring clipboard:', error);
      }
    }, 2000);
  }

  private async registerBackgroundTask(): Promise<void> {
    // Skip background task registration on web platform
    if (Platform.OS === 'web' || !BackgroundTask || !TaskManager) {
      console.log('Background tasks not supported on this platform');
      return;
    }

    try {
      if (this.backgroundTaskRegistered) {
        console.log('Background task already registered');
        return;
      }

      // Check if background tasks are supported
      const status = await BackgroundTask.getStatusAsync();
      if (status !== BackgroundTask.BackgroundTaskStatus.Available) {
        console.warn('Background tasks are not available on this device');
        return;
      }

      // Register the background task
      await BackgroundTask.registerTaskAsync(BACKGROUND_CLIPBOARD_TASK, {
        minimumInterval: 15, // 15 minutes minimum interval
      });

      this.backgroundTaskRegistered = true;
      console.log('Background clipboard task registered successfully');
    } catch (error) {
      console.error('Failed to register background task:', error);
    }
  }

  async stopMonitoring(): Promise<void> {
    if (!this.isMonitoring) {
      console.log('Clipboard monitoring is not active');
      return;
    }

    console.log('Stopping clipboard monitoring...');
    this.isMonitoring = false;

    // Stop foreground monitoring
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    // Unregister background task
    if (this.backgroundTaskRegistered && Platform.OS !== 'web' && BackgroundTask) {
      try {
        await BackgroundTask.unregisterTaskAsync(BACKGROUND_CLIPBOARD_TASK);
        this.backgroundTaskRegistered = false;
        console.log('Background clipboard task unregistered');
      } catch (error) {
        console.error('Failed to unregister background task:', error);
      }
    }
  }

  async copyToClipboard(text: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        await (Clipboard as WebClipboard).setString(text);
      } else {
        await (Clipboard as typeof ExpoClipboard).setStringAsync(text);
      }
      this.lastClipboardContent = text;
      console.log('Text copied to clipboard');
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      throw error;
    }
  }

  async getCurrentClipboard(): Promise<string> {
    try {
      if (Platform.OS === 'web') {
        return await (Clipboard as WebClipboard).getString();
      } else {
        return await (Clipboard as typeof ExpoClipboard).getStringAsync();
      }
    } catch (error) {
      console.error('Failed to get clipboard content:', error);
      return '';
    }
  }

  isCurrentlyMonitoring(): boolean {
    return this.isMonitoring;
  }

  isBackgroundTaskRegistered(): boolean {
    return this.backgroundTaskRegistered;
  }
}

export const clipboardService = new ClipboardService();