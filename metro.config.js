const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const path = require("path");

const config = getDefaultConfig(__dirname);

// Fix pretty-format subpath resolution issue with package exports
config.resolver.unstable_enablePackageExports = false;

// Force axios to use the browser build instead of the Node.js build
config.resolver.resolverMainFields = ["react-native", "browser", "main"];

// On web, stub out react-native-maps and its native internals (not supported on web)
config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  // Force axios browser build
  "axios": path.resolve(__dirname, "node_modules/axios/dist/browser/axios.cjs"),
};

const originalResolver = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Force axios to use browser build (node build requires crypto/http/url which don't exist in RN)
  if (moduleName === "axios") {
    return {
      filePath: path.resolve(__dirname, "node_modules/axios/dist/browser/axios.cjs"),
      type: "sourceFile",
    };
  }

  // Fix pretty-format subpath resolution (./plugins/AsymmetricMatcher etc.)
  if (
    moduleName.startsWith("./plugins/") &&
    context.originModulePath.includes("pretty-format")
  ) {
    const pluginName = moduleName.replace("./plugins/", "");
    return {
      filePath: path.join(
        __dirname,
        "node_modules/pretty-format/build/plugins",
        pluginName + ".js",
      ),
      type: "sourceFile",
    };
  }

  if (platform === "web") {
    if (
      moduleName === "react-native-maps" ||
      moduleName.startsWith("react-native-maps/") ||
      moduleName.includes("codegenNativeCommands") ||
      moduleName.includes("codegenNativeComponent")
    ) {
      return { type: "empty" };
    }
  }
  if (originalResolver) {
    return originalResolver(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = withNativeWind(config, { input: "./global.css" });
