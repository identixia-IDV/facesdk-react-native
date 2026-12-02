import Foundation
import React

@objc(IdentixiaFaceSdk)
final class IdentixiaFaceSdkModule: NSObject, RCTBridgeModule {
  @objc static func moduleName() -> String { "IdentixiaFaceSdk" }
  private let engine = IdentixiaFaceSdkEngine()
  private let queue = DispatchQueue(label: "com.identixia.facesdk.rn.module", qos: .userInitiated)

  @objc static func requiresMainQueueSetup() -> Bool { false }

  @objc func call(
    _ method: String,
    params: NSDictionary,
    resolve: @escaping RCTPromiseResolveBlock,
    reject: @escaping RCTPromiseRejectBlock
  ) {
    let args = params as? [String: Any] ?? [:]
    queue.async {
      do {
        let out = try self.engine.invoke(method: method, arguments: args)
        resolve(out)
      } catch {
        reject("E_ENGINE", error.localizedDescription, error)
      }
    }
  }
}