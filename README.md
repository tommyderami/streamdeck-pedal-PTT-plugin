# Stream Pedal PTT for macOS

A Stream Deck plugin that turns a Pedal press into a real held macOS hotkey. It sends key-down when the pedal is pressed and key-up when the pedal is released, which makes push-to-talk work in apps such as [Hex](https://github.com/kitlangton/Hex).

## Build and install

Requirements: macOS 13+, Node.js 20+, Swift (Xcode Command Line Tools), and the Elgato Stream Deck app.

```sh
npm install
npm run build
npx streamdeck link com.tommy.stream-pedal-ptt.sdPlugin
```

Restart Stream Deck, drag **Pedal PTT → Hold PTT Key** onto a pedal, and select a hotkey in its property inspector. Right Option is the default and is a good dedicated choice for AI transcription apps like Hex.

On the first pedal press, macOS should request Accessibility access. Enable `ptt-helper` (or Stream Deck if macOS attributes the helper to its parent) under **System Settings → Privacy & Security → Accessibility**, then restart Stream Deck.

Set your PTT app's hotkey to the same key. Some apps like Hex intentionally discards modifier-only presses shorter than roughly 0.3 seconds, so hold the pedal while speaking.

## Why there is a native helper

The Stream Deck SDK supplies separate `keyDown` and `keyUp` events for pedals, but JavaScript cannot synthesize trusted macOS keyboard events by itself. The plugin keeps a small Swift process alive and sends it press/release commands. The helper posts Quartz events at the HID event tap and releases all held keys during normal shutdown.

## Development

```sh
npm run check
npm run build
```

Logs are written by Stream Deck under `~/Library/Logs/ElgatoStreamDeck/`.

If Stream Deck previously disabled an older crashing build, install the newer package and restart Stream Deck. If the action still remains inert, remove the old Pedal PTT plugin in Stream Deck preferences before installing the new package.

## Limitations

- This is macOS-only.
- Quartz event injection is software-generated HID-level input, not a literal USB hardware keyboard. It is the standard macOS mechanism for system-wide synthetic key events and requires Accessibility permission.
- The build script produces a universal arm64/x86_64 helper with a macOS 13 deployment target.
