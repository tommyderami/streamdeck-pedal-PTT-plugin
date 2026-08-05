import ApplicationServices
import CoreGraphics
import Foundation

enum Modifier: String, Codable, CaseIterable {
  case command, option, control, shift

  var flag: CGEventFlags {
    switch self {
    case .command: return .maskCommand
    case .option: return .maskAlternate
    case .control: return .maskControl
    case .shift: return .maskShift
    }
  }

  var keyCode: CGKeyCode {
    switch self {
    case .command: return 55
    case .option: return 58
    case .control: return 59
    case .shift: return 56
    }
  }
}

struct Command: Decodable {
  let action: String
  let context: String?
  let keyCode: UInt16?
  let modifierOnly: Bool?
  let modifiers: [Modifier]?
}

struct KeySpec: Equatable {
  let keyCode: CGKeyCode
  let modifierOnly: Bool
  let modifiers: [Modifier]
}

final class KeyEmitter {
  private var held: [String: KeySpec] = [:]
  private let source = CGEventSource(stateID: .hidSystemState)

  func press(context: String, spec: KeySpec) {
    guard held[context] == nil else { return }
    held[context] = spec
    emit(spec: spec, down: true)
  }

  func release(context: String) {
    guard let spec = held.removeValue(forKey: context) else { return }
    emit(spec: spec, down: false)
  }

  func releaseAll() {
    let active = held
    held.removeAll()
    for spec in active.values.reversed() {
      emit(spec: spec, down: false)
    }
  }

  func systemSeesHeld(_ spec: KeySpec) -> Bool {
    if spec.modifierOnly, let modifier = spec.modifiers.first {
      return CGEventSource.flagsState(.combinedSessionState).contains(modifier.flag)
    }
    return CGEventSource.keyState(.combinedSessionState, key: spec.keyCode)
  }

  private func emit(spec: KeySpec, down: Bool) {
    let flags = spec.modifiers.reduce(into: CGEventFlags()) { $0.insert($1.flag) }

    if spec.modifierOnly {
      post(keyCode: spec.keyCode, down: down, flags: down ? flags : [], type: .flagsChanged)
      return
    }

    if down {
      var activeFlags = CGEventFlags()
      for modifier in spec.modifiers {
        activeFlags.insert(modifier.flag)
        post(keyCode: modifier.keyCode, down: true, flags: activeFlags, type: .flagsChanged)
      }
      post(keyCode: spec.keyCode, down: true, flags: flags, type: .keyDown)
    } else {
      post(keyCode: spec.keyCode, down: false, flags: flags, type: .keyUp)
      var activeFlags = flags
      for modifier in spec.modifiers.reversed() {
        activeFlags.remove(modifier.flag)
        post(keyCode: modifier.keyCode, down: false, flags: activeFlags, type: .flagsChanged)
      }
    }
  }

  private func post(keyCode: CGKeyCode, down: Bool, flags: CGEventFlags, type: CGEventType) {
    guard let event = CGEvent(keyboardEventSource: source, virtualKey: keyCode, keyDown: down) else { return }
    event.flags = flags
    event.type = type
    event.post(tap: .cghidEventTap)
  }
}

func respond(_ value: [String: Any]) {
  guard let data = try? JSONSerialization.data(withJSONObject: value),
        let json = String(data: data, encoding: .utf8) else { return }
  print(json)
  fflush(stdout)
}

let prompt = kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String
let accessibility = AXIsProcessTrustedWithOptions([prompt: true] as CFDictionary)
respond(["type": "ready", "accessibility": accessibility])

let emitter = KeyEmitter()
atexit { emitter.releaseAll() }

while let line = readLine() {
  guard let data = line.data(using: .utf8),
        let command = try? JSONDecoder().decode(Command.self, from: data) else {
    respond(["type": "error", "message": "Invalid command"])
    continue
  }

  switch command.action {
  case "down":
    guard let context = command.context, let keyCode = command.keyCode else {
      respond(["type": "error", "message": "down requires context and keyCode"])
      continue
    }
    let spec = KeySpec(
      keyCode: CGKeyCode(keyCode),
      modifierOnly: command.modifierOnly ?? false,
      modifiers: command.modifiers ?? []
    )
    emitter.press(
      context: context,
      spec: spec
    )
    Thread.sleep(forTimeInterval: 0.01)
    respond(["type": "event", "action": "down", "context": context, "observedHeld": emitter.systemSeesHeld(spec)])
  case "up":
    if let context = command.context {
      emitter.release(context: context)
      respond(["type": "event", "action": "up", "context": context])
    }
  case "releaseAll":
    emitter.releaseAll()
    respond(["type": "event", "action": "releaseAll"])
  case "status":
    respond(["type": "status", "accessibility": AXIsProcessTrusted()])
  default:
    respond(["type": "error", "message": "Unknown action: \(command.action)"])
  }
}

emitter.releaseAll()
