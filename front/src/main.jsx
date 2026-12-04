import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./index.css";
import App from "./App";
import { store, persistor } from "./store";
import { injectStore } from "./api/client";

injectStore(store);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <PersistGate persistor={persistor} loading={null}>
        <App />
        <ToastContainer position="top-left" rtl autoClose={3000} theme="colored" style={{ fontFamily: "Vazirmatn" }} />
      </PersistGate>
    </Provider>
  </StrictMode>
);
