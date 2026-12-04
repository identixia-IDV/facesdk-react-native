import Foundation
import IdentixiaFaceUI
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

    // A ready-made UI flow is presented on the main actor and reports back later.
    if Self.flowMethods.contains(method) {
      Task { @MainActor in self.startFlow(method, args, resolve) }
      return
    }

    queue.async {
      do {
        let out = try self.engine.invoke(method: method, arguments: args)
        resolve(out)
      } catch {
        reject("E_ENGINE", error.localizedDescription, error)
      }
    }
  }

  // ---- ready-made native UI flows ---------------------------------------

  private static let flowMethods: Set<String> = [
    "startCaptureFlow",
    "startLivenessFlow",
    "startActiveLivenessFlow",
    "startVerificationFlow",
  ]

  /// Present one of the SDK's ready-made flows. The SwiftUI screen lives in
  /// IdentixiaFaceUI, so React Native shows exactly what the native sample shows.
  @MainActor
  private func startFlow(
    _ method: String,
    _ args: [String: Any],
    _ resolve: @escaping RCTPromiseResolveBlock
  ) {
    let flow: String
    switch method {
    case "startLivenessFlow": flow = FaceFlowPresenter.liveness
    case "startActiveLivenessFlow": flow = FaceFlowPresenter.activeLiveness
    case "startVerificationFlow": flow = FaceFlowPresenter.verification
    default: flow = FaceFlowPresenter.capture
    }

    FaceFlowPresenter.present(flow: flow, argsJSON: Self.encodeArgs(args)) { json in
      resolve(Self.inlineCapturedImage(json))
    }
  }

  private static func encodeArgs(_ args: [String: Any]) -> String? {
    guard
      let data = try? JSONSerialization.data(withJSONObject: args),
      let json = String(data: data, encoding: .utf8)
    else { return nil }
    return json
  }

  /// The capture flow hands back a file path so a full-resolution frame never crosses the
  /// bridge as a string. JS wants bytes, so swap it for base64 here and drop the file.
  private static func inlineCapturedImage(_ json: String) -> String {
    guard
      let data = json.data(using: .utf8),
      var object = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
      var value = object["value"] as? [String: Any],
      let path = value["imagePath"] as? String,
      let bytes = FileManager.default.contents(atPath: path)
    else { return json }

    value["imageBase64"] = bytes.base64EncodedString()
    value.removeValue(forKey: "imagePath")
    try? FileManager.default.removeItem(atPath: path)
    object["value"] = value

    guard
      let out = try? JSONSerialization.data(withJSONObject: object),
      let encoded = String(data: out, encoding: .utf8)
    else { return json }
    return encoded
  }
}
