# ♟️💕 CheckYourMate - Relationship-First Chess Time Management

> **A gentle hand brake for chess addiction that actually works**

CheckYourMate is a browser extension created by someone who lived through chess addiction affecting a relationship. Instead of forced blocking or judgmental restrictions, it uses **empathy, humor, and partnership** to help chess players maintain healthy balance.

## 🎯 The Real Story

A junior programmer from China (living in Europe) created this extension to help her chess-addicted boyfriend control his chess.com usage. Their relationship was nearly "checkmated" by his addiction - hours daily on chess.com despite not improving much.

**The Solution**: Instead of complaining, she coded CheckYourMate - a "gentle hand brake" extension that works through **consent and partnership**, not forced blocking.

## ✨ Key Features

### 🤝 Relationship-Aware Design
- **Partner Mode**: Optional sharing of usage stats with accountability partner
- **Gentle Warnings**: Relationship-focused messages that actually resonate
- **Cultural Sensitivity**: Works for international couples, cross-cultural relationships
- **Consent-Based**: Everything is opt-in, respects user autonomy

### 🧠 Smart Psychology
- **Progressive Warnings**: From humor to heartfelt relationship reminders
- **Authentic Messages**: "You spend more time than Magnus but rating is not same 🤡"
- **Context-Aware**: Different messages for night, weekend, consecutive days
- **Anti-Circumvention**: Healthy friction prevents impulsive limit changes

### 🛡️ Effective But Respectful
- **Reflection Paragraphs**: Must type thoughtful text to change limits
- **Cooling-off Periods**: 24-48 hour delays for repeated changes
- **Hard Blocking**: Optional strict enforcement after limits exceeded
- **Grace Periods**: 5-minute buffer to finish games gracefully

### 🔒 Privacy-First
- **Local Storage Only**: No external data collection
- **Cross-Browser**: Single codebase for Chrome/Firefox/Edge/Opera
- **Open Source**: Full transparency, community-driven

## 🚀 Quick Start

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Build for production
pnpm build:all

# Run tests
pnpm test
```

Open your browser and load the appropriate development build:
- **Chrome/Edge**: `build/chrome-mv3-dev`
- **Firefox**: `build/firefox-mv2-dev`

## 🎨 Modern Development Stack

- **Framework**: Plasmo (TypeScript-first WebExtension framework)
- **Language**: TypeScript 5.3+ with strict configuration
- **UI**: React 18 with modern hooks
- **State**: Zustand (simple, testable state management)
- **Storage**: WebExtension API with cross-browser polyfill
- **Testing**: Vitest + Testing Library + Playwright E2E
- **Linting**: ESLint + TypeScript ESLint + Prettier

## 📊 Core Features Demo

### Warning Messages (Authentic & Effective)
```typescript
// Gentle humor for early warnings
"You spend more time than Magnus but rating is not same 🤡"
"Even Hikaru takes breaks... just saying ⏰"

// Relationship-focused mid-level warnings  
"Your partner misses you more than you miss those pawns 💝"
"Time with chess today: 3h. Time with loved ones: ? 🤷‍♀️"

// Final appeals for excessive usage
"Every minute here is a minute not building your real life 🏗️"
"Checkmate your addiction before it checkmates your relationship 💔"
```

### Anti-Circumvention System
```typescript
// Users must type reflection paragraphs to change limits
const reflectionText = `
  I understand that changing my chess time limits might affect my 
  relationships and personal goals. I commit to being mindful of my 
  time and honest about whether this change serves my overall well-being.
`;

