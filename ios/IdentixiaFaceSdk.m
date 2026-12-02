#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(IdentixiaFaceSdk, NSObject)

RCT_EXTERN_METHOD(call:(NSString *)method
                  params:(NSDictionary *)params
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

@end