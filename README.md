# @identixia/facesdk (React Native)

React Native bindings for **Identixia Face LX 1.3.0-beta.1**.

- **Native module:** `IdentixiaFaceSdk` (`call(method, params)` → same methods as Flutter)
- **Version:** 1.3.0-beta.1

## Install

```bash
yarn add @identixia/facesdk
# or
npm install @identixia/facesdk
```

From git:

```json
"@identixia/facesdk": "github:identixia-IDV/facesdk-react-native#v1.3.0-beta.1"
```

### Android

Add GitHub Packages credentials (`gpr.user` / `gpr.key`) and the Identixia Maven URL (see Flutter README). Autolinking registers `IdentixiaFaceSdkPackage`.

### iOS

Add SPM package `https://github.com/identixia-IDV/facesdk-ios.git` @ `1.3.0` (product **IdentixiaFaceEngine**) to the host app, then `pod install`.

## TypeScript

```ts
import { IdentixiaFaceSdk } from '@identixia/facesdk';

await IdentixiaFaceSdk.initialize('YOUR_LICENSE');
const status = await IdentixiaFaceSdk.getStatus();
```

## Push

```bash
git init
git remote add origin https://github.com/identixia-IDV/facesdk-react-native.git
git add .
git commit -m "Face LX 1.3.0-beta.1 React Native bindings"
git push -u origin main
git tag v1.3.0-beta.1 && git push origin v1.3.0-beta.1
```

## Demo

[face-recognition-liveness-sdk-react-native](../New_APPs/face-recognition-liveness-sdk-react-native)