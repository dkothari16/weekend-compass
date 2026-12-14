import "@fontsource-variable/dm-sans";
import "@fontsource-variable/bricolage-grotesque";
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./ui/App";
import "./ui/style.css";
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
import "./ui/experience.css";
