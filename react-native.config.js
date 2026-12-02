module.exports = {
  dependency: {
    platforms: {
      android: {
        sourceDir: './android',
        packageImportPath: 'import com.identixia.facesdk.IdentixiaFaceSdkPackage;',
        packageInstance: 'new IdentixiaFaceSdkPackage()',
      },
      ios: {
        podspecPath: './identixia-facesdk.podspec',
      },
    },
  },
};