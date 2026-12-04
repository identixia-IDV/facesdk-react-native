// swift-tools-version: 5.9
// React Native bindings only. Engine via facesdk-ios @ 1.3.0 → IdentixiaFaceEngine.
// Host apps using CocoaPods must also link facesdk-ios SPM (see README / ios/Scripts).

import PackageDescription

let package = Package(
    name: "IdentixiaFaceSdkReactNative",
    platforms: [.iOS(.v15)],
    products: [
        .library(name: "IdentixiaFaceSdkReactNative", targets: ["IdentixiaFaceSdkReactNative"]),
    ],
    dependencies: [
        .package(url: "https://github.com/identixia-IDV/facesdk-ios.git", exact: "1.3.0"),
    ],
    targets: [
        .target(
            name: "IdentixiaFaceSdkReactNative",
            dependencies: [
                .product(name: "IdentixiaFaceEngine", package: "facesdk-ios"),
                // Ready-made SwiftUI flows, presented by FaceFlowPresenter.
                .product(name: "IdentixiaFaceUI", package: "facesdk-ios"),
            ],
            path: "ios",
            exclude: ["Scripts", "Vendor", "Frameworks"],
            sources: [
                "EngineBridge.swift",
                "IdentixiaFaceSdkEngine.swift",
                "IdentixiaFaceSdkModule.swift",
                "IdentixiaFaceSdk.m",
            ]
        ),
    ]
)