"use strict";
var import_pad_utils = require("../../static/js/pad_utils");
const CustomError = require("../utils/customError");
const db = require("./DB");
const padDeletionManager = require("./PadDeletionManager");
const padManager = require("./PadManager");
const sessionManager = require("./SessionManager");
exports.listAllGroups = async () => {
  let groups = await db.get("groups");
  groups = groups || {};
  const groupIDs = Object.keys(groups);
  return { groupIDs };
};
exports.deleteGroup = async (groupID) => {
  const group = await db.get(`group:${groupID}`);
  if (group == null) {
    throw new CustomError("groupID does not exist", "apierror");
  }
  await Promise.all(Object.keys(group.pads).map(async (padId) => {
    const pad = await padManager.getPad(padId);
    await pad.remove();
  }));
  const { sessionIDs = {} } = await db.get(`group2sessions:${groupID}`) || {};
  await Promise.all(Object.keys(sessionIDs).filter((id) => sessionIDs[id]).map(async (sessionId) => {
    await sessionManager.deleteSession(sessionId);
  }));
  await Promise.all([
    db.remove(`group2sessions:${groupID}`),
    // UeberDB's setSub() method atomically reads the record, updates the appropriate property, and
    // writes the result. Setting a property to `undefined` deletes that property (JSON.stringify()
    // ignores such properties).
    db.setSub("groups", [groupID], void 0),
    ...Object.keys(group.mappings || {}).map(async (m) => await db.remove(`mapper2group:${m}`))
  ]);
  await db.remove(`group:${groupID}`);
};
exports.doesGroupExist = async (groupID) => {
  const group = await db.get(`group:${groupID}`);
  return group != null;
};
exports.createGroup = async () => {
  const groupID = `g.${(0, import_pad_utils.randomString)(16)}`;
  await db.set(`group:${groupID}`, { pads: {}, mappings: {} });
  await db.setSub("groups", [groupID], 1);
  return { groupID };
};
exports.createGroupIfNotExistsFor = async (groupMapper) => {
  if (typeof groupMapper !== "string") {
    throw new CustomError("groupMapper is not a string", "apierror");
  }
  const groupID = await db.get(`mapper2group:${groupMapper}`);
  if (groupID && await exports.doesGroupExist(groupID)) return { groupID };
  const result = await exports.createGroup();
  await Promise.all([
    db.set(`mapper2group:${groupMapper}`, result.groupID),
    // Remember the mapping in the group record so that it can be cleaned up when the group is
    // deleted. Although the core Etherpad API does not support multiple mappings for the same
    // group, the database record does support multiple mappings in case a plugin decides to extend
    // the core Etherpad functionality. (It's also easy to implement it this way.)
    db.setSub(`group:${result.groupID}`, ["mappings", groupMapper], 1)
  ]);
  return result;
};
exports.createGroupPad = async (groupID, padName, text, authorId = "") => {
  const padID = `${groupID}$${padName}`;
  const groupExists = await exports.doesGroupExist(groupID);
  if (!groupExists) {
    throw new CustomError("groupID does not exist", "apierror");
  }
  const padExists = await padManager.doesPadExists(padID);
  if (padExists) {
    throw new CustomError("padName does already exist", "apierror");
  }
  await padManager.getPad(padID, text, authorId);
  await db.setSub(`group:${groupID}`, ["pads", padID], 1);
  return {
    padID,
    deletionToken: await padDeletionManager.createDeletionTokenIfAbsent(padID)
  };
};
exports.listPads = async (groupID) => {
  const exists = await exports.doesGroupExist(groupID);
  if (!exists) {
    throw new CustomError("groupID does not exist", "apierror");
  }
  const result = await db.getSub(`group:${groupID}`, ["pads"]);
  const padIDs = Object.keys(result);
  return { padIDs };
};
