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
/** Identixia Face SDK 1.3.0 — React Native API (`IdentixiaFaceSdk` native module). */
export declare const IdentixiaFaceSdk: {
    initialize: (licenseKey?: string, threadCount?: number) => Promise<unknown>;
    close: () => Promise<unknown>;
    getStatus: () => Promise<Record<string, unknown>>;
    getLicense: () => Promise<Record<string, unknown>>;
    getCapabilities: () => Promise<Record<string, unknown>>;
    getVersionInfo: () => Promise<Record<string, unknown>>;
    getMachineCode: () => Promise<string>;
    detect: (imageBase64: string, options?: Record<string, unknown>) => Promise<unknown>;
    detectLargest: (imageBase64: string, options?: Record<string, unknown>) => Promise<unknown>;
    extractTemplate: (imageBase64: string, faceIndex?: number, options?: Record<string, unknown>) => Promise<string>;
    compare: (probeTemplate: string, referenceTemplate: string) => Promise<number>;
    verify: (probeImageBase64: string, referenceTemplate: string, matchThreshold?: number) => Promise<unknown>;
    checkLiveness: (imageBase64: string) => Promise<unknown>;
    idvCheck: (probeImageBase64: string, referenceTemplate: string, requireLiveness?: boolean, matchThreshold?: number) => Promise<unknown>;
    identify: (probeImageBase64: string, gallery: unknown[], matchThreshold?: number, maxCandidates?: number) => Promise<unknown>;
    activeLivenessStart: (policy?: Record<string, unknown>) => Promise<string>;
    activeLivenessSubmitFrame: (sessionId: string, imageBase64: string) => Promise<unknown>;
    activeLivenessCancel: (sessionId: string) => Promise<unknown>;
    activeLivenessGetState: (sessionId: string) => Promise<unknown>;
    activeLivenessGetResult: (sessionId: string) => Promise<unknown>;
    trackerCreate: () => Promise<string>;
    trackerFeed: (trackerId: string, imageBase64: string) => Promise<unknown>;
    trackerSetName: (trackerId: string, trackId: number, name: string) => Promise<unknown>;
    trackerName: (trackerId: string, trackId: number) => Promise<string>;
    trackerLock: (trackerId: string, trackId: number) => Promise<unknown>;
    trackerUnlock: (trackerId: string, trackId: number) => Promise<unknown>;
    trackerPurge: (trackerId: string, trackId: number) => Promise<unknown>;
    trackerTemplateFor: (trackerId: string, trackId: number) => Promise<string>;
    trackerMatch: (trackerId: string, template: string, threshold?: number, maxCount?: number) => Promise<unknown>;
    trackerSave: (trackerId: string, filePath: string) => Promise<boolean>;
    trackerLoad: (trackerId: string, filePath: string) => Promise<number>;
    trackerClose: (trackerId: string) => Promise<unknown>;
    /** Capture one face with the SDK's capture screen (shutter gated on a single face). */
    startCaptureFlow: (options?: {
        lens?: FaceFlowLens;
        guidance?: string;
    }) => Promise<FaceFlowResult>;
    /** Capture a face and score passive liveness with the SDK's liveness screen. */
    startLivenessFlow: (options?: {
        lens?: FaceFlowLens;
        livenessThreshold?: number;
    }) => Promise<FaceFlowResult>;
    /** Run a challenge-response session with the SDK's active liveness screen. */
    startActiveLivenessFlow: (options?: {
        lens?: FaceFlowLens;
        livenessThreshold?: number;
        challengeCount?: number;
        randomize?: boolean;
        autoRestart?: boolean;
    }) => Promise<FaceFlowResult>;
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
    }) => Promise<FaceFlowResult>;
};
export default IdentixiaFaceSdk;
//# sourceMappingURL=index.d.ts.map