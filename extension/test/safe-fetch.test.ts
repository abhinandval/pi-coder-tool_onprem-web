import test from "node:test";
import assert from "node:assert/strict";
import { isNonGlobalIp } from "../fetch/safe-fetch.js";

test("rejects private and reserved IPv4 ranges", () => {
  for (const ip of ["127.0.0.1", "10.0.0.1", "192.168.1.1", "169.254.169.254", "224.0.0.1"]) assert.equal(isNonGlobalIp(ip), true, ip);
  assert.equal(isNonGlobalIp("8.8.8.8"), false);
});

test("rejects private IPv6 ranges", () => {
  for (const ip of ["::1", "fc00::1", "fe80::1", "ff02::1"]) assert.equal(isNonGlobalIp(ip), true, ip);
});
