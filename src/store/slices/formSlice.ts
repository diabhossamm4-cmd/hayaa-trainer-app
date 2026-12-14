import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface FormData {
  relationship?: string;
  parentFirstName?: string;
  parentLastName?: string;
  parentPhone?: string;
  parentEmail?: string;
  childName?: string;
  childBirthday?: string;
  trainingPhase?: string;
  coachName?: string;
  trainingDays?: string;
  exerciseCoach?: string;
}

interface FormState {
  currentStep: number;
  data: FormData;
  loading: boolean;
  error: string | null;
}

const initialState: FormState = {
  currentStep: 1,
  data: {},
  loading: false,
  error: null,
};

const formSlice = createSlice({
  name: 'form',
  initialState,
  reducers: {
    updateFormData: (state, action: PayloadAction<Partial<FormData>>) => {
      state.data = { ...state.data, ...action.payload };
      state.error = null;
    },
    nextStep: (state) => {
      if (state.currentStep < 4) {
        state.currentStep += 1;
      }
    },
    previousStep: (state) => {
      if (state.currentStep > 1) {
        state.currentStep -= 1;
      }
    },
    goToStep: (state, action: PayloadAction<number>) => {
      if (action.payload >= 1 && action.payload <= 4) {
        state.currentStep = action.payload;
      }
    },
    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    resetForm: (state) => {
      state.currentStep = 1;
      state.data = {};
      state.error = null;
      state.loading = false;
    },
  },
});

export const {
  updateFormData,
  nextStep,
  previousStep,
  goToStep,
  setError,
  clearError,
  setLoading,
  resetForm,
} = formSlice.actions;

export const selectCurrentStep = (state: { form: FormState }) =>
  state.form.currentStep;
export const selectFormData = (state: { form: FormState }) => state.form.data;
export const selectFormLoading = (state: { form: FormState }) =>
  state.form.loading;
export const selectFormError = (state: { form: FormState }) => state.form.error;

export default formSlice.reducer;
