import React, { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import AdminApp from "./AdminApp";
import "./styles.css";

const path = window.location.pathname;
const RootComponent = path.startsWith("/admin") ? AdminApp : App;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <RootComponent />
  </StrictMode>,
);
