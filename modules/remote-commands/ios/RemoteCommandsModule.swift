import ExpoModulesCore
import MediaPlayer

// expo-audio only wires play, pause and seeking; this adds the track and mode buttons and hands them to js
public class RemoteCommandsModule: Module {
  private var targets: [(MPRemoteCommand, Any)] = []

  public func definition() -> ModuleDefinition {
    Name("RemoteCommands")
    Events("onCommand")

    OnCreate {
      DispatchQueue.main.async { self.attach() }
    }

    OnDestroy {
      let targets = self.targets
      self.targets = []
      DispatchQueue.main.async {
        targets.forEach { $0.0.removeTarget($0.1) }
      }
    }

    Function("setModes") { (shuffle: Bool, repeatMode: String) in
      DispatchQueue.main.async {
        let center = MPRemoteCommandCenter.shared()
        center.changeShuffleModeCommand.currentShuffleType = shuffle ? .items : .off
        center.changeRepeatModeCommand.currentRepeatType = repeatMode == "one" ? .one : repeatMode == "all" ? .all : .off
      }
    }
  }

  private func attach() {
    let center = MPRemoteCommandCenter.shared()
    add(center.nextTrackCommand) { _ in ["command": "next"] }
    add(center.previousTrackCommand) { _ in ["command": "previous"] }
    add(center.changeShuffleModeCommand) { event in
      guard let e = event as? MPChangeShuffleModeCommandEvent else { return nil }
      return ["command": "shuffle", "on": e.shuffleType != .off]
    }
    add(center.changeRepeatModeCommand) { event in
      guard let e = event as? MPChangeRepeatModeCommandEvent else { return nil }
      return ["command": "repeat", "mode": e.repeatType == .one ? "one" : e.repeatType == .all ? "all" : "off"]
    }
  }

  private func add(_ command: MPRemoteCommand, _ body: @escaping (MPRemoteCommandEvent) -> [String: Any]?) {
    command.isEnabled = true
    let target = command.addTarget { [weak self] event in
      guard let self, let payload = body(event) else {
        return .commandFailed
      }
      self.sendEvent("onCommand", payload)
      return .success
    }
    targets.append((command, target))
  }
}
