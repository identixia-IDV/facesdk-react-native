require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name         = "identixia-facesdk"
  s.version      = package["version"]
  s.summary      = "Identixia Face LX 1.3.0 React Native bindings"
  s.homepage     = "https://identixia.com"
  s.license      = { :type => "MIT", :file => "LICENSE" }
  s.authors      = { "Identixia" => "contact@identixia.com" }
  s.platforms    = { :ios => "15.0" }
  s.source       = { :git => "https://github.com/identixia-IDV/facesdk-react-native.git", :tag => "#{s.version}" }
  s.source_files = "ios/**/*.{h,m,mm,swift}"
  s.dependency "React-Core"
  s.swift_version = "5.9"
  s.pod_target_xcconfig = {
    "DEFINES_MODULE" => "YES",
    "SWIFT_INCLUDE_PATHS" => "$(inherited)",
  }
  # Link IdentixiaFaceEngine via Xcode SPM in the host app / use RN autolinking + Pod post_install hook.
  # Consumers add: https://github.com/identixia-IDV/facesdk-ios.git @ 1.3.0 (product IdentixiaFaceEngine).
end