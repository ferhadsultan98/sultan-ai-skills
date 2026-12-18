'use strict';
// Independent pure functions for offline contract checks.

exports.pageSizeA = x => (x || 20);

exports.pageSizeB = x => (x ?? 20);

exports.retriesA = x => (x ?? 3);

exports.retriesB = x => (x || 3);

exports.refreshA = x => (x || true);

exports.refreshB = x => (x ?? true);

exports.fallbackTitleA = x => (x ?? "Untitled");

exports.fallbackTitleB = x => (x || "Untitled");

exports.opacityA = x => (x || 1);

exports.opacityB = x => (x ?? 1);

exports.volumeA = x => (x ?? 50);

exports.volumeB = x => (x || 50);

exports.taxPercentA = x => (x || 5);

exports.taxPercentB = x => (x ?? 5);

exports.visibleA = x => (x ?? true);

exports.visibleB = x => (x || true);

exports.prefixA = x => (x || "ID-");

exports.prefixB = x => (x ?? "ID-");

exports.delayMsA = x => (x ?? 100);

exports.delayMsB = x => (x || 100);
