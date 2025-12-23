// This shim satisfies the build system when libraries try to require('crypto')
// for Node.js compatibility. We export an empty object as the browser
// uses window.crypto (Web Crypto API) and we don't want to bundle Node's crypto polyfill.
export default {};
