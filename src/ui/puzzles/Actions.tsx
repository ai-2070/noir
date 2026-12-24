/** A puzzle's own buttons, placed in the host's footer. */
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useFrame } from "./frame";

export function Actions({ children }: { children: ReactNode }) {
  const { actions } = useFrame();
  return actions && createPortal(children, actions);
}

/** The main "I'm done" button; also on the K key, or Enter where K is a letter. */
export function Check({
  onClick,
  disabled,
  children = "Kész",
}: {
  onClick: () => void;
  disabled?: boolean;
  children?: ReactNode;
}) {
  const { typing } = useFrame();
  return (
    <Actions>
      <button className="pz-btn" data-check onClick={onClick} disabled={disabled}>
        <kbd>{typing ? "Enter" : "K"}</kbd>
        {children}
      </button>
    </Actions>
  );
}
