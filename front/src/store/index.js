import { configureStore, createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { persistReducer, persistStore, FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER } from "redux-persist";
import storage from "redux-persist/lib/storage";
import api, { errorMessage } from "../api/client";

export const signIn = createAsyncThunk("user/signIn", async (credentials, { rejectWithValue }) => {
  try {
    const { data } = await api.post("/auth/login", credentials);
    return data;
  } catch (err) {
    return rejectWithValue(errorMessage(err));
  }
});

const userSlice = createSlice({
  name: "user",
  initialState: { currentUser: null, token: null, loading: false, error: null },
  reducers: {
    signOut: (state) => {
      state.currentUser = null;
      state.token = null;
      state.error = null;
      state.loading = false;
    },
    setUser: (state, action) => {
      state.currentUser = { ...state.currentUser, ...action.payload };
    },
  },
  extraReducers: (b) =>
    b
      .addCase(signIn.pending, (s) => {
        s.loading = true;
        s.error = null;
      })
      .addCase(signIn.fulfilled, (s, a) => {
        s.loading = false;
        s.token = a.payload.token;
        s.currentUser = a.payload.user;
      })
      .addCase(signIn.rejected, (s, a) => {
        s.loading = false;
        s.error = a.payload;
      }),
});

export const { signOut, setUser } = userSlice.actions;

const persisted = persistReducer(
  { key: "watan-hospital", storage, whitelist: ["currentUser", "token"] },
  userSlice.reducer
);

export const store = configureStore({
  reducer: { user: persisted },
  middleware: (getDefault) =>
    getDefault({ serializableCheck: { ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER] } }),
});

export const persistor = persistStore(store);
