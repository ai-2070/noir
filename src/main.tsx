import "@fontsource/alegreya-sans/latin-500.css";
import "@fontsource/alegreya-sans/latin-500-italic.css";
import "@fontsource/alegreya-sans/latin-ext-500.css";
import "@fontsource/alegreya-sans/latin-ext-500-italic.css";
import "@fontsource/league-gothic/latin-400.css";
import "@fontsource/league-gothic/latin-ext-400.css";
import "@fontsource/tiny5/latin-400.css";
import "@fontsource/tiny5/latin-ext-400.css";
import "@fontsource/vt323/latin-400.css";
import "@fontsource/vt323/latin-ext-400.css";
import "./styles/base.css";
import "./styles/puzzles.css";
import "./styles/anime.css";
import { Component, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { useGame } from "./core/game";
import Game from "./engine/Game";
import { T } from "./ui/text";

/** A black screen would look like a lost game; say that it is not, and offer a way back. */
class Crash extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <div className="crash">
        <p>{T.crashed}</p>
        <button className="choice sel" onClick={() => location.reload()}>
          {T.reload}
        </button>
        {useGame.getState().phase === "play" && (
          <button
            className="choice"
            onClick={() => {
              useGame.getState().restartChapter();
              this.setState({ broken: false });
            }}
          >
            {T.restartOpen}
          </button>
        )}
      </div>
    );
  }
}

createRoot(document.getElementById("root")!).render(
  <Crash>
    <Game />
  </Crash>,
);
