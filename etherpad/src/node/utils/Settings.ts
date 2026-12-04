"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var Settings_exports = {};
__export(Settings_exports, {
  default: () => Settings_default,
  exportAvailable: () => exportAvailable,
  exportedForTestingOnly: () => exportedForTestingOnly,
  getEpVersion: () => getEpVersion,
  getGitCommit: () => getGitCommit,
  getPublicPrivacyBanner: () => getPublicPrivacyBanner,
  reloadSettings: () => reloadSettings,
  sofficeAvailable: () => sofficeAvailable,
  syncCjsExports: () => syncCjsExports
});
module.exports = __toCommonJS(Settings_exports);
var import_SettingsTree = require("./SettingsTree");
var absolutePaths = __toESM(require("./AbsolutePaths"));
var import_node_fs = __toESM(require("node:fs"));
var import_node_os = __toESM(require("node:os"));
var import_node_path = __toESM(require("node:path"));
var import_Cli = require("./Cli");
var import_jsonc_parser = require("jsonc-parser");
var import_log4js = __toESM(require("log4js"));
var import_node_crypto = require("node:crypto");
var import_randomstring = __toESM(require("./randomstring"));
var import_underscore = __toESM(require("underscore"));
const suppressDisableMsg = " -- To suppress these warning messages change suppressErrorsInPadText to true in your settings.json\n";
const logger = import_log4js.default.getLogger("settings");
const nonSettings = [
  "credentialsFilename",
  "settingsFilename"
];
const defaultLogConfig = /* @__PURE__ */ __name((level, layoutType) => ({
  appenders: { console: { type: "console", layout: { type: layoutType } } },
  categories: {
    default: { appenders: ["console"], level }
  }
}), "defaultLogConfig");
const defaultLogLevel = "INFO";
const defaultLogLayoutType = "colored";
const initLogging = /* @__PURE__ */ __name((config) => {
  import_log4js.default.configure(config);
  import_log4js.default.getLogger("console");
  console.debug = logger.debug.bind(logger);
  console.log = logger.info.bind(logger);
  console.warn = logger.warn.bind(logger);
  console.error = logger.error.bind(logger);
}, "initLogging");
initLogging(defaultLogConfig(defaultLogLevel, defaultLogLayoutType));
const parseSettings = /* @__PURE__ */ __name((settingsFilename, isSettings) => {
  let settingsStr = "";
  let settingsType, notFoundMessage, notFoundFunction;
  if (isSettings) {
    settingsType = "settings";
    notFoundMessage = "Continuing using defaults!";
    notFoundFunction = logger.warn.bind(logger);
  } else {
    settingsType = "credentials";
    notFoundMessage = "Ignoring.";
    notFoundFunction = logger.info.bind(logger);
  }
  try {
    settingsStr = import_node_fs.default.readFileSync(settingsFilename).toString();
  } catch (e) {
    notFoundFunction(`No ${settingsType} file found in ${settingsFilename}. ${notFoundMessage}`);
    return null;
  }
  try {
    const errors = [];
    const settings2 = (0, import_jsonc_parser.parse)(settingsStr, errors, { allowTrailingComma: true });
    if (errors.length > 0) {
      const { error, offset } = errors[0];
      throw new Error(`${(0, import_jsonc_parser.printParseErrorCode)(error)} at offset ${offset}`);
    }
    if (settings2 === void 0) throw new Error("file is empty or not valid JSON");
    logger.info(`${settingsType} loaded from: ${settingsFilename}`);
    return lookupEnvironmentVariables(settings2);
  } catch (e) {
    logger.error(`There was an error processing your ${settingsType} file from ${settingsFilename}: ${e.message}`);
    process.exit(1);
  }
}, "parseSettings");
const getGitCommit = /* @__PURE__ */ __name(() => {
  let version = "";
  try {
    let rootPath = absolutePaths.findEtherpadRoot();
    if (import_node_fs.default.lstatSync(`${rootPath}/.git`).isFile()) {
      rootPath = import_node_fs.default.readFileSync(`${rootPath}/.git`, "utf8");
      rootPath = rootPath.split(" ").pop()?.trim() ?? "";
    } else {
      rootPath += "/.git";
    }
    const ref = import_node_fs.default.readFileSync(`${rootPath}/HEAD`, "utf-8");
    if (ref.startsWith("ref: ")) {
      const refPath = `${rootPath}/${ref.substring(5, ref.indexOf("\n"))}`;
      version = import_node_fs.default.readFileSync(refPath, "utf-8");
    } else {
      version = ref;
    }
    version = version.substring(0, 7);
  } catch (e) {
    logger.warn(`Can't get git version for server header
${e.message}`);
  }
  return version;
}, "getGitCommit");
const settings = {
  /* Root path of the installation */
  root: absolutePaths.findEtherpadRoot(),
  settingsFilename: absolutePaths.makeAbsolute(import_Cli.argv.settings || "settings.json"),
  credentialsFilename: absolutePaths.makeAbsolute(import_Cli.argv.credentials || "credentials.json"),
  /**
   * The app title, visible e.g. in the browser window
   */
  title: "Etherpad",
  /**
   * Whether to show recent pads on the homepage
   */
  showRecentPads: true,
  /**
   * Pathname of the favicon you want to use. If null, the skin's favicon is
   * used if one is provided by the skin, otherwise the default Etherpad favicon
   * is used. If this is a relative path it is interpreted as relative to the
   * Etherpad root directory.
   */
  favicon: null,
  /**
   * Canonical public origin of this Etherpad instance, e.g. "https://pad.example.com".
   * When set, it is used to build absolute URLs in server-rendered output (currently
   * the Open Graph / Twitter Card meta tags). When null, those URLs fall back to the
   * incoming request's protocol+host, which is safe when Host/X-Forwarded-Host
   * headers are trusted but should be configured explicitly in production to avoid
   * client-controlled origin values appearing in og:url / og:image.
   *
   * No trailing slash. Must include scheme.
   */
  publicURL: null,
  /**
   * Open Graph / Twitter Card metadata, served on the homepage, pad pages and
   * timeslider for nicer previews when a pad URL is shared in chat apps.
   *
   * description: when non-null, this exact string is used as og:description /
   *   twitter:description regardless of the visitor's negotiated language. Most
   *   crawlers (WhatsApp, Signal, Telegram, Slack, Facebook) don't send an
   *   Accept-Language header, so without an override they always see the
   *   English fallback — set this if your instance serves a non-English
   *   audience and you want a fixed blurb. Leave null to use Etherpad's
   *   built-in i18n catalog (key `pad.social.description`), which honours the
   *   visitor's Accept-Language and can be overridden per-language via the
   *   standard `customLocaleStrings` mechanism below.
   */
  socialMeta: {
    description: null
  },
  ttl: {
    AccessToken: 1 * 60 * 60,
    // 1 hour in seconds
    AuthorizationCode: 10 * 60,
    // 10 minutes in seconds
    ClientCredentials: 1 * 60 * 60,
    // 1 hour in seconds
    IdToken: 1 * 60 * 60,
    // 1 hour in seconds
    RefreshToken: 1 * 24 * 60 * 60
    // 1 day in seconds
  },
  updateServer: "https://static.etherpad.org",
  enableDarkMode: true,
  enablePadWideSettings: true,
  // Lets plugins (e.g. ep_plugin_helpers' padToggle / padSelect) ride the
  // existing padoptions broadcast/persist rail to store pad-wide options
  // under ep_* keys. Operators who want to lock plugin-driven pad-wide
  // state out can set this to false in settings.json.
  enablePluginPadOptions: true,
  allowPadDeletionByAllUsers: false,
  // Hides the one-time "Save your pad deletion token" modal for creators
  // without opening deletion to all users (issue #7996). The token is still
  // issued and still works — it just stops interrupting every new creator.
  suppressPadDeletionTokenModal: false,
  privacyBanner: {
    enabled: false,
    title: "Privacy notice",
    body: "This instance processes pad content on our servers. See the linked policy for retention and how to request erasure.",
    learnMoreUrl: null,
    dismissal: "dismissible"
  },
  privacy: {
    // Outbound calls. See PRIVACY.md.
    // Set to false to disable hourly version check (UpdateCheck.ts).
    updateCheck: true,
    // Set to false to disable plugin-catalog fetch from updateServer
    // (installer.ts). Manual install via CLI still works.
    pluginCatalog: true
  },
  /*
  * Skin name.
  *
  * Initialized to null, so we can spot an old configuration file and invite the
  * user to update it before falling back to the default.
  */
  skinName: null,
  skinVariants: "super-light-toolbar super-light-editor light-background",
  /**
   * The IP ep-lite should listen to
   */
  ip: "0.0.0.0",
  /**
   * The Port ep-lite should listen to
   */
  port: process.env.PORT || 9001,
  /**
   * Should we suppress Error messages from being in Pad Contents
   */
  suppressErrorsInPadText: false,
  /**
   * The SSL signed server key and the Certificate Authority's own certificate
   * default case: ep-lite does *not* use SSL. A signed server key is not required in this case.
   */
  ssl: false,
  /**
   * socket.io transport methods
   **/
  socketTransportProtocols: ["websocket", "polling"],
  socketIo: {
    /**
     * Maximum permitted client message size (in bytes).
     *
     * All messages from clients that are larger than this will be rejected. Large values make it
     * possible to paste large amounts of text, and plugins may require a larger value to work
     * properly, but increasing the value increases susceptibility to denial of service attacks
     * (malicious clients can exhaust memory).
     */
    maxHttpBufferSize: 1e6,
    /**
     * Extra browser origins (scheme://host[:port]) allowed to open the admin socket.io
     * namespaces (/settings, /pluginfw/installer). The admin UI on Etherpad's own origin
     * always works, behind any reverse proxy, without setting this. Only needed to let a
     * page on a different origin use the admin namespaces.
     */
    allowedOrigins: [],
    /**
     * Extra browser origins allowed to open pad sockets (the default socket.io
     * namespace) with the visitor's cookies. Etherpad's own pages, embedded
     * pads (cross-site iframes included) and non-browser clients never need
     * this. Origins in allowedOrigins are trusted here too.
     */
    padAllowedOrigins: [],
    /**
     * What to do with a pad socket opened by a page that is not Etherpad (a
     * sibling subdomain, or any site when cookies are SameSite=None):
     *   "anonymous" (default): connect, but ignore the browser's cookies, so
     *       the page gets a fresh anonymous author instead of the visitor's
     *       identity, group sessions or login.
     *   "reject": refuse the connection.
     *   "allow": trust the cookies regardless of origin (behaviour before
     *       3.3.21; not recommended).
     */
    crossOriginPadSockets: "anonymous"
  },
  /*
   The authentication method used by the server.
   The default value is sso
   If you want to use the old authentication system, change this to apikey
  */
  authenticationMethod: "sso",
  /*
  * The Type of the database
  */
  dbType: "rustydb",
  /**
   * This setting is passed with dbType to ueberDB to set up the database
   */
  dbSettings: null,
  /**
   * The default Text of a new pad
   */
  defaultPadText: [
    "Welcome to Etherpad!",
    "",
    "This pad text is synchronized as you type, so that everyone viewing this page sees the same text. This allows you to collaborate seamlessly on documents!",
    "",
    "Etherpad on Github: https://github.com/ether/etherpad"
  ].join("\n"),
  /**
   * The default Pad Settings for a user (Can be overridden by changing the setting
   */
  padOptions: {
    noColors: false,
    showControls: true,
    showChat: true,
    showLineNumbers: true,
    useMonospaceFont: false,
    userName: null,
    userColor: null,
    rtl: false,
    alwaysShowChat: false,
    chatAndUsers: false,
    lang: null,
    fadeInactiveAuthorColors: true,
    enforceReadableAuthorColors: true
  },
  /**
   * Wether to enable the /stats endpoint. The functionality in the admin menu is untouched for this.
   */
  enableMetrics: true,
  /**
   * Self-update subsystem (PR 1: tier 1 only).
   * Tier "off" disables the version check entirely. Default "notify" shows a banner when behind.
   */
  updates: {
    tier: "notify",
    source: "github",
    channel: "stable",
    installMethod: "auto",
    checkIntervalHours: 6,
    githubRepo: "ether/etherpad",
    // The /admin/update/status endpoint returns full info including currentVersion.
    // Default false matches existing behavior: the version is already exposed via /health.
    // Set true to require an authenticated admin session for the endpoint without
    // disabling the updater itself.
    requireAdminForStatus: false,
    // Tier 2+ knobs. Only meaningful at tier "manual" or higher.
    preApplyGraceMinutes: 0,
    drainSeconds: 60,
    rollbackHealthCheckSeconds: 60,
    diskSpaceMinMB: 500,
    requireSignature: false,
    trustedKeysPath: null,
    // Tier 4: night-window during which the scheduler may fire. Null disables tier 4 only.
    // Example: { start: "03:00", end: "05:00", tz: "local" } or tz: "utc".
    maintenanceWindow: null
  },
  /**
   * Admin OpenAPI document endpoint at /admin/openapi.json.
   *
   * Disabled by default per Etherpad's "new features behind a flag, off by
   * default" policy (see CONTRIBUTING.md). The codegen pipeline imports
   * generateAdminDefinition() in-process and does not depend on the route;
   * enable this only if you want third-party tooling (Postman, swagger-ui,
   * downstream clients) to consume the spec at runtime.
   */
  adminOpenAPI: {
    enabled: false
  },
  /**
   * Contact address for admin notifications (updates, future security advisories).
   * Null disables outbound mail from the updater.
   */
  adminEmail: null,
  /**
   * SMTP transport for outbound admin notifications. Null `host` keeps the
   * legacy log-only behaviour. Set `host`+`from` (and optionally `auth`) to
   * deliver via nodemailer. The dependency is lazy-loaded — installs without
   * a mail.host pay no runtime cost.
   */
  mail: {
    host: null,
    port: 587,
    secure: false,
    from: null,
    auth: null
  },
  /**
   * Whether certain shortcut keys are enabled for a user in the pad
   */
  padShortcutEnabled: {
    altF9: true,
    altC: true,
    delete: true,
    cmdShift2: true,
    return: true,
    esc: true,
    cmdS: true,
    tab: true,
    cmdZ: true,
    cmdY: true,
    cmdB: true,
    cmdI: true,
    cmdU: true,
    cmd5: true,
    cmdShiftL: true,
    cmdShiftN: true,
    cmdShift1: true,
    cmdShiftC: true,
    cmdShiftD: true,
    // duplicate current line(s) — issue #6433
    cmdShiftK: true,
    // delete current line(s) — issue #6433
    cmdH: true,
    ctrlHome: true,
    pageUp: true,
    pageDown: true
  },
  /**
   * The toolbar buttons and order.
   */
  toolbar: {
    left: [
      ["bold", "italic", "underline", "strikethrough"],
      ["orderedlist", "unorderedlist", "indent", "outdent"],
      ["undo", "redo"],
      ["clearauthorship"]
    ],
    right: [
      ["importexport", "timeslider", "savedrevision"],
      ["settings", "embed", "home"],
      ["showusers"]
    ],
    timeslider: [
      ["timeslider_export", "timeslider_settings", "timeslider_returnToPad"]
    ]
  },
  /**
   * A flag that requires any user to have a valid session (via the api) before accessing a pad
   */
  requireSession: false,
  /**
   * A flag that prevents users from creating new pads
   */
  editOnly: false,
  /**
   * Max age that responses will have (affects caching layer).
   */
  maxAge: 1e3 * 60 * 60 * 6,
  // 6 hours
  /**
   * A flag that shows if minification is enabled or not
   */
  minify: true,
  /**
   * The path of the libreoffice executable
   */
  soffice: null,
  /**
   * When true, the "Microsoft Word" export button downloads a .docx file (requires soffice).
   * Set to false to revert to legacy .doc output.
   */
  docxExport: true,
  /**
   * Extra font files the built-in (no-LibreOffice) PDF exporter may embed,
   * keyed by CSS font-family name. Empty by default: without it the exporter
   * maps every family onto pdfkit's built-in Helvetica/Times/Courier.
   */
  exportPdfFonts: {},
  /**
   * Should we support none natively supported file types on import?
   */
  allowUnknownFileEnds: true,
  /**
   * The log level of log4js
   */
  loglevel: defaultLogLevel,
  /**
   * The log layout type of log4js
   */
  logLayoutType: defaultLogLayoutType,
  /**
   * Disable IP logging
   */
  disableIPlogging: false,
  ipLogging: "anonymous",
  /**
   * Number of seconds to automatically reconnect pad
   */
  automaticReconnectionTimeout: 0,
  /**
   * Disable Load Testing
   */
  loadTest: false,
  /**
   * Expose extra Prometheus metrics designed for the scaling-dive load-test harness
   * (ether/etherpad#7756): etherpad_pad_users{padId}, etherpad_changeset_apply_duration_seconds,
   * etherpad_socket_emits_total{type}. Default false — enable only when running the harness so
   * production deployments aren't paying for instrumentation they don't use.
   */
  scalingDiveMetrics: false,
  /**
   * Disable dump of objects preventing a clean exit
   */
  dumpOnUncleanExit: false,
  /**
   * Enable indentation on new lines
   */
  indentationOnNewLine: true,
  /*
  * log4js appender configuration
  */
  logconfig: null,
  /*
  * Deprecated cookie signing key.
  */
  sessionKey: null,
  /**
   * Trust Proxy, whether or not trust the x-forwarded-for header.
   *
   * Setting this to `true` also makes Etherpad honor two standard URL-path-
   * prefix headers from upstream proxies:
   *   - `X-Forwarded-Prefix` (HAProxy / Traefik convention)
   *   - `X-Ingress-Path` (Home Assistant supervisor ingress)
   *
   * Both are sanitised before use (see src/node/utils/sanitizeProxyPath.ts).
   * Etherpad's own `x-proxy-path` header is honored regardless of this
   * setting; the operator is presumed to have configured their proxy
   * intentionally when sending the custom header.
   */
  trustProxy: false,
  /*
  * Settings controlling the session cookie issued by Etherpad.
  */
  cookie: {
    keyRotationInterval: 1 * 24 * 60 * 60 * 1e3,
    prefix: "",
    sameSite: "lax",
    sessionLifetime: 10 * 24 * 60 * 60 * 1e3,
    sessionCleanup: true,
    sessionRefreshInterval: 1 * 24 * 60 * 60 * 1e3
  },
  /*
  * This setting is used if you need authentication and/or
  * authorization. Note: /admin always requires authentication, and
  * either authorization by a module, or a user with is_admin set
  */
  requireAuthentication: false,
  requireAuthorization: false,
  users: {},
  /*
  * This setting is used for configuring sso
  */
  sso: {
    issuer: "http://localhost:9001"
  },
  /*
  * Show settings in admin page, by default it is true
  */
  showSettingsInAdminPage: true,
  /*
  * Settings for cleanup of pads
  */
  cleanup: {
    enabled: false,
    keepRevisions: 100
  },
  /*
   * Delete pads nobody has edited for `deleteAfterDays`. Off by default, and
   * dry-run (log only) until `dryRun` is also set to false. See
   * src/node/utils/PadRetention.ts and doc/privacy.md.
   */
  padRetention: {
    enabled: false,
    dryRun: true,
    deleteAfterDays: 365,
    warnBeforeDays: 7,
    sweepIntervalHours: 1,
    excludeGroupPads: true,
    excludePattern: null
  },
  /*
   * GDPR Art. 17 author erasure REST endpoint (anonymizeAuthor).
   * Disabled by default; operators must opt in.
   */
  gdprAuthorErasure: {
    enabled: false
  },
  /*
  * By default, when caret is moved out of viewport, it scrolls the minimum
  * height needed to make this line visible.
  */
  scrollWhenFocusLineIsOutOfViewport: {
    /*
    * Percentage of viewport height to be additionally scrolled.
    */
    percentage: {
      editionAboveViewport: 0,
      editionBelowViewport: 0
    },
    /*
    * Time (in milliseconds) used to animate the scroll transition. Set to 0 to
    * disable animation
    */
    duration: 0,
    /*
     * Percentage of viewport height to be additionally scrolled when user presses arrow up
     * in the line of the top of the viewport.
     */
    percentageToScrollWhenUserPressesArrowUp: 0,
    /*
    * Flag to control if it should scroll when user places the caret in the last
    * line of the viewport
    */
    scrollWhenCaretIsInTheLastLineOfViewport: false
  },
  /*
  * Expose Etherpad version in the web interface and in the Server http header.
  *
  * Do not enable on production machines.
  */
  exposeVersion: false,
  /*
   * Extra origins allowed to show the admin UI (/admin) in an iframe, as CSP
   * frame-ancestors sources, e.g. ["https://portal.example.com"]. By default
   * only Etherpad's own origin can frame the admin UI.
   * Pads are not affected and can always be embedded.
   */
  adminFrameAncestors: [],
  /*
  * Override any strings found in locale directories
  */
  customLocaleStrings: {},
  /*
  * From Etherpad 1.8.3 onwards, import and export of pads is always rate
  * limited.
  *
  * The default is to allow at most 10 requests per IP in a 90 seconds window.
  * After that the import/export request is rejected.
  *
  * See https://github.com/nfriedly/express-rate-limit for more options
  */
  importExportRateLimiting: {
    // duration of the rate limit window (milliseconds)
    windowMs: 9e4,
    // maximum number of requests per IP to allow during the rate limit window
    max: 10
  },
  /*
  * From Etherpad 1.9.0 onwards, commits from individual users are rate limited
  *
  * Limits apply per connection (browser tab), not per IP, so clients sharing an
  * IP (NAT, a TCP proxy) do not share a budget. The default is a steady 10
  * messages per second per connection, plus a burst allowance of 50 extra
  * messages per 10 seconds for short spikes such as a WebRTC plugin negotiating
  * with peers on join. A connection that exceeds both is disconnected.
  *
  * See https://github.com/animir/node-rate-limiter-flexible/wiki/Overall-example#websocket-single-connection-prevent-flooding for more options
  */
  commitRateLimiting: {
    // duration of the rate limit window (seconds)
    duration: 1,
    // maximum number of messages per connection to allow during the rate limit window
    points: 10,
    // duration of the burst window (seconds)
    burstDuration: 10,
    // extra messages per connection allowed in the burst window once points is used up
    burstPoints: 50
  },
  /*
  * From Etherpad 1.8.3 onwards, the maximum allowed size for a single imported
  * file is always bounded.
  *
  * File size is specified in bytes. Default is 50 MB.
  */
  importMaxFileSize: 50 * 1024 * 1024,
  /*
  * Disable Admin UI tests
  */
  enableAdminUITests: false,
  /*
  * Enable auto conversion of pad Ids to lowercase.
  * e.g. /p/EtHeRpAd to /p/etherpad
  */
  lowerCasePadIds: false,
  randomVersionString: "2123",
  getPublicSettings: /* @__PURE__ */ __name(() => {
    return {
      gitVersion: settings.gitVersion,
      toolbar: settings.toolbar,
      exposeVersion: settings.exposeVersion,
      randomVersionString: settings.randomVersionString,
      title: settings.title,
      skinName: settings.skinName,
      skinVariants: settings.skinVariants,
      // Needed so pad.html / timeslider.html only emit the dark theme-color
      // variant when dark mode can actually be reached client-side (#7606).
      enableDarkMode: settings.enableDarkMode,
      enablePadWideSettings: settings.enablePadWideSettings,
      enablePluginPadOptions: settings.enablePluginPadOptions,
      privacyBanner: getPublicPrivacyBanner()
    };
  }, "getPublicSettings"),
  gitVersion: getGitCommit()
};
const getPublicPrivacyBanner = /* @__PURE__ */ __name(() => ({
  enabled: settings.privacyBanner.enabled,
  title: settings.privacyBanner.title,
  body: settings.privacyBanner.body,
  learnMoreUrl: settings.privacyBanner.learnMoreUrl,
  dismissal: settings.privacyBanner.dismissal
}), "getPublicPrivacyBanner");
var Settings_default = settings;
const syncCjsExports = /* @__PURE__ */ __name(() => {
  if (typeof module === "undefined" || !module.exports) return;
  const currentExports = module.exports;
  for (const key of Object.keys(settings)) {
    if (key in currentExports) continue;
    Object.defineProperty(currentExports, key, {
      get: /* @__PURE__ */ __name(() => settings[key], "get"),
      set: /* @__PURE__ */ __name((v) => {
        settings[key] = v;
      }, "set"),
      enumerable: true,
      configurable: true
    });
  }
}, "syncCjsExports");
syncCjsExports();
settings.dbSettings = { filename: import_node_path.default.join(settings.root, "var/rusty.db") };
const sofficeAvailable = /* @__PURE__ */ __name(() => {
  if (settings.soffice != null) {
    return import_node_os.default.type().indexOf("Windows") !== -1 ? "withoutPDF" : "yes";
  } else {
    return "no";
  }
}, "sofficeAvailable");
const exportAvailable = /* @__PURE__ */ __name(() => sofficeAvailable(), "exportAvailable");
const getEpVersion = /* @__PURE__ */ __name(() => require("../../package.json").version, "getEpVersion");
const storeSettings = /* @__PURE__ */ __name((settingsObj) => {
  for (const i of Object.keys(settingsObj || {})) {
    if (nonSettings.includes(i)) {
      logger.warn(`Ignoring setting: '${i}'`);
      continue;
    }
    if (i.charAt(0).search("[a-z]") !== 0) {
      logger.warn(`Settings should start with a lowercase character: '${i}'`);
    }
    if (settings[i] !== void 0 || i.indexOf("ep_") === 0) {
      if (import_underscore.default.isObject(settingsObj[i]) && !Array.isArray(settingsObj[i])) {
        settings[i] = import_underscore.default.defaults(settingsObj[i], settings[i]);
      } else {
        settings[i] = settingsObj[i];
      }
    } else {
      logger.warn(`Unknown Setting: '${i}'. This setting doesn't exist or it was removed`);
    }
  }
}, "storeSettings");
const coerceValue = /* @__PURE__ */ __name((stringValue) => {
  const isNumeric = !isNaN(stringValue) && !isNaN(parseFloat(stringValue) && isFinite(stringValue));
  if (isNumeric) {
    return +stringValue;
  }
  switch (stringValue) {
    case "true":
      return true;
    case "false":
      return false;
    case "undefined":
      return void 0;
    case "null":
      return null;
    default:
      return stringValue;
  }
}, "coerceValue");
const lookupEnvironmentVariables = /* @__PURE__ */ __name((obj) => {
  const replaceEnvs = /* @__PURE__ */ __name((obj2) => {
    for (let [key, value] of Object.entries(obj2)) {
      if (key === "") {
        obj2[key] = value;
        continue;
      }
      if (key === "undefined" || value === void 0) {
        delete obj2[key];
        continue;
      }
      if (typeof value !== "string" && typeof value !== "object" || value === null) {
        obj2[key] = value;
        continue;
      }
      if (typeof obj2[key] === "object") {
        replaceEnvs(obj2[key]);
        continue;
      }
      const match = value.match(/^\$\{([^:]*)(:((.|\n)*))?\}$/);
      if (match == null) {
        obj2[key] = value;
        continue;
      }
      const envVarName = match[1];
      const envVarValue = process.env[envVarName];
      const defaultValue = match[3];
      if (envVarValue === void 0 && defaultValue === void 0) {
        logger.warn(`Environment variable "${envVarName}" does not contain any value for configuration key "${key}", and no default was given. Using null. THIS BEHAVIOR MAY CHANGE IN A FUTURE VERSION OF ETHERPAD; you should explicitly use "null" as the default if you want to continue to use null.`);
        obj2[key] = null;
        continue;
      }
      if (envVarValue === void 0 && defaultValue !== void 0) {
        logger.debug(`Environment variable "${envVarName}" not found for configuration key "${key}". Falling back to default value.`);
        obj2[key] = coerceValue(defaultValue);
        continue;
      }
      logger.debug(
        `Configuration key "${key}" will be read from environment variable "${envVarName}"`
      );
      obj2[key] = coerceValue(envVarValue);
    }
    return obj2;
  }, "replaceEnvs");
  replaceEnvs(obj);
  let treeEntries = /* @__PURE__ */ new Map();
  const root = new import_SettingsTree.SettingsNode("EP");
  for (let [env, envVal] of Object.entries(process.env)) {
    if (!env.startsWith("EP")) continue;
    treeEntries.set(env, envVal);
  }
  treeEntries.forEach((value, key) => {
    let pathToKey = key.split("__");
    let currentNode = root;
    let depth = 0;
    depth++;
    currentNode.addChild(pathToKey, value);
  });
  const rooting = root.collectFromLeafsUpwards();
  obj = Object.assign(obj, rooting);
  return obj;
}, "lookupEnvironmentVariables");
const reloadSettings = /* @__PURE__ */ __name(() => {
  const settingsParsed = parseSettings(settings?.settingsFilename, true);
  const credentials = parseSettings(settings.credentialsFilename, false);
  storeSettings(settingsParsed);
  storeSettings(credentials);
  if (settingsParsed && settingsParsed.abiword != null) {
    logger.warn(
      'The "abiword" setting is no longer supported and has been ignored. Abiword import/export support has been removed. Please install LibreOffice and set "soffice" to its executable path instead.'
    );
  }
  if (settingsParsed != null && "disableIPlogging" in settingsParsed && !("ipLogging" in settingsParsed)) {
    logger.warn(
      '`disableIPlogging` is deprecated; use `ipLogging: "anonymous"` (or "truncated" / "full") instead.'
    );
    settings.ipLogging = settingsParsed.disableIPlogging ? "anonymous" : "full";
  }
  const validIpLogging = ["full", "truncated", "anonymous"];
  if (!validIpLogging.includes(settings.ipLogging)) {
    logger.warn(
      `ipLogging="${settings.ipLogging}" is not one of ${validIpLogging.join(", ")}; falling back to "anonymous".`
    );
    settings.ipLogging = "anonymous";
  }
  const validCrossOriginPadSockets = ["anonymous", "reject", "allow"];
  if (settings.socketIo != null && settings.socketIo.crossOriginPadSockets != null && !validCrossOriginPadSockets.includes(settings.socketIo.crossOriginPadSockets)) {
    logger.error(
      `socketIo.crossOriginPadSockets="${settings.socketIo.crossOriginPadSockets}" is not one of ${validCrossOriginPadSockets.join(", ")}; falling back to "reject".`
    );
    settings.socketIo.crossOriginPadSockets = "reject";
  }
  const validDismissal = ["dismissible", "sticky"];
  if (settings.privacyBanner != null && !validDismissal.includes(settings.privacyBanner.dismissal)) {
    logger.warn(
      `privacyBanner.dismissal="${settings.privacyBanner.dismissal}" is not one of ${validDismissal.join(", ")}; falling back to "dismissible".`
    );
    settings.privacyBanner.dismissal = "dismissible";
  }
  if (settings.padOptions != null && typeof settings.padOptions === "object" && !Array.isArray(settings.padOptions)) {
    for (const key of ["userName", "userColor"]) {
      if (settings.padOptions[key] === false) {
        logger.warn(
          `padOptions.${key}=false is a legacy default (pre-2021) and is now treated as null. Update settings.json to use null instead to silence this warning.`
        );
        settings.padOptions[key] = null;
      }
    }
  }
  settings.logconfig = defaultLogConfig(
    settings.loglevel ? settings.loglevel : defaultLogLevel,
    settings.logLayoutType ? settings.logLayoutType : defaultLogLayoutType
  );
  logger.warn("loglevel: " + settings.loglevel);
  logger.warn("logLayoutType: " + settings.logLayoutType);
  initLogging(settings.logconfig);
  if (settings.loadTest) {
    logger.warn(
      "settings.loadTest is true: SecurityManager.checkAccess() will bypass authentication and authorization for both HTTP and socket.io requests. Do NOT enable this in production."
    );
  }
  if (!settings.skinName) {
    logger.warn('No "skinName" parameter found. Please check out settings.json.template and update your settings.json. Falling back to the default "colibris".');
    settings.skinName = "colibris";
  }
  if (!settings.socketTransportProtocols.includes("websocket") || !settings.socketTransportProtocols.includes("polling")) {
    logger.warn("Invalid socketTransportProtocols setting. Please check out settings.json.template and update your settings.json. Falling back to the default ['websocket', 'polling'].");
    settings.socketTransportProtocols = ["websocket", "polling"];
  }
  if (settings.skinName) {
    const skinBasePath = import_node_path.default.join(settings.root, "src", "static", "skins");
    const countPieces = settings.skinName.split(import_node_path.default.sep).length;
    if (countPieces !== 1) {
      logger.error(`skinName must be the name of a directory under "${skinBasePath}". This is not valid: "${settings.skinName}". Falling back to the default "colibris".`);
      settings.skinName = "colibris";
    }
    let skinPath = import_node_path.default.join(skinBasePath, settings.skinName);
    if (!absolutePaths.isSubdir(skinBasePath, skinPath)) {
      logger.error(`Skin path ${skinPath} must be a subdirectory of ${skinBasePath}. Falling back to the default "colibris".`);
      settings.skinName = "colibris";
      skinPath = import_node_path.default.join(skinBasePath, settings.skinName);
    }
    if (!import_node_fs.default.existsSync(skinPath)) {
      logger.error(`Skin path ${skinPath} does not exist. Falling back to the default "colibris".`);
      settings.skinName = "colibris";
      skinPath = import_node_path.default.join(skinBasePath, settings.skinName);
    }
    logger.info(`Using skin "${settings.skinName}" in dir: ${skinPath}`);
  }
  if (settings.soffice) {
    import_node_fs.default.exists(settings.soffice, (exists) => {
      if (!exists) {
        const sofficeError = "soffice (libreoffice) does not exist at this path, check your settings file.";
        if (!settings.suppressErrorsInPadText) {
          settings.defaultPadText += `
Error: ${sofficeError}${suppressDisableMsg}`;
        }
        logger.error(`${sofficeError} File location: ${settings.soffice}`);
        settings.soffice = null;
      }
    });
  }
  const sessionkeyFilename = absolutePaths.makeAbsolute(import_Cli.argv.sessionkey || "./SESSIONKEY.txt");
  if (!settings.sessionKey) {
    try {
      settings.sessionKey = import_node_fs.default.readFileSync(sessionkeyFilename, "utf8");
      logger.info(`Session key loaded from: ${sessionkeyFilename}`);
    } catch (err) {
    }
    const keyRotationEnabled = settings.cookie.keyRotationInterval && settings.cookie.sessionLifetime;
    if (!settings.sessionKey && !keyRotationEnabled) {
      logger.info(
        `Session key file "${sessionkeyFilename}" not found. Creating with random contents.`
      );
      settings.sessionKey = (0, import_randomstring.default)(32);
      import_node_fs.default.writeFileSync(sessionkeyFilename, settings.sessionKey, "utf8");
    }
  } else {
    logger.warn("Declaring the sessionKey in the settings.json is deprecated. This value is auto-generated now. Please remove the setting from the file. -- If you are seeing this error after restarting using the Admin User Interface then you can ignore this message.");
  }
  if (settings.sessionKey) {
    logger.warn(`The sessionKey setting and ${sessionkeyFilename} file are deprecated; use automatic key rotation instead (see the cookie.keyRotationInterval setting).`);
  }
  if (settings.cookie.prefix && !/^[a-zA-Z0-9_-]*$/.test(settings.cookie.prefix)) {
    logger.error(`cookie.prefix "${settings.cookie.prefix}" contains invalid characters. Only alphanumeric characters, hyphens, and underscores are allowed. Using empty prefix.`);
    settings.cookie.prefix = "";
  }
  {
    const weakPasswords = /* @__PURE__ */ new Set(["changeme1", "changeme", "admin", "password", ""]);
    const users = settings.users || {};
    const offenders = Object.keys(users).filter((name) => users[name] && typeof users[name].password === "string" && weakPasswords.has(users[name].password));
    if (offenders.length) {
      const msg = `Account(s) using a default/placeholder password: ${offenders.join(", ")}. Set a strong password (or use the ep_hash_auth plugin) before exposing this instance.`;
      if (process.env.NODE_ENV === "production") logger.error(msg);
      else logger.warn(msg);
    }
    const sso = settings.sso;
    const ssoClients = sso && Array.isArray(sso.clients) ? sso.clients : [];
    const weakSecrets = /* @__PURE__ */ new Set(["admin", "user", "secret", "changeme", ""]);
    const secretOffenders = ssoClients.filter((c) => c && typeof c.client_secret === "string" && weakSecrets.has(c.client_secret)).map((c) => c.client_id || "(unnamed client)");
    if (secretOffenders.length) {
      const msg = `SSO client(s) using a default/placeholder client_secret: ${secretOffenders.join(", ")}. Set a strong secret (e.g. via the ADMIN_SECRET / USER_SECRET env vars) before enabling SSO in production.`;
      if (process.env.NODE_ENV === "production") logger.error(msg);
      else logger.warn(msg);
    }
  }
  if (settings.dbType === "dirty") {
    const dirtyWarning = "DirtyDB is used. This is not recommended for production.";
    if (!settings.suppressErrorsInPadText) {
      settings.defaultPadText += `
Warning: ${dirtyWarning}${suppressDisableMsg}`;
    }
    settings.dbSettings.filename = absolutePaths.makeAbsolute(settings.dbSettings.filename);
    logger.warn(`${dirtyWarning} File location: ${settings.dbSettings.filename}`);
  }
  if (settings.dbType === "rustydb" || settings.dbType === "sqlite") {
    settings.dbSettings.filename = absolutePaths.makeAbsolute(settings.dbSettings.filename);
    logger.warn(`File location: ${settings.dbSettings.filename}`);
  }
  if (settings.ip === "") {
    logger.warn('The settings file contains an empty string ("") for the "ip" parameter. The "port" parameter will be interpreted as the path to a Unix socket to bind at.');
  }
  const explicit = process.env.ETHERPAD_VERSION_STRING;
  if (explicit) {
    settings.randomVersionString = explicit;
  } else {
    const pkgVersion = require("../../package.json").version;
    settings.randomVersionString = (0, import_node_crypto.createHash)("sha256").update(`${pkgVersion}|${settings.gitVersion || ""}`).digest("hex").slice(0, 8);
  }
  logger.info(`String used for versioning assets: ${settings.randomVersionString}`);
  syncCjsExports();
}, "reloadSettings");
const exportedForTestingOnly = {
  parseSettings
};
reloadSettings();
