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

Add SPM package `https://github.com/identixia-IDV/facesdk-ios.git` **1.3.0** (product **IdentixiaFaceEngine**) to the host app, then `pod install`.

## Usage

```ts
import { IdentixiaFaceSdk } from '@identixia/facesdk';

await IdentixiaFaceSdk.initialize('YOUR_LICENSE');
const status = await IdentixiaFaceSdk.getStatus();
```

## Demo

[face-recognition-liveness-sdk-react-native](https://github.com/identixia-IDV/face-recognition-liveness-sdk-react-native)
