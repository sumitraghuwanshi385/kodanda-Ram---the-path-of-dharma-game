export interface MobileInputState {
  moveX: number; // -1 to 1 (left/right joystick)
  moveY: number; // -1 to 1 (up/down joystick)
  lookDeltaX: number; // consumed per frame
  lookDeltaY: number; // consumed per frame
  attackHeld: boolean; // BOW button hold state
  astraPressed: boolean; // one-shot trigger
  dashPressed: boolean; // one-shot trigger
  jumpPressed: boolean; // one-shot trigger
}

export const mobileInput: MobileInputState = {
  moveX: 0,
  moveY: 0,
  lookDeltaX: 0,
  lookDeltaY: 0,
  attackHeld: false,
  astraPressed: false,
  dashPressed: false,
  jumpPressed: false,
};

export function consumeMobileTriggers() {
  const triggers = {
    astra: mobileInput.astraPressed,
    dash: mobileInput.dashPressed,
    jump: mobileInput.jumpPressed,
  };

  mobileInput.astraPressed = false;
  mobileInput.dashPressed = false;
  mobileInput.jumpPressed = false;

  return triggers;
}
