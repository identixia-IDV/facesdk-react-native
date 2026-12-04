"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.default = exports.IdentixiaFaceSdk = void 0;
var _reactNative = require("react-native");
const LINKING_ERROR = "The package '@identixia/facesdk' doesn't seem to be linked. Make sure you rebuilt the app after installing the package.";
const NativeIdentixiaFaceSdk = _reactNative.NativeModules.IdentixiaFaceSdk ? _reactNative.NativeModules.IdentixiaFaceSdk : new Proxy({}, {
  get() {
    throw new Error(LINKING_ERROR);
  }
});
async function invoke(method, params) {
  return await NativeIdentixiaFaceSdk.call(method, params ?? {});
}

/** How a ready-made native UI flow ended. */

/**
 * The result of a flow presented by the SDK's own native UI.
 *
 * `value` carries the same shapes the engine calls already return, so `checkLiveness`
 * and `startLivenessFlow` can share one parser. Cancellation is an outcome, not a
 * failure: a user who backs out has not hit an error.
 */

function parseFlowResult(raw) {
  let envelope = {};
  if (typeof raw === 'string' && raw.length > 0) {
    try {
      const decoded = JSON.parse(raw);
      if (decoded && typeof decoded === 'object') envelope = decoded;
    } catch {
      /* fall through to the cancelled default */
    }
  } else if (raw && typeof raw === 'object') {
    envelope = raw;
  }
  const statusRaw = String(envelope.status ?? '');
  const status = statusRaw === 'success' ? 'success' : statusRaw === 'failure' ? 'failure' : 'cancelled';
  const value = envelope.value && typeof envelope.value === 'object' ? envelope.value : {};
  return {
    status,
    value,
    error: String(envelope.error ?? ''),
    message: String(envelope.message ?? ''),
    imageBase64: typeof value.imageBase64 === 'string' ? value.imageBase64 : undefined,
    face: value.face && typeof value.face === 'object' ? value.face : undefined,
    live: typeof value.live === 'boolean' ? value.live : undefined,
    score: typeof value.score === 'number' ? value.score : undefined,
    matched: typeof value.matched === 'boolean' ? value.matched : undefined,
    similarity: typeof value.similarityScore === 'number' ? value.similarityScore : undefined,
    passed: typeof value.passed === 'boolean' ? value.passed : undefined
  };
}
async function flow(method, params) {
  return parseFlowResult(await invoke(method, params));
}

