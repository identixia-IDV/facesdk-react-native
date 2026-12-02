import Foundation
import IdentixiaFaceEngine
import UIKit

/// Flutter channel `IdentixiaFaceSdk` → Face SDK 1.3.0 (`IdentixiaFaceEngine`).
public final class IdentixiaFaceSdkEngine {
  private let queue = DispatchQueue(label: "com.identixia.facesdk.flutter.bridge", qos: .userInitiated)
  private var activeSessions: [String: ActiveLivenessSession] = [:]
  private var trackers: [String: FaceTrackingSession] = [:]
  private let gallery = FaceGallery()

  public func invoke(method: String, arguments: [String: Any] = [:]) throws -> Any? {
        switch method {
        case "initialize":
          let args = arguments
          let key = (args["licenseKey"] as? String) ?? ""
          let threads = (args["threadCount"] as? Int) ?? 0
          let status = DispatchQueue.main.sync {
            var sem = DispatchSemaphore(value: 0)
            var out: SdkStatus = .notInitialized
            Task {
              out = await IdentixiaFaceSdk.initialize(config: FaceSdkConfig(licenseKey: key, threadCount: threads))
              sem.signal()
            }
            sem.wait()
            return out
          }
          return EngineBridge.status().merging(["initialized": status == .ready]) { $1 }

        case "close":
          DispatchQueue.main.sync {
            var sem = DispatchSemaphore(value: 0)
            Task { await IdentixiaFaceSdk.close(); sem.signal() }
            sem.wait()
          }
          return nil

        case "getStatus": return EngineBridge.status()
        case "getLicense": return EngineBridge.license()
        case "getCapabilities": return EngineBridge.capabilities()
        case "getVersionInfo": return EngineBridge.versionInfo()

        case "getMachineCode":
          let code = DispatchQueue.main.sync {
            var sem = DispatchSemaphore(value: 0)
            var out = ""
            Task { out = await IdentixiaFaceSdk.machineCode(); sem.signal() }
            sem.wait()
            return out
          }
          return code

        case "detect", "detectLargest":
          let args = arguments
          let options = EngineBridge.detectOptions(args["options"] as? String)
          let faces = try self.detect(args: args, options: options)
          if method == "detectLargest" {
            return faces.first
          } else {
            return faces
          }

        case "extractTemplate":
          let args = arguments
          let faceIndex = args["faceIndex"] as? Int ?? 0
          let options = EngineBridge.detectOptions(args["options"] as? String)
          let image = try EngineBridge.openImage(args)
          defer { image.close() }
          let faces = try self.awaitThrow { try await FaceDetector.detect(image, options: options) }
          guard faceIndex < faces.count else { throw FaceSdkError(.invalidImage, "Face index out of range") }
          let template = try self.awaitThrow { try await FaceRecognizer.extractTemplate(image, face: faces[faceIndex]) }
          return EngineBridge.templateB64(template)

        case "compare":
          let args = arguments
          let probe = try EngineBridge.template(from: args["probeTemplate"] as? String ?? "")
          let ref = try EngineBridge.template(from: args["referenceTemplate"] as? String ?? "")
          let score = try self.awaitThrow { try await FaceRecognizer.compare(probe, ref) }
          return Double(score)

        case "verify":
          let args = arguments
          let threshold = Float(args["matchThreshold"] as? Double ?? 0.80)
          let reference = try EngineBridge.template(from: args["referenceTemplate"] as? String ?? "")
          let image = try EngineBridge.openImage(args, key: "probeImageBase64")
          defer { image.close() }
          let vr = try self.awaitThrow {
            try await FaceRecognizer.verify(image, against: reference, policy: VerificationPolicy(matchThreshold: threshold))
          }
          return EngineBridge.verification(vr)

        case "checkLiveness":
          let image = try EngineBridge.openImage(arguments)
          defer { image.close() }
          let lr = try self.awaitThrow { try await PassiveLivenessEvaluator.evaluate(image) }
          return EngineBridge.liveness(lr)

        case "idvCheck":
          let args = arguments
          let threshold = Float(args["matchThreshold"] as? Double ?? 0.80)
          let requireLive = args["requireLiveness"] as? Bool ?? true
          let reference = try EngineBridge.template(from: args["referenceTemplate"] as? String ?? "")
          let image = try EngineBridge.openImage(args, key: "probeImageBase64")
          defer { image.close() }
          let idv = try self.awaitThrow {
            try await FaceIdvCheck.verifyAgainstTemplate(
              probeImage: image,
              reference: reference,
              verificationPolicy: VerificationPolicy(matchThreshold: threshold),
              requireLiveness: requireLive
            )
          }
          return EngineBridge.idv(idv)

        case "identify":
          let args = arguments
          let threshold = Float(args["matchThreshold"] as? Double ?? 0.80)
          let max = args["maxCandidates"] as? Int ?? 5
          try EngineBridge.loadGallery(json: args["gallery"] as? String, into: self.gallery)
          let image = try EngineBridge.openImage(args, key: "probeImageBase64")
          defer { image.close() }
          let ir = try self.awaitThrow {
            try await self.gallery.identify(probeImage: image, policy: VerificationPolicy(matchThreshold: threshold), maxCandidates: max)
          }
          return EngineBridge.identification(ir)

        case "activeLivenessStart":
          let id = UUID().uuidString
          let session = ActiveLivenessSession(policy: .default)
          session.start()
          self.activeSessions[id] = session
          return id

        case "activeLivenessSubmitFrame":
          let args = arguments
          guard let id = args["sessionId"] as? String, let session = self.activeSessions[id] else {
            throw FaceSdkError(.internalError, "Unknown active liveness session")
          }
          let image = try EngineBridge.openImage(args)
          defer { image.close() }
          let state = session.submit(image)
          return EngineBridge.activeState(state)

        case "activeLivenessCancel":
          let id = (arguments)?["sessionId"] as? String ?? ""
          self.activeSessions.removeValue(forKey: id)?.cancel()
          return nil

        case "activeLivenessGetState":
          let id = (arguments)?["sessionId"] as? String ?? ""
          guard let session = self.activeSessions[id] else { throw FaceSdkError(.internalError, "Unknown session") }
          return EngineBridge.activeState(session.state)

        case "activeLivenessGetResult":
          let id = (arguments)?["sessionId"] as? String ?? ""
          guard let session = self.activeSessions[id] else { throw FaceSdkError(.internalError, "Unknown session") }
          return EngineBridge.activeResult(session.result())

        case "trackerCreate":
          guard let tracker = FaceTrackingSession.create() else {
            throw FaceSdkError(.notInitialized, "Could not create tracker")
          }
          let id = UUID().uuidString
          self.trackers[id] = tracker
          return id

        case "trackerFeed":
          let args = arguments
          guard let id = args["trackerId"] as? String, let tracker = self.trackers[id] else {
            throw FaceSdkError(.internalError, "Unknown tracker")
          }
          let image = try EngineBridge.openImage(args)
          defer { image.close() }
          let hits = tracker.feed(image)
          return hits.map(EngineBridge.trackedFace)

        case "trackerSetName":
          let args = arguments
          guard let tracker = self.trackers[args["trackerId"] as? String ?? ""] else { throw FaceSdkError(.internalError, "Unknown tracker") }
          tracker.setName(Int64(args["trackId"] as? Int ?? 0), (args["name"] as? String) ?? "")
          return nil

        case "trackerName":
          let args = arguments
          guard let tracker = self.trackers[args["trackerId"] as? String ?? ""] else { throw FaceSdkError(.internalError, "Unknown tracker") }
          return tracker.name(Int64(args["trackId"] as? Int ?? 0))

        case "trackerLock", "trackerUnlock", "trackerPurge":
          let args = arguments
          guard let tracker = self.trackers[args["trackerId"] as? String ?? ""] else { throw FaceSdkError(.internalError, "Unknown tracker") }
          let trackId = Int64(args["trackId"] as? Int ?? 0)
          switch method {
          case "trackerLock": tracker.lock(trackId)
          case "trackerUnlock": tracker.unlock(trackId)
          default: tracker.purge(trackId)
          }
          return nil

        case "trackerTemplateFor":
          let args = arguments
          guard let tracker = self.trackers[args["trackerId"] as? String ?? ""] else { throw FaceSdkError(.internalError, "Unknown tracker") }
          let template = tracker.template(for: Int64(args["trackId"] as? Int ?? 0))
          return template.map(EngineBridge.templateB64 ?? "")

        case "trackerMatch":
          let args = arguments
          guard let tracker = self.trackers[args["trackerId"] as? String ?? ""] else { throw FaceSdkError(.internalError, "Unknown tracker") }
          let template = try EngineBridge.template(from: args["template"] as? String ?? "")
          let threshold = Float(args["threshold"] as? Double ?? 0.8)
          let max = args["maxCount"] as? Int ?? 5
          let hits = tracker.match(template, maxCount: max, threshold: threshold)
          return hits.map(EngineBridge.trackCandidate)

        case "trackerSave":
          let args = arguments
          guard let tracker = self.trackers[args["trackerId"] as? String ?? ""] else { throw FaceSdkError(.internalError, "Unknown tracker") }
          let path = args["filePath"] as? String ?? ""
          let ok = tracker.save(to: URL(fileURLWithPath: path))
          return ok

        case "trackerLoad":
          let args = arguments
          guard let tracker = self.trackers[args["trackerId"] as? String ?? ""] else { throw FaceSdkError(.internalError, "Unknown tracker") }
          let code = tracker.load(from: URL(fileURLWithPath: args["filePath"] as? String ?? ""))
          return code

        case "trackerClose":
          let id = (arguments)?["trackerId"] as? String ?? ""
          self.trackers.removeValue(forKey: id)?.close()
          return nil

        default:
          throw NSError(domain: "IdentixiaFaceSdk", code: -1, userInfo: [NSLocalizedDescriptionKey: "Not implemented"])
        }
      } catch {
        throw error
      }
    }
  }

  private func detect(args: [String: Any], options: DetectOptions) throws -> [[String: Any]] {
    let image = try EngineBridge.openImage(args)
    defer { image.close() }
    let faces = try awaitThrow { try await FaceDetector.detect(image, options: options) }
    return faces.map(EngineBridge.observation)
  }

  private func awaitThrow<T>(_ work: @escaping () async throws -> T) throws -> T {
    var out: Result<T, Error>?
    let sem = DispatchSemaphore(value: 0)
    Task {
      do { out = .success(try await work()) } catch { out = .failure(error) }
      sem.signal()
    }
    sem.wait()
    switch out {
    case .success(let v): return v
    case .failure(let e): throw e
    case .none: throw FaceSdkError(.internalError, "Engine call failed")
    }
  }

}