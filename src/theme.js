import { createContext, useContext } from "react";

const LIGHT = {
  bg:       "#f8f9fb",
  panel:    "#ffffff",
  panelAlt: "#f1f5f9",
  border:   "#e2e8f0",
  gold:     "#d97706",
  teal:     "#0d9488",
  blue:     "#3b82f6",
  rose:     "#e11d48",
  purple:   "#7c3aed",
  orange:   "#ea580c",
  cyan:     "#0891b2",
  green:    "#16a34a",
  textPri:  "#1e293b",
  textSec:  "#64748b",
  textMut:  "#94a3b8",
};

export const ThemeContext = createContext(LIGHT);
export function useTheme() { return useContext(ThemeContext); }
export default LIGHT;