/** Identixia Face SDK 1.3.0 — React Native API (`IdentixiaFaceSdk` native module). */
const IdentixiaFaceSdk = exports.IdentixiaFaceSdk = {
  initialize: (licenseKey = '', threadCount = 0) => invoke('initialize', {
    licenseKey,
    threadCount
  }),
  close: () => invoke('close'),
  getStatus: () => invoke('getStatus'),
  getLicense: () => invoke('getLicense'),
  getCapabilities: () => invoke('getCapabilities'),
  getVersionInfo: () => invoke('getVersionInfo'),
  getMachineCode: () => invoke('getMachineCode'),
  detect: (imageBase64, options) => invoke('detect', {
    imageBase64,
    options: options ? JSON.stringify(options) : undefined
  }),
  detectLargest: (imageBase64, options) => invoke('detectLargest', {
    imageBase64,
    options: options ? JSON.stringify(options) : undefined
  }),
  extractTemplate: (imageBase64, faceIndex = 0, options) => invoke('extractTemplate', {
    imageBase64,
    faceIndex,
    options: options ? JSON.stringify(options) : undefined
  }),
  compare: (probeTemplate, referenceTemplate) => invoke('compare', {
    probeTemplate,
    referenceTemplate
  }),
  verify: (probeImageBase64, referenceTemplate, matchThreshold = 0.80) => invoke('verify', {
    probeImageBase64,
    referenceTemplate,
    matchThreshold
  }),
  checkLiveness: imageBase64 => invoke('checkLiveness', {
    imageBase64
  }),
  idvCheck: (probeImageBase64, referenceTemplate, requireLiveness = true, matchThreshold = 0.80) => invoke('idvCheck', {
    probeImageBase64,
    referenceTemplate,
    requireLiveness,
    matchThreshold
  }),
  identify: (probeImageBase64, gallery, matchThreshold = 0.80, maxCandidates = 5) => invoke('identify', {
    probeImageBase64,
    gallery: JSON.stringify(gallery),
    matchThreshold,
    maxCandidates
  }),
  activeLivenessStart: policy => invoke('activeLivenessStart', policy ? {
    policy: JSON.stringify(policy)
  } : {}),
  activeLivenessSubmitFrame: (sessionId, imageBase64) => invoke('activeLivenessSubmitFrame', {
    sessionId,
    imageBase64
  }),
  activeLivenessCancel: sessionId => invoke('activeLivenessCancel', {
    sessionId
  }),
  activeLivenessGetState: sessionId => invoke('activeLivenessGetState', {
    sessionId
  }),
  activeLivenessGetResult: sessionId => invoke('activeLivenessGetResult', {
    sessionId
  }),
  trackerCreate: () => invoke('trackerCreate'),
  trackerFeed: (trackerId, imageBase64) => invoke('trackerFeed', {
    trackerId,
    imageBase64
  }),
  trackerSetName: (trackerId, trackId, name) => invoke('trackerSetName', {
    trackerId,
    trackId,
    name
  }),
  trackerName: (trackerId, trackId) => invoke('trackerName', {
    trackerId,
    trackId
  }),
  trackerLock: (trackerId, trackId) => invoke('trackerLock', {
    trackerId,
    trackId
  }),
  trackerUnlock: (trackerId, trackId) => invoke('trackerUnlock', {
    trackerId,
    trackId
  }),
  trackerPurge: (trackerId, trackId) => invoke('trackerPurge', {
    trackerId,
    trackId
  }),
  trackerTemplateFor: (trackerId, trackId) => invoke('trackerTemplateFor', {
    trackerId,
    trackId
  }),
  trackerMatch: (trackerId, template, threshold = 0.8, maxCount = 5) => invoke('trackerMatch', {
    trackerId,
    template,
    threshold,
    maxCount
  }),
  trackerSave: (trackerId, filePath) => invoke('trackerSave', {
    trackerId,
    filePath
  }),
  trackerLoad: (trackerId, filePath) => invoke('trackerLoad', {
    trackerId,
    filePath
  }),
  trackerClose: trackerId => invoke('trackerClose', {
    trackerId
  }),
  // Ready-made native UI flows ---------------------------------------------
  //
  // These present the SDK's own Compose / SwiftUI screens, so a React Native app
  // shows exactly the UI the native samples show. The engine calls above stay
  // available for apps that draw their own camera UI.

  /** Capture one face with the SDK's capture screen (shutter gated on a single face). */
  startCaptureFlow: options => flow('startCaptureFlow', {
    lens: options?.lens ?? 'front',
    ...(options?.guidance ? {
      guidance: options.guidance
    } : {})
  }),
  /** Capture a face and score passive liveness with the SDK's liveness screen. */
  startLivenessFlow: options => flow('startLivenessFlow', {
    lens: options?.lens ?? 'front',
    ...(options?.livenessThreshold != null ? {
      livenessThreshold: options.livenessThreshold
    } : {})
  }),
  /** Run a challenge-response session with the SDK's active liveness screen. */
  startActiveLivenessFlow: options => flow('startActiveLivenessFlow', {
    lens: options?.lens ?? 'front',
    autoRestart: options?.autoRestart ?? false,
    ...(options?.livenessThreshold != null ? {
      livenessThreshold: options.livenessThreshold
    } : {}),
    ...(options?.challengeCount != null ? {
      challengeCount: options.challengeCount
    } : {}),
    ...(options?.randomize != null ? {
      randomize: options.randomize
    } : {})
  }),
  /**
   * Capture a face and verify it against `referenceTemplate`.
   *
   * With `requireLiveness` on, a probe that fails liveness never reaches the
   * comparison — a presentation attack that matches is still an attack.
   */
  startVerificationFlow: options => flow('startVerificationFlow', {
    referenceTemplate: options.referenceTemplate,
    lens: options.lens ?? 'front',
    requireLiveness: options.requireLiveness ?? true,
    ...(options.matchThreshold != null ? {
      matchThreshold: options.matchThreshold
    } : {}),
    ...(options.livenessThreshold != null ? {
      livenessThreshold: options.livenessThreshold
    } : {})
  })
};
var _default = exports.default = IdentixiaFaceSdk;
//# sourceMappingURL=index.js.map