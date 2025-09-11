# Development Guide - CheckYourMate Extension

## 🚀 Quick Start Development

- Node.js version: 22
- Since there are .nvmrc file, if you use `nvm` to handle your node environment you can just run `nvm use`
- Package Manager: pnpm (it is like yarn or npm): `npm i -g pnpm`

### Initial Setup
```bash
cd check-your-mate
pnpm install
pnpm dev
```

Load the extension:
1. **Chrome**: Go to `chrome://extensions/`, enable Developer mode, click "Load unpacked", select `build/chrome-mv3-dev`
2. **Firefox**: Go to `about:debugging`, click "This Firefox", click "Load Temporary Add-on", select any file in `build/firefox-mv2-dev`

### Development Workflow

#### Hot Reload Development
- **Chrome/Edge**: `pnpm dev` (default)
- **Firefox**: `pnpm dev:firefox`

Changes auto-refresh the extension. For content scripts, refresh the chess.com tab.

#### Testing Your Changes
```bash
# Run unit tests
pnpm test

# Type checking
pnpm type-check

# Code formatting
pnpm format

# Linting
pnpm lint
```

### Key Files to Understand

1. **`src/background.ts`** - Main service worker
   - Tracks chess.com usage time
   - Manages warnings and blocking
   - Handles alarms and storage

2. **`src/contents/index.ts`** - Chess.com integration
   - Detects chess games
   - Shows warning overlays
   - Implements blocking UI

3. **`src/popup.tsx`** - Extension popup
   - Quick status display
   - Usage statistics
   - Basic controls

4. **`src/options.tsx`** - Settings page
   - Time limit configuration
   - Partner mode settings
   - Anti-circumvention challenges

5. **`src/store/index.ts`** - State management
   - Zustand store with persistence
   - Chrome storage integration
   - Session tracking

## 🔧 Architecture Decisions

### Why Plasmo Framework?
- **TypeScript-first**: Better DX with strict typing
- **Hot reload**: Faster development iteration
- **Cross-browser**: Single codebase for all browsers
- **Modern tooling**: Vite-based builds, React support

### State Management Choice
**Zustand over Redux/Context**:
- Simpler API, less boilerplate
- Built-in persistence
- Easy testing
- Smaller bundle size

### Storage Strategy
```typescript
// Chrome Storage API with fallback
const storage = chrome.storage.local;

// Automatic sync across extension parts
const { usage, settings } = useCheckYourMateStore();
```

### Anti-Circumvention Philosophy
**Friction, not Force**:
- Typing challenges slow down impulsive changes
- Reflection paragraphs encourage self-awareness
- Cooldown periods allow emotions to settle
- Partner consent adds accountability

## 🧪 Testing Strategy

### Unit Tests (Vitest)
```bash
# Watch mode for development
pnpm test

# Coverage report
pnpm test:coverage

# UI mode for debugging
pnpm test:ui
```

**Key test files**:
- `src/lib/warnings.test.ts` - Warning message logic
- `src/lib/anti-circumvention.test.ts` - Friction mechanisms
- `src/store/index.test.ts` - State management

### E2E Tests (Playwright)
```bash
# Full browser automation testing
pnpm test:e2e
```

Tests real extension behavior in actual browsers.

### Manual Testing Checklist

#### Basic Functionality
- [ ] Extension installs without errors
- [ ] Popup shows current usage
- [ ] Options page opens and saves settings
- [ ] Chess.com detection works
- [ ] Warning messages appear at thresholds

#### Anti-Circumvention
- [ ] Typing challenge prevents copy-paste
- [ ] Reflection paragraphs require full typing
- [ ] Cooldown periods are enforced
- [ ] Partner mode restrictions work

#### Cross-Browser
- [ ] Chrome/Edge Manifest V3 compatibility
- [ ] Firefox Manifest V2 compatibility
- [ ] Storage sync works across browsers
- [ ] Content script injection succeeds

## 🎨 UI/UX Development

### Design System
- **Primary**: Chess-themed green (`#769656`)
- **Warning**: Progressive amber to red
- **Success**: Gentle green
- **Text**: Relationship-aware, humorous tone