// Progressive difficulty with more attempts
// Copy-paste detection, autocomplete prevention
// 24-48 hour cooldown periods for repeated changes
```

### Partner Accountability
```typescript
// Optional consent-based sharing
interface PartnerMode {
  shareStats: boolean;           // Weekly usage reports
  notifyOnExcess: boolean;       // Alert when limits exceeded  
  allowLimitApproval: boolean;   // Partner can approve changes
  weeklyReports: boolean;        // Automated relationship insights
}
```

## 🧪 Architecture

```
src/
├── types/                     # TypeScript definitions
├── store/                     # Zustand state management  
├── lib/
│   ├── warnings.ts           # Progressive warning system
│   ├── anti-circumvention.ts # Healthy friction mechanisms
│   └── chess-detector.ts     # Chess.com activity detection
├── background.ts             # Service worker
├── contents/index.ts         # Content script for chess.com
├── popup.tsx                 # Quick status popup
├── options.tsx               # Comprehensive settings
└── test/                     # 90%+ test coverage
```

## 🎭 Cultural Sensitivity Features

### International Couple Support
- **Multi-language**: English + Chinese UI elements
- **Time zones**: Different countries, same accountability
- **Cultural messaging**: Sensitive to relationship dynamics
- **Non-judgmental**: Understanding addiction, not shaming

### Example Messages by Culture
```typescript
// English - Humorous but direct
"Bobby Fischer studied 12h/day but he was single 💭"

// Chinese context - More family-focused
"今天陪棋盘的时间：3小时，陪伴爱人的时间：？🤔" 
// "Time with chess today: 3h, time with loved ones: ?"
```

## 🧪 Testing Strategy

### Unit Tests (Vitest)
```bash
# Core logic testing
pnpm test src/lib/warnings.test.ts
pnpm test src/lib/anti-circumvention.test.ts

# React component testing  
pnpm test src/popup.test.tsx
pnpm test src/options.test.tsx
```

### E2E Testing (Playwright)
```bash
# Cross-browser extension testing
pnpm test:e2e --project=chrome
pnpm test:e2e --project=firefox

# Real chess.com interaction testing
pnpm test:e2e tests/chess-detection.spec.ts
```

### Psychology Testing
- Warning effectiveness rates
- Circumvention success/failure patterns  
- Relationship mode adoption metrics
- Long-term behavior change tracking

## 🤝 Contributing

### Development Setup
1. **Fork & Clone**: `git clone your-fork`
2. **Install**: `pnpm install`
3. **Dev Server**: `pnpm dev`
4. **Make Changes**: Follow TypeScript strict mode
5. **Test**: `pnpm test && pnpm type-check`
6. **Submit PR**: With relationship psychology consideration

### Code Quality Gates
- **TypeScript**: Strict mode compliance
- **Testing**: 90%+ coverage for new features
- **Linting**: ESLint + Prettier formatting
- **Psychology**: Empathetic, non-judgmental approach
- **Cross-browser**: Chrome + Firefox compatibility

## 📈 Roadmap

### v0.2.0 - Enhanced Psychology
- [ ] Machine learning for personalized warnings
- [ ] Mood tracking integration with warnings
- [ ] Success pattern recognition
- [ ] Adaptive limit suggestions

### v0.3.0 - Partnership Features  
- [ ] Partner mobile app (iOS/Android)
- [ ] Video call reminders at limits
- [ ] Couple goal setting interface
- [ ] Relationship milestone tracking

### v0.4.0 - Community & Professional
- [ ] Anonymous support groups
- [ ] Professional counselor integration
- [ ] Success story sharing platform
- [ ] Chess.com official partnership

## 🆘 Support Resources

### For Users
- **Quick Help**: Extension popup → Settings → About
- **Documentation**: [GitHub Wiki](https://github.com/evatitan/CheckYourMate/wiki)
- **Bug Reports**: [GitHub Issues](https://github.com/evatitan/CheckYourMate/issues)

### For Relationships
- **Couples Guide**: How to discuss chess time without conflict
- **Communication Scripts**: What to say when limits are exceeded
- **Success Stories**: Real relationships that found balance

### Professional Help
If chess significantly impacts your relationships:
- **Therapy**: Psychology Today directory
- **Online**: BetterHelp, Talkspace
- **Crisis**: SAMHSA National Helpline

## 📄 License & Credits

**MIT License** - See [LICENSE](LICENSE)

**Special Thanks**:
- Original creator: The brilliant programmer who coded for love
- Chess.com: For an amazing platform we want to enjoy responsibly  
- Magnus Carlsen: Setting the standard for chess time well spent
- All the partners: Supporting chess lovers through healthy balance

---

**Remember**: CheckYourMate isn't about eliminating chess - it's about enjoying chess while maintaining the relationships that make life meaningful.

*Built with ❤️ for sustainable chess enjoyment and healthy relationships*
