import "@fontsource/tiny5/latin-400.css";
import "@fontsource/tiny5/latin-ext-400.css";
import "@fontsource/vt323/latin-400.css";
import "@fontsource/vt323/latin-ext-400.css";
import "./styles/base.css";
import "./styles/puzzles.css";
import { createRoot } from "react-dom/client";
import Game from "./engine/Game";

createRoot(document.getElementById("root")!).render(<Game />);
