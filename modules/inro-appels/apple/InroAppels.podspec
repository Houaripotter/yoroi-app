Pod::Spec.new do |s|
  s.name           = 'InroAppels'
  s.version        = '1.0.0'
  s.summary        = 'Appels INRO Chat sur l ecran d appel de l iPhone'
  s.description    = 'CallKit et PushKit : le telephone sonne comme un vrai appel, meme app fermee'
  s.author         = 'INRO'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platform       = :ios, '16.4'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'CallKit', 'PushKit', 'AVFoundation', 'StoreKit'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = "**/*.{h,m,mm,swift}"
end
