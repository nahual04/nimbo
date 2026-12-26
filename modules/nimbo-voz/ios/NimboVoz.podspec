Pod::Spec.new do |s|
  s.name           = 'NimboVoz'
  s.version        = '1.0.0'
  s.summary        = 'Convierte frases en sonidos de notificación con la voz elegida'
  s.author         = 'Nimbo'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
