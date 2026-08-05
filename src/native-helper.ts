import { ChildProcessWithoutNullStreams, spawn } from "node:child_process";
import { chmodSync } from "node:fs";
import { dirname, join } from "node:path";
import streamDeck from "@elgato/streamdeck";
import type { KeySpec } from "./key-spec.js";

type HelperMessage = {
  type: "ready" | "status" | "event" | "error";
  accessibility?: boolean;
  action?: "down" | "up" | "releaseAll";
  context?: string;
  observedHeld?: boolean;
  message?: string;
};

export class NativeHelper {
  private child?: ChildProcessWithoutNullStreams;
  private buffer = "";
  private accessible = false;

  get hasAccessibilityPermission(): boolean {
    return this.accessible;
  }

  start(): void {
    if (this.child && !this.child.killed) return;

    const pluginDir = dirname(__dirname);
    const executable = process.env.PTT_HELPER_PATH ?? join(pluginDir, "bin", "ptt-helper");
    // Stream Deck's .streamDeckPlugin installer does not preserve Unix execute bits.
    // Restore the bit before launching the bundled native helper.
    try {
      chmodSync(executable, 0o755);
    } catch (error) {
      streamDeck.logger.error(`Unable to make PTT helper executable: ${String(error)}`);
      return;
    }
    const child = spawn(executable, [], { stdio: ["pipe", "pipe", "pipe"] });
    this.child = child;

    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => this.consume(chunk));
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk: string) => streamDeck.logger.error(`PTT helper: ${chunk.trim()}`));
    child.on("error", (error) => streamDeck.logger.error(`Unable to start PTT helper: ${error.message}`));
    child.on("exit", (code, signal) => {
      streamDeck.logger.warn(`PTT helper exited (code=${code}, signal=${signal})`);
      if (this.child === child) this.child = undefined;
    });
  }

  keyDown(context: string, spec: KeySpec): boolean {
    return this.send({ action: "down", context, ...spec });
  }

  keyUp(context: string): boolean {
    return this.send({ action: "up", context });
  }

  releaseAll(): void {
    this.send({ action: "releaseAll" });
  }

  stop(): void {
    this.releaseAll();
    this.child?.stdin.end();
  }

  private send(message: object): boolean {
    this.start();
    if (!this.child?.stdin.writable) return false;
    this.child.stdin.write(`${JSON.stringify(message)}\n`);
    return true;
  }

  private consume(chunk: string): void {
    this.buffer += chunk;
    let newline = this.buffer.indexOf("\n");
    while (newline >= 0) {
      const line = this.buffer.slice(0, newline);
      this.buffer = this.buffer.slice(newline + 1);
      this.handleLine(line);
      newline = this.buffer.indexOf("\n");
    }
  }

  private handleLine(line: string): void {
    try {
      const message = JSON.parse(line) as HelperMessage;
      if (message.accessibility !== undefined) this.accessible = message.accessibility;
      if (message.type === "error") {
        streamDeck.logger.error(message.message ?? "Unknown native helper error");
      } else if (message.type === "event") {
        streamDeck.logger.info(
          `PTT helper acknowledged ${message.action}; context=${message.context ?? "all"}; observedHeld=${message.observedHeld ?? "n/a"}`
        );
      } else {
        streamDeck.logger.info(`PTT helper ${message.type}; accessibility=${this.accessible}`);
      }
    } catch {
      streamDeck.logger.warn(`Ignored malformed helper response: ${line}`);
    }
  }
}
