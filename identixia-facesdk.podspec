require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name         = "identixia-facesdk"
  s.version      = package["version"]
  s.summary      = "Identixia Face LX React Native bindings (bindings only)"
  s.homepage     = "https://github.com/identixia-IDV/facesdk-react-native"
  s.license      = { :type => "MIT", :file => "LICENSE" }
  s.authors      = { "Identixia" => "contact@identixia.com" }
  s.platforms    = { :ios => "15.0" }
  s.source       = { :git => "https://github.com/identixia-IDV/facesdk-react-native.git", :tag => "v#{s.version}" }
  s.source_files = "ios/*.{h,m,mm,swift}"
  s.exclude_files = "ios/Scripts/**/*", "ios/Vendor/**/*", "ios/Frameworks/**/*"
  s.dependency "React-Core"
  s.swift_version = "5.9"
  s.pod_target_xcconfig = {
    "DEFINES_MODULE" => "YES",
    "SWIFT_INCLUDE_PATHS" => "$(inherited)",
  }
  # Link IdentixiaFaceEngine via Xcode SPM on the host app:
  # https://github.com/identixia-IDV/facesdk-ios.git @ 1.3.0 (product IdentixiaFaceEngine).
  # Android: com.identixia:facesdk-bom:1.3.0 + facesdk-engine (GitHub Packages).
end
