# @identixia/facesdk (React Native)

React Native **bindings only** for **Identixia Face LX 1.3.0-beta.3**.

| Layer | Package |
| --- | --- |
| Android | Maven `com.identixia:facesdk-bom:1.3.0` + `facesdk-engine` |
| iOS | SPM `https://github.com/identixia-IDV/facesdk-ios.git` `@ 1.3.0` → `IdentixiaFaceEngine` |
| This binder | `@identixia/facesdk` **1.3.0-beta.3** |

Do **not** vendor XCFrameworks or engine sources into this repo. Native upgrades ship via `facesdk-android` / `facesdk-ios`.

## Install

```json
"@identixia/facesdk": "github:identixia-IDV/facesdk-react-native#v1.3.0-beta.3"
```

### Android

Set `gpr.user` / `gpr.key` for GitHub Packages (`facesdk-android`).

### iOS

This pod is **bindings only** — it does not ship XCFrameworks or engine Swift sources.

1. `pod install` (autolinking pulls `identixia-facesdk`).
2. Link **`facesdk-ios` @ 1.3.0** → product **`IdentixiaFaceEngine`** on the app target:

   ```bash
   ruby node_modules/@identixia/facesdk/ios/Scripts/add_facesdk_ios_spm.rb ios
   ```

   Or add the SPM package manually in Xcode (**File → Add Package Dependencies**).

Optional: resolve the binder itself via root `Package.swift` when your iOS host uses SPM instead of CocoaPods for native modules.

## Usage

```ts
import { IdentixiaFaceSdk } from '@identixia/facesdk';

await IdentixiaFaceSdk.initialize('YOUR_LICENSE');
const status = await IdentixiaFaceSdk.getStatus();
```

## Demo

[face-recognition-liveness-sdk-react-native](https://github.com/identixia-IDV/face-recognition-liveness-sdk-react-native)
