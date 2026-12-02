require "json"
package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name         = "identixia-facesdk"
  s.version      = package["version"]
  s.summary      = "Identixia Face LX React Native bindings"
  s.homepage     = "https://github.com/identixia-IDV/facesdk-react-native"
  s.license      = { :type => "MIT", :file => "LICENSE" }
  s.authors      = { "Identixia" => "contact@identixia.com" }
  s.platforms    = { :ios => "15.0" }
  s.source       = { :git => "https://github.com/identixia-IDV/facesdk-react-native.git", :tag => "v#{s.version}" }
  s.swift_version = "5.9"
  s.static_framework = true

  s.prepare_command = <<-CMD
    bash ios/Scripts/fetch_facesdk_ios.sh
  CMD

  s.subspec "Engine" do |e|
    e.source_files = "ios/Vendor/IdentixiaFaceEngine/**/*.swift"
    e.vendored_frameworks = [
      "ios/Frameworks/facefullsdk.xcframework",
      "ios/Frameworks/IxCoreFaceSDK.xcframework",
      "ios/Frameworks/IxPadPlugin.xcframework",
      "ios/Frameworks/FaceDetect.xcframework",
    ]
    e.pod_target_xcconfig = {
      "DEFINES_MODULE" => "YES",
      "PRODUCT_MODULE_NAME" => "IdentixiaFaceEngine",
    }
  end

  s.subspec "Plugin" do |p|
    p.source_files = "ios/*.{h,m,mm,swift}"
    p.exclude_files = ["ios/Vendor/**/*", "ios/Frameworks/**/*", "ios/Scripts/**/*"]
    p.dependency "React-Core"
    p.dependency "identixia-facesdk/Engine"
    p.pod_target_xcconfig = { "DEFINES_MODULE" => "YES" }
  end

  s.default_subspecs = "Engine", "Plugin"
end
