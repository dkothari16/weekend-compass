import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import gallery from "../src/data/gallery.json" with { type: "json" };
import credits from "../src/data/photos.json" with { type: "json" };
import data from "../src/data/discovery.json" with { type: "json" };

test("Every outing and café has a captioned local JPEG and credit", () => {
  const check = (shots) => {
    assert.ok(shots?.length);
    for (const { src, label } of shots) {
      assert.ok(label);
      assert.equal(
        readFileSync("public/photos/" + src + ".jpg").readUInt16BE(0),
        0xffd8,
        src,
      );
      for (const field of ["author", "license", "source", "url"])
        assert.ok(credits[src]?.[field], src + " " + field);
    }
  };
  data.trips.forEach((t) => check(gallery.trips[t.id]));
  Object.keys(data.places)
    .filter((k) => k.startsWith("C"))
    .forEach((k) => check(gallery.cafes[k]));
});
