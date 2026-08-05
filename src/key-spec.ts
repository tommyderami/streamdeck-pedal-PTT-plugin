export const KEY_PRESETS = {
  rightOption: { keyCode: 61, modifierOnly: "option" },
  leftOption: { keyCode: 58, modifierOnly: "option" },
  rightControl: { keyCode: 62, modifierOnly: "control" },
  leftControl: { keyCode: 59, modifierOnly: "control" },
  f13: { keyCode: 105 },
  f14: { keyCode: 107 },
  f15: { keyCode: 113 },
  f16: { keyCode: 106 },
  f17: { keyCode: 64 },
  f18: { keyCode: 79 },
  f19: { keyCode: 80 },
  f20: { keyCode: 90 }
} as const;

export type KeyPreset = keyof typeof KEY_PRESETS;
export type Modifier = "command" | "option" | "control" | "shift";

export type PttSettings = {
  preset?: KeyPreset;
  command?: boolean;
  option?: boolean;
  control?: boolean;
  shift?: boolean;
};

export type KeySpec = {
  keyCode: number;
  modifierOnly: boolean;
  modifiers: Modifier[];
};

export function settingsToKeySpec(settings: PttSettings): KeySpec {
  const presetName = settings.preset && settings.preset in KEY_PRESETS
    ? settings.preset
    : "rightOption";
  const preset = KEY_PRESETS[presetName];
  const modifierOnly = "modifierOnly" in preset;
  const modifiers: Modifier[] = [];

  if (modifierOnly) {
    modifiers.push(preset.modifierOnly);
  } else {
    if (settings.command) modifiers.push("command");
    if (settings.option) modifiers.push("option");
    if (settings.control) modifiers.push("control");
    if (settings.shift) modifiers.push("shift");
  }

  return { keyCode: preset.keyCode, modifierOnly, modifiers };
}
