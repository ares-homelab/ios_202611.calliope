import ExpoModulesCore
import MediaPlayer

// MediaPlayer reads the on-device library with the user's permission (NSAppleMusicUsageDescription);
// unlike MusicKit it needs no app service or entitlement, so it works on a free Apple ID.
public class AppleMusicLibraryModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AppleMusicLibrary")

    Function("access") { () -> String in
      accessName(MPMediaLibrary.authorizationStatus())
    }

    AsyncFunction("requestAccess") { (promise: Promise) in
      MPMediaLibrary.requestAuthorization { promise.resolve(accessName($0)) }
    }

    AsyncFunction("playlists") { () -> [[String: Any]] in
      allPlaylists().map { p in
        [
          "id": String(p.persistentID),
          "name": p.name ?? "",
          "folder": (p.value(forProperty: "isFolder") as? NSNumber)?.boolValue ?? false,
          "parent": parentID(p),
          "count": p.count,
        ]
      }
    }

    AsyncFunction("songs") { (id: String) -> [[String: Any]] in
      guard let p = allPlaylists().first(where: { String($0.persistentID) == id }) else { return [] }
      return p.items.map { s in
        ["title": s.title ?? "", "artist": s.artist ?? "", "album": s.albumTitle ?? "", "duration": s.playbackDuration]
      }
    }
  }
}

private func allPlaylists() -> [MPMediaPlaylist] {
  guard MPMediaLibrary.authorizationStatus() == .authorized else { return [] }
  return (MPMediaQuery.playlists().collections as? [MPMediaPlaylist]) ?? []
}

private func parentID(_ p: MPMediaPlaylist) -> String {
  let n = (p.value(forProperty: "parentPersistentID") as? NSNumber)?.uint64Value ?? 0
  return n == 0 ? "" : String(n)
}

private func accessName(_ s: MPMediaLibraryAuthorizationStatus) -> String {
  switch s {
  case .authorized: return "granted"
  case .denied, .restricted: return "denied"
  default: return "undetermined"
  }
}