### React Component Patterns
```tsx
// Compound component pattern for complex UI
<WarningDisplay>
  <WarningDisplay.Icon level={warningLevel} />
  <WarningDisplay.Message message={warningText} />
  <WarningDisplay.Actions onDismiss={handleDismiss} />
</WarningDisplay>

// Custom hooks for extension-specific logic
const { usage, warnings, updateLimits } = useCheckYourMateStore();
const { showTypingChallenge } = useAntiCircumvention();
```

### Responsive Design
- **Popup**: 400x600px optimal size
- **Options**: Full-page responsive design
- **Content overlays**: Chess.com-specific positioning

## 🚀 Production Build

### Building for Distribution
```bash
# Build all browser versions
pnpm build:all

# Or individually
pnpm build:chrome
pnpm build:firefox

# Package for store submission
pnpm package:all
```

### Browser Store Preparation

#### Chrome Web Store
1. Build: `pnpm build:chrome`
2. Zip: `build/chrome-mv3-prod/`
3. Upload to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole/)

#### Firefox Add-ons
1. Build: `pnpm build:firefox`
2. Zip: `build/firefox-mv2-prod/`
3. Upload to [Firefox Add-on Developer Hub](https://addons.mozilla.org/developers/)

#### Edge Add-ons
1. Use Chrome build: `build/chrome-mv3-prod/`
2. Upload to [Microsoft Edge Add-ons](https://partner.microsoft.com/dashboard/microsoftedge/)

## 🔍 Debugging Tips

### Chrome DevTools
```javascript
// Background script debugging
chrome://extensions/ → Details → Inspect views: Service worker

// Content script debugging  
F12 on chess.com → Sources → Content scripts → plasmo.ts

// Popup debugging
Right-click extension icon → Inspect popup
```

### Firefox Debugging
```javascript
// about:debugging → This Firefox → CheckYourMate → Inspect
// Console for background script logging
// Debugger for content script breakpoints
```

### Common Issues

#### "chrome is not defined"
```typescript
// Use webextension-polyfill
import browser from "webextension-polyfill";
const storage = browser.storage.local;
```

#### Content script not injecting
```typescript
// Check manifest permissions
"content_scripts": [{
  "matches": ["*://www.chess.com/*"],
  "js": ["contents/plasmo.js"]
}]
```

#### Storage not persisting
```typescript
// Ensure proper async handling
await chrome.storage.local.set({ key: value });
const result = await chrome.storage.local.get(['key']);
```

## 🤝 Contributing Guidelines

### Code Style
- **TypeScript**: Strict mode required
- **React**: Functional components with hooks
- **CSS**: Tailwind classes preferred
- **Naming**: Descriptive, relationship-aware

### Git Workflow
```bash
# Feature development
git checkout -b feature/partner-notifications
git commit -m "feat: add partner notification system"

# Bug fixes
git checkout -b fix/warning-display
git commit -m "fix: warning overlay positioning on mobile"
```

### Pull Request Checklist
- [ ] All tests passing (`pnpm test`)
- [ ] TypeScript compiles (`pnpm type-check`)
- [ ] Code formatted (`pnpm format`)
- [ ] Cross-browser tested
- [ ] Documentation updated
- [ ] Relationship psychology considered

### Psychology Review
For features affecting user behavior:
- [ ] **Empathetic**: Understanding, not judgmental
- [ ] **Effective**: Based on behavior science
- [ ] **Respectful**: Preserves user autonomy
- [ ] **Cultural**: Sensitive to diverse relationships

## 📚 Resources

### WebExtension APIs
- [Chrome Extensions](https://developer.chrome.com/docs/extensions/)
- [Firefox Add-ons](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions)
- [webextension-polyfill](https://github.com/mozilla/webextension-polyfill)

### Plasmo Framework
- [Plasmo Documentation](https://docs.plasmo.com/)
- [TypeScript Configuration](https://docs.plasmo.com/framework/customization/typescript)
- [Testing Guide](https://docs.plasmo.com/framework/workflows/testing)

### Psychology Resources
- [Behavioral Economics](https://www.behavioraleconomics.com/)
- [Digital Wellness](https://www.humanetech.com/)
- [Addiction Science](https://www.samhsa.gov/)

---

*Happy coding! Remember: we're building tools that help relationships thrive. 💕*
