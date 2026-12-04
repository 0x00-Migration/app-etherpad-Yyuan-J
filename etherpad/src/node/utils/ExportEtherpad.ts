"use strict";
const Stream = require("./Stream");
const assert = require("assert").strict;
const authorManager = require("../db/AuthorManager");
const hooks = require("../../static/js/pluginfw/hooks");
const padManager = require("../db/PadManager");
exports.getPadRaw = async (padId, readOnlyId, revNum) => {
  const dstPfx = `pad:${readOnlyId || padId}`;
  const [pad, customPrefixes] = await Promise.all([
    padManager.getPad(padId),
    hooks.aCallAll("exportEtherpadAdditionalContent")
  ]);
  const padHead = pad.head;
  const effectiveHead = revNum == null || revNum > padHead ? padHead : revNum;
  const isRevBound = revNum != null && revNum < padHead;
  const boundAtext = isRevBound ? await pad.getInternalRevisionAText(effectiveHead) : null;
  let boundChat = null;
  if (revNum != null && revNum <= padHead) {
    const revTime = await pad.getRevisionDate(effectiveHead);
    const msgs = await Promise.all(
      Array.from({ length: pad.chatHead + 1 }, (_, i) => pad.getChatMessage(i))
    );
    boundChat = revTime == null ? [] : msgs.filter((m) => m != null && m.time <= revTime);
  }
  const pluginRecords = await Promise.all(customPrefixes.map(async (customPrefix) => {
    const srcPfx = `${customPrefix}:${padId}`;
    const dstPfx2 = `${customPrefix}:${readOnlyId || padId}`;
    assert(!srcPfx.includes("*"));
    const srcKeys = await pad.db.findKeys(`${srcPfx}:*`, null);
    return (function* () {
      yield [dstPfx2, pad.db.get(srcPfx)];
      for (const k of srcKeys) {
        assert(k.startsWith(`${srcPfx}:`));
        yield [`${dstPfx2}${k.slice(srcPfx.length)}`, pad.db.get(k)];
      }
    })();
  }));
  const records = (function* () {
    for (const authorId of pad.getAllAuthors()) {
      yield [`globalAuthor:${authorId}`, (async () => {
        const authorEntry = await authorManager.getAuthor(authorId);
        if (!authorEntry) return void 0;
        if (authorEntry.padIDs) authorEntry.padIDs = readOnlyId || padId;
        return authorEntry;
      })()];
    }
    for (let i = 0; i <= effectiveHead; ++i) yield [`${dstPfx}:revs:${i}`, pad.getRevision(i)];
    if (boundChat) {
      for (let i = 0; i < boundChat.length; ++i) yield [`${dstPfx}:chat:${i}`, boundChat[i]];
    } else {
      for (let i = 0; i <= pad.chatHead; ++i) yield [`${dstPfx}:chat:${i}`, pad.getChatMessage(i)];
    }
    for (const gen of pluginRecords) yield* gen;
  })();
  const serializedPad = isRevBound || boundChat ? {
    ...pad.toJSON(),
    ...isRevBound ? { head: effectiveHead, atext: boundAtext } : {},
    ...boundChat ? { chatHead: boundChat.length - 1 } : {}
  } : pad;
  const data = { [dstPfx]: serializedPad };
  for (const [dstKey, p] of new Stream(records).batch(100).buffer(99)) data[dstKey] = await p;
  await hooks.aCallAll("exportEtherpad", {
    pad,
    data,
    dstPadId: readOnlyId || padId
  });
  return data;
};
