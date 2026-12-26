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
  const { typing, given, win } = useFrame();
  // with the answer on the table there is nothing left to check
  if (given)
    return (
      <Actions>
        <button className="pz-btn" data-check data-next onClick={win}>
          <kbd>{typing ? "Enter" : "K"}</kbd>Tovább
        </button>
      </Actions>
    );
  return (
    <Actions>
      <button className="pz-btn" data-check onClick={onClick} disabled={disabled}>
        <kbd>{typing ? "Enter" : "K"}</kbd>
        {children}
      </button>
    </Actions>
  );
}
