# HAYAA Academy Trainer App

A cross-platform mobile application built with **React Native** and **Expo Router** for **HAYAA Academy** trainers to manage their daily training sessions, schedules, GPS-verified attendance, availability slots, and notifications.

---

## Tech Stack

| Category | Technology |
| :--- | :--- |
| **Framework** | Expo SDK 54 (`~54.0.33`), React Native `0.81.5`, React `19.1.0` |
| **Navigation** | Expo Router (`~6.0.23`) with typed routes & file-based routing |
| **Styling** | NativeWind (`^4.2.1`) & Tailwind CSS (`3.4.17`) |
| **State Management** | Redux Toolkit (`^2.11.2`), Redux Persist (`^6.0.0`), TanStack React Query (`^5.90.1`) |
| **Networking** | Axios (`^1.12.2`) with token refresh & language interceptors |
| **Forms & Validation** | React Hook Form (`^7.63.0`) + Zod (`^4.3.5`) |
| **Localization** | `i18next` & `react-i18next` with `expo-localization` (Arabic & English) |
| **Native Capabilities** | `expo-location`, `expo-camera`, `expo-image-picker`, `expo-secure-store`, `react-native-maps`, Firebase |
| **Build & Deploy** | EAS Build (`development`, `preview`, `production` APK profiles) |

---

## Key Features

- **Authentication & Onboarding**: Welcome screen, Trainer Login, Registration, Forgot Password, and Privacy Policy.
- **Dashboard**: Overview of today's sessions, upcoming schedule, and quick navigation.
- **Schedule & Sessions**: Interactive schedule view, session details (`app/session/[id].tsx`), session reports (`app/session/report.tsx`), and training sessions/requests management.
- **GPS Attendance**: Location-aware check-in and check-out with geofencing support.
- **Availability Management**: Weekly availability slots (`app/availability.tsx`, `app/availability-list.tsx`, `app/availability/[id].tsx`).
- **Trainer Profile & Notifications**: Profile editing, password updates, class list (`app/my-classes.tsx`), and real-time notification feed.
- **Offline Support**: Offline banner, request queue (`src/utils/offlineQueue.ts`), and local caching (`src/utils/cache.ts`).

---

## Project Structure

```text
hayaa-trainer-app/
├── app/                          # Expo Router screens & layouts
│   ├── _layout.tsx               # Root layout (Redux, PersistGate, SafeArea, ErrorBoundary)
│   ├── index.tsx                 # Entry redirect
│   ├── welcome.tsx               # Onboarding welcome screen
│   ├── (auth)/                   # Authentication flow
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── forgot-password.tsx
│   ├── (tabs)/                   # Main bottom-tab navigation
│   │   ├── _layout.tsx
│   │   ├── dashboard.tsx         # Home / Dashboard
│   │   ├── schedule.tsx          # Trainer schedule
│   │   ├── attendance.tsx        # GPS check-in / check-out
│   │   └── profile.tsx           # Trainer profile
│   ├── availability.tsx          # Create/edit availability
│   ├── availability-list.tsx     # Availability slots list
│   ├── availability/[id].tsx     # Availability slot details
│   ├── my-classes.tsx            # Assigned classes
│   ├── notifications.tsx         # Notifications center
│   ├── privacy-policy.tsx        # Privacy policy
│   ├── training-sessions.tsx     # Training sessions & requests
│   └── session/
│       ├── [id].tsx              # Session details
│       └── report.tsx            # Session report submission
├── src/
│   ├── api/
│   │   └── apiClient.ts          # Axios instance, endpoints & interceptors
│   ├── components/               # Reusable UI components (auth, common, profile)
│   ├── hooks/                    # Custom hooks (location, GPS, media, network, offline sync)
│   ├── locales/                  # i18n configuration and ar.json / en.json translations
│   ├── store/                    # Redux store, typed hooks, types, and slices
│   └── utils/                    # Storage, cache, offline queue, formatters, validators
├── assets/                       # Fonts, icons, and images
├── docs/screenshots/             # App UI screenshots
├── app.json                      # Expo app configuration
├── eas.json                      # EAS Build & Submit configuration
└── package.json                  # Dependencies and npm scripts
```

---

## Screenshots

### Authentication & Onboarding

| Welcome | Login | Register |
| :---: | :---: | :---: |
| ![Welcome](docs/screenshots/welcome.png) | ![Login](docs/screenshots/login.png) | ![Register](docs/screenshots/register.png) |

| Forgot Password | Privacy Policy |
| :---: | :---: |
| ![Forgot Password](docs/screenshots/forgot-password.png) | ![Privacy Policy](docs/screenshots/privacy-policy.png) |

### Core Trainer Screens

| Dashboard | Schedule | Attendance | Profile |
| :---: | :---: | :---: | :---: |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Schedule](docs/screenshots/schedule.png) | ![Attendance](docs/screenshots/attendance.png) | ![Profile](docs/screenshots/profile.png) |

| Training Sessions | Availability | Notifications |
| :---: | :---: | :---: |
| ![Training Sessions](docs/screenshots/training-sessions.png) | ![Availability](docs/screenshots/availability.png) | ![Notifications](docs/screenshots/notifications.png) |

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Configuration

Copy `.env.example` to `.env` and set the required environment variables (never commit `.env`):

```bash
cp .env.example .env
```

Environment variables used by the app:

| Variable | Description |
| :--- | :--- |
| `EXPO_PUBLIC_API_URL` | Base URL for the HAYAA Academy backend API |
| `EXPO_PUBLIC_SHOW_NET_LOGGER` | Optional (`"true"` in `__DEV__` to enable the in-app network logger on native) |

### 3. Run the Application

```bash
# Start Expo development server
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios

# Run on Web
npm run web

# Run ESLint
npm run lint

# Start local CORS proxy (if needed for web development)
npm run proxy
```

---

## EAS Build Profiles

Defined in `eas.json`:

| Profile | Distribution | Android Build Type | Notes |
| :--- | :--- | :--- | :--- |
| `development` | `internal` | `apk` | Includes `developmentClient: true` |
| `preview` | `internal` | `apk` | Internal testing APK |
| `production` | Store / Release | `apk` | `autoIncrement: true` |

Example build command:

```bash
eas build --platform android --profile preview
```
