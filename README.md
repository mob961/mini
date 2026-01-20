# RestoRank Bridge App

Full POS + Print Bridge for RestoRank Kiosk system.

## Features

- **Menu**: Browse and add items to cart
- **Cart**: Review order, apply member points, checkout
- **Print**: View and manage print queue

## Setup

### 1. Install Dependencies

```bash
cd bridge-app
npm install
```

### 2. Configure API URL

Edit `src/services/api.ts` and update `API_BASE_URL`:

```typescript
const API_BASE_URL = 'https://your-restorank-app.replit.app';
```

### 3. Run Development

```bash
npx expo start
```

Scan QR code with Expo Go app on your phone.

## Building for CodeMagic

### 1. Install EAS CLI

```bash
npm install -g eas-cli
eas login
```

### 2. Configure Project

```bash
eas build:configure
```

### 3. Build APK (Android)

```bash
eas build --platform android --profile preview
```

### 4. Build iOS

```bash
eas build --platform ios --profile preview
```

## CodeMagic Configuration

Add this `codemagic.yaml` to your repo:

```yaml
workflows:
  react-native-android:
    name: Android Build
    max_build_duration: 120
    instance_type: mac_mini_m1
    environment:
      node: 18
      java: 17
    scripts:
      - name: Install dependencies
        script: |
          cd bridge-app
          npm install
      - name: Build Android
        script: |
          cd bridge-app
          npx expo prebuild --platform android
          cd android
          ./gradlew assembleRelease
    artifacts:
      - bridge-app/android/app/build/outputs/**/*.apk

  react-native-ios:
    name: iOS Build
    max_build_duration: 120
    instance_type: mac_mini_m1
    environment:
      node: 18
      xcode: latest
    scripts:
      - name: Install dependencies
        script: |
          cd bridge-app
          npm install
      - name: Build iOS
        script: |
          cd bridge-app
          npx expo prebuild --platform ios
          cd ios
          xcodebuild -workspace restorank-bridge.xcworkspace -scheme restorank-bridge -configuration Release -archivePath build/restorank-bridge.xcarchive archive
    artifacts:
      - bridge-app/ios/build/**/*.ipa
```

## Printing

The app currently logs print jobs to console. To enable actual thermal printing:

1. Install `react-native-thermal-receipt-printer-image-qr`
2. Implement ESC/POS commands in `PrintScreen.tsx`

## API Endpoints Used

- `POST /api/bridge/auth` - Login
- `GET /api/bridge/menu` - Get menu
- `POST /api/bridge/orders` - Create order
- `GET /api/bridge/print-jobs` - Poll print queue
- `POST /api/bridge/print-jobs/:id/complete` - Acknowledge print
- `GET /api/bridge/members/search` - Member lookup

## Powered by RestoRank.ai
