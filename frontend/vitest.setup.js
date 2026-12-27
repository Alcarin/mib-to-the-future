import { vi } from 'vitest';
import { config } from '@vue/test-utils';
import UiIcon from './src/components/ui/UiIcon.vue';

config.global.components = {
  ...config.global.components,
  UiIcon,
};

// In-memory localStorage fallback (Node 26 shadows jsdom's localStorage without --localstorage-file)
const needsStoragePolyfill =
  typeof globalThis.localStorage === 'undefined' ||
  typeof globalThis.localStorage?.getItem !== 'function';

if (needsStoragePolyfill) {
  class MemoryStorage {
    constructor() {
      this._store = new Map();
    }
    getItem(key) {
      return this._store.has(String(key)) ? this._store.get(String(key)) : null;
    }
    setItem(key, value) {
      this._store.set(String(key), String(value));
    }
    removeItem(key) {
      this._store.delete(String(key));
    }
    clear() {
      this._store.clear();
    }
    key(index) {
      return Array.from(this._store.keys())[index] ?? null;
    }
    get length() {
      return this._store.size;
    }
  }
  const storage = new MemoryStorage();
  Object.defineProperty(globalThis, 'localStorage', {
    value: storage,
    configurable: true,
    writable: true,
  });
  if (typeof window !== 'undefined') {
    Object.defineProperty(window, 'localStorage', {
      value: storage,
      configurable: true,
      writable: true,
    });
  }
}

// Mock for HTMLElement.attachInternals used by Material Web Components (jsdom 25 lacks setFormValue)
if (typeof HTMLElement !== 'undefined') {
  HTMLElement.prototype.attachInternals = vi.fn(() => ({
    setFormValue: vi.fn(),
    setValidity: vi.fn(),
    checkValidity: vi.fn(() => true),
    reportValidity: vi.fn(() => true),
    states: new Set(),
  }));
}

// Mock for the Wails backend bridge
global.window.go = {
  app: {
    App: {
      ListMIBModules: vi.fn(),
      GetMIBStats: vi.fn(),
      LoadMIBFile: vi.fn(),
      DeleteMIBModule: vi.fn(),
      GetMIBModuleDetails: vi.fn(),
      GetMIBTree: vi.fn(),
      SNMPGet: vi.fn(),
      SNMPGetNext: vi.fn(),
      SNMPWalk: vi.fn(),
      SNMPGetBulk: vi.fn(),
      SNMPSet: vi.fn(),
      GetMIBNode: vi.fn(),
      ListHosts: vi.fn(),
      DeleteHost: vi.fn(),
      SaveCSVFile: vi.fn(),
      AddBookmark: vi.fn(),
      CreateBookmarkFolder: vi.fn(),
      DeleteBookmarkFolder: vi.fn(),
      MoveBookmark: vi.fn(),
      MoveBookmarkFolder: vi.fn(),
      RemoveBookmark: vi.fn(),
      RenameBookmarkFolder: vi.fn(),
    },
  },
};
