#!/usr/bin/env ruby
# Links facesdk-ios SPM (IdentixiaFaceEngine) on the host app target after pod install.
# Usage: ruby node_modules/@identixia/facesdk/ios/Scripts/add_facesdk_ios_spm.rb ios
require 'xcodeproj'

ios_dir = File.expand_path(ARGV[0] || '.')
proj_path = Dir[File.join(ios_dir, '*.xcodeproj')].reject { |p| p.include?('Pods') }.first
abort('No app .xcodeproj under ios/ (expected React Native ios/*.xcodeproj)') unless proj_path

PACKAGE_URL = 'https://github.com/identixia-IDV/facesdk-ios.git'
PACKAGE_VERSION = '1.3.0'
PRODUCT_NAME = 'IdentixiaFaceEngine'

project = Xcodeproj::Project.open(proj_path)
root = project.root_object

pkg = root.package_references.find do |ref|
  ref.respond_to?(:repositoryURL) && ref.repositoryURL == PACKAGE_URL
end

unless pkg
  pkg = project.new(Xcodeproj::Project::Object::XCRemoteSwiftPackageReference)
  pkg.repositoryURL = PACKAGE_URL
  pkg.requirement = { 'kind' => 'exactVersion', 'version' => PACKAGE_VERSION }
  root.package_references << pkg
end

app = project.targets.find { |t| t.respond_to?(:product_type) && t.product_type == 'com.apple.product-type.application' }
unless app
  warn 'No application target in iOS project'
  exit 0
end

linked = app.package_product_dependencies.find do |dep|
  dep.respond_to?(:product_name) && dep.product_name == PRODUCT_NAME
end

unless linked
  dep = project.new(Xcodeproj::Project::Object::XCSwiftPackageProductDependency)
  dep.product_name = PRODUCT_NAME
  dep.package = pkg
  app.package_product_dependencies << dep
end

project.save
puts "[@identixia/facesdk] Linked SPM #{PRODUCT_NAME} @ #{PACKAGE_VERSION}"