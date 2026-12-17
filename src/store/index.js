import { configureStore } from '@reduxjs/toolkit';
import mapReducer from './slices/mapSlice';
import modalReducer from './slices/modalSlice';
import notificationReducer from './slices/notificationSlice';
import progressReducer from './slices/progressSlice';
import tabReducer from './slices/tabSlice';

export default configureStore({
    reducer: {
        progress: progressReducer,
        map: mapReducer,
        modals: modalReducer,
        tab: tabReducer,
        notification: notificationReducer,
    },
});
