Pod::Spec.new do |s|
  s.name           = 'RemoteCommands'
  s.version        = '1.0.0'
  s.summary        = 'next, previous, shuffle and repeat from the lock screen and carplay'
  s.author         = 'calliope'
  s.homepage       = 'https://github.com/ares-homelab/ios_202611.calliope'
  s.license        = 'MIT'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES', 'SWIFT_COMPILATION_MODE' => 'wholemodule' }
end
