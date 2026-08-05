import streamDeck, {
  action,
  type KeyDownEvent,
  type KeyUpEvent,
  SingletonAction
} from "@elgato/streamdeck";
import { settingsToKeySpec, type PttSettings } from "./key-spec.js";
import { NativeHelper } from "./native-helper.js";

const helper = new NativeHelper();

@action({ UUID: "com.tommy.stream-pedal-ptt.hold-key" })
class HoldKeyAction extends SingletonAction<PttSettings> {
  override async onKeyDown(event: KeyDownEvent<PttSettings>): Promise<void> {
    const spec = settingsToKeySpec(event.payload.settings);
    streamDeck.logger.info(`Stream Deck keyDown; context=${event.action.id}; spec=${JSON.stringify(spec)}`);
    const ok = helper.keyDown(event.action.id, spec);
    await event.action.setTitle("PTT");
    if (!ok || !helper.hasAccessibilityPermission) {
      await event.action.showAlert();
    }
  }

  override async onKeyUp(event: KeyUpEvent<PttSettings>): Promise<void> {
    streamDeck.logger.info(`Stream Deck keyUp; context=${event.action.id}`);
    helper.keyUp(event.action.id);
    await event.action.setTitle("");
  }
}

helper.start();
streamDeck.actions.registerAction(new HoldKeyAction());

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    helper.stop();
    process.exit(0);
  });
}

process.once("exit", () => helper.releaseAll());
streamDeck.connect();
