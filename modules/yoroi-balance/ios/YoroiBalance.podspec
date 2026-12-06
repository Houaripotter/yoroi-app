# Module local YOROI (modules/yoroi-balance) : relie tout seul par l'autolinking d'Expo. Un pod install suffit.
Pod::Spec.new do |s|
  s.name           = 'YoroiBalance'
  s.version        = '1.0.0'
  s.summary        = 'YOROI : ecouter en Bluetooth les pesees d une balance Xiaomi, sans appairage.'
  s.description    = s.summary
  s.author         = 'YOROI'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.license        = { :type => 'Proprietary' }
  s.platforms      = { :ios => '15.1' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'CoreBluetooth'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.{h,m,mm,swift}'
end
