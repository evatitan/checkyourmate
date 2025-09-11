// Test setup for CheckYourMate
import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock chrome APIs for testing
const mockChrome = {
  runtime: {
    sendMessage: vi.fn(),
    onMessage: {
      addListener: vi.fn()
    },
    openOptionsPage: vi.fn()
  },
  storage: {
    local: {
      get: vi.fn(),
      set: vi.fn(),
      remove: vi.fn()
    },
    onChanged: {
      addListener: vi.fn()
    }
  },
  tabs: {
    onActivated: {
      addListener: vi.fn()
    },
    onUpdated: {
      addListener: vi.fn()
    },
    onRemoved: {
      addListener: vi.fn()
    },
    get: vi.fn(),
    sendMessage: vi.fn()
  },
  alarms: {
    create: vi.fn(),
    clear: vi.fn(),
    onAlarm: {
      addListener: vi.fn()
    }
  },
  scripting: {
    executeScript: vi.fn()
  }
};

// @ts-ignore
global.chrome = mockChrome;
// @ts-ignore
global.browser = mockChrome;
