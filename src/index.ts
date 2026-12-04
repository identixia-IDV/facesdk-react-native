import { NativeModules } from 'react-native';

const LINKING_ERROR =
  "The package '@identixia/facesdk' doesn't seem to be linked. Make sure you rebuilt the app after installing the package.";

type Native = {
  call(method: string, params?: Record<string, unknown>): Promise<unknown>;
};

const NativeIdentixiaFaceSdk: Native = NativeModules.IdentixiaFaceSdk
  ? NativeModules.IdentixiaFaceSdk
  : new Proxy(
      {},
      {
        get() {
          throw new Error(LINKING_ERROR);
        },
      },
    ) as Native;

async function invoke<T = unknown>(
  method: string,
  params?: Record<string, unknown>,
): Promise<T> {
  return (await NativeIdentixiaFaceSdk.call(method, params ?? {})) as T;
}


/** How a ready-made native UI flow ended. */
export type FaceFlowStatus = 'success' | 'cancelled' | 'failure';

/**
 * The result of a flow presented by the SDK's own native UI.
 *
 * `value` carries the same shapes the engine calls already return, so `checkLiveness`
 * and `startLivenessFlow` can share one parser. Cancellation is an outcome, not a
 * failure: a user who backs out has not hit an error.
 */
export type FaceFlowResult = {
  status: FaceFlowStatus;
  value: Record<string, unknown>;
  error: string;
  message: string;
  /** Capture flow: JPEG bytes of the frame, base64 encoded. */
  imageBase64?: string;
  /** Capture flow: the face found in the frame. */
  face?: Record<string, unknown>;
  /** Passive liveness flow. */
  live?: boolean;
  /** Passive liveness flow: 0..1. */
  score?: number;
  /** Verification flow. */
  matched?: boolean;
  /** Verification flow: 0..1 similarity. */
  similarity?: number;
  /** Active liveness flow. */
  passed?: boolean;
};

export type FaceFlowLens = 'front' | 'back';

function parseFlowResult(raw: unknown): FaceFlowResult {
  let envelope: Record<string, unknown> = {};
  if (typeof raw === 'string' && raw.length > 0) {
    try {
      const decoded = JSON.parse(raw);
      if (decoded && typeof decoded === 'object') envelope = decoded as Record<string, unknown>;
    } catch {
      /* fall through to the cancelled default */
    }
  } else if (raw && typeof raw === 'object') {
    envelope = raw as Record<string, unknown>;
  }

  const statusRaw = String(envelope.status ?? '');
  const status: FaceFlowStatus =
    statusRaw === 'success' ? 'success' : statusRaw === 'failure' ? 'failure' : 'cancelled';
  const value =
    envelope.value && typeof envelope.value === 'object'
      ? (envelope.value as Record<string, unknown>)
      : {};

  return {
    status,
    value,
    error: String(envelope.error ?? ''),
    message: String(envelope.message ?? ''),
    imageBase64: typeof value.imageBase64 === 'string' ? value.imageBase64 : undefined,
    face: value.face && typeof value.face === 'object' ? (value.face as Record<string, unknown>) : undefined,
    live: typeof value.live === 'boolean' ? value.live : undefined,
    score: typeof value.score === 'number' ? value.score : undefined,
    matched: typeof value.matched === 'boolean' ? value.matched : undefined,
    similarity: typeof value.similarityScore === 'number' ? value.similarityScore : undefined,
    passed: typeof value.passed === 'boolean' ? value.passed : undefined,
  };
}

async function flow(method: string, params: Record<string, unknown>): Promise<FaceFlowResult> {
  return parseFlowResult(await invoke(method, params));
}

