/**
 * Redux Store Configuration
 * با استخدام Redux Toolkit + Redux Persist للتخزين Offline
 */

import { configureStore, combineReducers } from '@reduxjs/toolkit';
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Import slices
import authReducer from './slices/authSlice';
import sessionsReducer from './slices/sessionsSlice';
import attendanceReducer from './slices/attendanceSlice';
import profileReducer from './slices/profileSlice';
import formReducer from './slices/formSlice';
import trainerRequestsReducer from './slices/trainerRequestsSlice';
import availabilityReducer from './slices/availabilitySlice';
import notificationsReducer from './slices/notificationsSlice';

// Combine all reducers
const rootReducer = combineReducers({
  auth: authReducer,
  sessions: sessionsReducer,
  attendance: attendanceReducer,
  profile: profileReducer,
  form: formReducer,
  trainerRequests: trainerRequestsReducer,
  availability: availabilityReducer,
  notifications: notificationsReducer,
});

// Redux Persist Configuration
const persistConfig = {
  key: 'root',
  version: 1,
  storage: AsyncStorage,
  whitelist: ['auth', 'profile'], // Only persist auth and profile
  blacklist: ['sessions', 'attendance', 'form', 'trainerRequests', 'availability'], // Don't persist temporary data
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

// Configure Store
export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
  devTools: process.env.NODE_ENV !== 'production',
});

export const persistor = persistStore(store);

// Export types
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Re-export typed hooks and auth hook for convenience
export * from './hooks';
