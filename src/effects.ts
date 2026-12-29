import { Howl } from "howler";
import { useGame } from "./config";
const sounds = ["tap", "win", "out"].map(
  (x) => new Howl({ src: ["/" + x + ".wav"] }),
);
export function effect(i = 0) {
  const { sound, vibrate } = useGame.getState();
  if (sound) sounds[i].play();
  if (vibrate) navigator.vibrate?.(i ? 90 : 15);
}
