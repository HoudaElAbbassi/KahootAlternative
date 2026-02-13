import { PIN_LENGTH } from "@kahoot-alt/shared";

export function generatePin(existingPins: Set<string>): string {
  let pin: string;
  do {
    pin = "";
    for (let i = 0; i < PIN_LENGTH; i++) {
      pin += Math.floor(Math.random() * 10).toString();
    }
  } while (existingPins.has(pin) || pin === "000000");
  return pin;
}
