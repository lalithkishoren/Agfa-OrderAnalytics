import React from "react";
import ReactDOM from "react-dom/client";
import DARK, { ThemeContext } from "./theme";
import AgfaDpsAnalytics from "./agfa_dps_analytics";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeContext.Provider value={DARK}>
      <AgfaDpsAnalytics />
    </ThemeContext.Provider>
  </React.StrictMode>
);
