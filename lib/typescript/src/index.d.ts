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
};
export default IdentixiaFaceSdk;
//# sourceMappingURL=index.d.ts.map