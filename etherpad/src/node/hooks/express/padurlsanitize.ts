"use strict";
const padManager = require("../../db/PadManager");
exports.expressCreateServer = (hookName, args, cb) => {
  args.app.param("pad", (req, res, next, padId) => {
    (async () => {
      if (/\/$/.test(req.url)) {
        res.status(404).send("Such a padname is forbidden");
        return;
      }
      const sanitizedPadId = await padManager.sanitizePadId(padId);
      if (!padManager.isValidPadId(sanitizedPadId) && !await padManager.doesPadExist(sanitizedPadId)) {
        res.status(404).send("Such a padname is forbidden");
        return;
      }
      if (sanitizedPadId === padId) {
        next();
      } else {
        const realURL = encodeURIComponent(sanitizedPadId) + new URL(req.url, "http://invalid.invalid").search;
        res.header("Location", realURL);
        res.status(302).send(`You should be redirected to <a href="${realURL}">${realURL}</a>`);
      }
    })().catch((err) => next(err || new Error(err)));
  });
  return cb();
};