/** Identixia Face SDK 1.3.0 — React Native API (`IdentixiaFaceSdk` native module). */
export const IdentixiaFaceSdk = {
  initialize: (licenseKey = '', threadCount = 0) =>
    invoke('initialize', { licenseKey, threadCount }),

  close: () => invoke('close'),

  getStatus: () => invoke<Record<string, unknown>>('getStatus'),
  getLicense: () => invoke<Record<string, unknown>>('getLicense'),
  getCapabilities: () => invoke<Record<string, unknown>>('getCapabilities'),
  getVersionInfo: () => invoke<Record<string, unknown>>('getVersionInfo'),
  getMachineCode: () => invoke<string>('getMachineCode'),

  detect: (imageBase64: string, options?: Record<string, unknown>) =>
    invoke('detect', { imageBase64, options: options ? JSON.stringify(options) : undefined }),

  detectLargest: (imageBase64: string, options?: Record<string, unknown>) =>
    invoke('detectLargest', { imageBase64, options: options ? JSON.stringify(options) : undefined }),

  extractTemplate: (imageBase64: string, faceIndex = 0, options?: Record<string, unknown>) =>
    invoke<string>('extractTemplate', {
      imageBase64,
      faceIndex,
      options: options ? JSON.stringify(options) : undefined,
    }),

  compare: (probeTemplate: string, referenceTemplate: string) =>
    invoke<number>('compare', { probeTemplate, referenceTemplate }),

  verify: (probeImageBase64: string, referenceTemplate: string, matchThreshold = 0.80) =>
    invoke('verify', { probeImageBase64, referenceTemplate, matchThreshold }),

  checkLiveness: (imageBase64: string) => invoke('checkLiveness', { imageBase64 }),

  idvCheck: (
    probeImageBase64: string,
    referenceTemplate: string,
    requireLiveness = true,
    matchThreshold = 0.80,
  ) =>
    invoke('idvCheck', {
      probeImageBase64,
      referenceTemplate,
      requireLiveness,
      matchThreshold,
    }),

  identify: (
    probeImageBase64: string,
    gallery: unknown[],
    matchThreshold = 0.80,
    maxCandidates = 5,
  ) =>
    invoke('identify', {
      probeImageBase64,
      gallery: JSON.stringify(gallery),
      matchThreshold,
      maxCandidates,
    }),

  activeLivenessStart: (policy?: Record<string, unknown>) =>
    invoke<string>('activeLivenessStart', policy ? { policy: JSON.stringify(policy) } : {}),

  activeLivenessSubmitFrame: (sessionId: string, imageBase64: string) =>
    invoke('activeLivenessSubmitFrame', { sessionId, imageBase64 }),

  activeLivenessCancel: (sessionId: string) =>
    invoke('activeLivenessCancel', { sessionId }),

  activeLivenessGetState: (sessionId: string) =>
    invoke('activeLivenessGetState', { sessionId }),

  activeLivenessGetResult: (sessionId: string) =>
    invoke('activeLivenessGetResult', { sessionId }),

  trackerCreate: () => invoke<string>('trackerCreate'),

  trackerFeed: (trackerId: string, imageBase64: string) =>
    invoke('trackerFeed', { trackerId, imageBase64 }),

  trackerSetName: (trackerId: string, trackId: number, name: string) =>
    invoke('trackerSetName', { trackerId, trackId, name }),

  trackerName: (trackerId: string, trackId: number) =>
    invoke<string>('trackerName', { trackerId, trackId }),

  trackerLock: (trackerId: string, trackId: number) =>
    invoke('trackerLock', { trackerId, trackId }),

  trackerUnlock: (trackerId: string, trackId: number) =>
    invoke('trackerUnlock', { trackerId, trackId }),

  trackerPurge: (trackerId: string, trackId: number) =>
    invoke('trackerPurge', { trackerId, trackId }),

  trackerTemplateFor: (trackerId: string, trackId: number) =>
    invoke<string>('trackerTemplateFor', { trackerId, trackId }),

  trackerMatch: (trackerId: string, template: string, threshold = 0.8, maxCount = 5) =>
    invoke('trackerMatch', { trackerId, template, threshold, maxCount }),

  trackerSave: (trackerId: string, filePath: string) =>
    invoke<boolean>('trackerSave', { trackerId, filePath }),

  trackerLoad: (trackerId: string, filePath: string) =>
    invoke<number>('trackerLoad', { trackerId, filePath }),

  trackerClose: (trackerId: string) => invoke('trackerClose', { trackerId }),

  // Ready-made native UI flows ---------------------------------------------
  //
  // These present the SDK's own Compose / SwiftUI screens, so a React Native app
  // shows exactly the UI the native samples show. The engine calls above stay
  // available for apps that draw their own camera UI.

  /** Capture one face with the SDK's capture screen (shutter gated on a single face). */
  startCaptureFlow: (options?: { lens?: FaceFlowLens; guidance?: string }) =>
    flow('startCaptureFlow', {
      lens: options?.lens ?? 'front',
      ...(options?.guidance ? { guidance: options.guidance } : {}),
    }),

  /** Capture a face and score passive liveness with the SDK's liveness screen. */
  startLivenessFlow: (options?: { lens?: FaceFlowLens; livenessThreshold?: number }) =>
    flow('startLivenessFlow', {
      lens: options?.lens ?? 'front',
      ...(options?.livenessThreshold != null
        ? { livenessThreshold: options.livenessThreshold }
        : {}),
    }),

  /** Run a challenge-response session with the SDK's active liveness screen. */
  startActiveLivenessFlow: (options?: {
    lens?: FaceFlowLens;
    livenessThreshold?: number;
    challengeCount?: number;
    randomize?: boolean;
    autoRestart?: boolean;
  }) =>
    flow('startActiveLivenessFlow', {
      lens: options?.lens ?? 'front',
      autoRestart: options?.autoRestart ?? false,
      ...(options?.livenessThreshold != null
        ? { livenessThreshold: options.livenessThreshold }
        : {}),
      ...(options?.challengeCount != null ? { challengeCount: options.challengeCount } : {}),
      ...(options?.randomize != null ? { randomize: options.randomize } : {}),
    }),

  /**
   * Capture a face and verify it against `referenceTemplate`.
   *
   * With `requireLiveness` on, a probe that fails liveness never reaches the
   * comparison — a presentation attack that matches is still an attack.
   */
  startVerificationFlow: (options: {
    referenceTemplate: string;
    lens?: FaceFlowLens;
    requireLiveness?: boolean;
    matchThreshold?: number;
    livenessThreshold?: number;
  }) =>
    flow('startVerificationFlow', {
      referenceTemplate: options.referenceTemplate,
      lens: options.lens ?? 'front',
      requireLiveness: options.requireLiveness ?? true,
      ...(options.matchThreshold != null ? { matchThreshold: options.matchThreshold } : {}),
      ...(options.livenessThreshold != null
        ? { livenessThreshold: options.livenessThreshold }
        : {}),
    }),

};

export default IdentixiaFaceSdk;