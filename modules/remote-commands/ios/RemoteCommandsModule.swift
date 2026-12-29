import AVFoundation
import ExpoModulesCore
import MediaPlayer
import UIKit

// expo-audio only wires play, pause and seeking; this adds the track and mode buttons and hands them to js.
// play also comes here: expo-audio resumes without reactivating the session, which fails once ios has suspended the paused app
public class RemoteCommandsModule: Module {
  private var targets: [(MPRemoteCommand, Any)] = []
  private var task = UIBackgroundTaskIdentifier.invalid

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
    add(center.playCommand) { _ in ["command": "play"] }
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
      self.wake()
      self.sendEvent("onCommand", payload)
      return .success
    }
    targets.append((command, target))
  }

  // a suspended app is only woken for the native handler: keep the session and the app up while js acts
  private func wake() {
    try? AVAudioSession.sharedInstance().setActive(true)
    endTask(task)
    task = UIApplication.shared.beginBackgroundTask(withName: "remote-command") { [weak self] in
      guard let self else { return }
      self.endTask(self.task)
    }
    let current = task
    DispatchQueue.main.asyncAfter(deadline: .now() + 10) { [weak self] in self?.endTask(current) }
  }

  private func endTask(_ id: UIBackgroundTaskIdentifier) {
    guard id != .invalid, id == task else { return }
    UIApplication.shared.endBackgroundTask(id)
    task = .invalid
  }
}
