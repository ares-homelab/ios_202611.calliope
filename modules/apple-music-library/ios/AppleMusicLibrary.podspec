Pod::Spec.new do |s|
  s.name           = 'AppleMusicLibrary'
  s.version        = '1.0.0'
  s.summary        = 'playlists and songs from the apple music library on the iphone'
  s.description    = 'playlists and songs from the apple music library on the iphone (MediaPlayer, no MusicKit)'
  s.license        = 'MIT'
  s.author         = 'mars'
  s.homepage       = 'https://github.com/ares-homelab/ios_202611.calliope'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'MediaPlayer'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files   = '**/*.swift'
end
