# Changelog

## 1.0.9

- Verify GitHub draft release metadata and explicitly bind the verified source tag when publishing. The simulator and its fictional route behavior are unchanged.

## 1.0.8

- Explore a fictional one-stop route with decimal distances, charging speeds and rates. The estimate uses the planner’s rounding rule.

## 1.0.7

December 22, 2026

- Switching vehicles now keeps precise charge and reserve percentages set through WebMCP, including values between the form's usual increments.

## 1.0.6

December 21, 2026

- Avoid adding a minute to whole-minute charging stops because of floating-point error. The rounding allowance depends on battery capacity and effective charging power.
- Round exact half-cent charging costs up to the next cent, including short stops.
- Show stop counts and arrival charge when comparing route styles. Explain charging buffers, custom stop replacement and pending edits, and summarize changed inputs when rebuilding a route.
- Correct the WebMCP examples to read `data.applied` and `data.plan.feasible`.

## 1.0.5

December 14, 2026

- Show what changed between simulated charging plans, including stops, time, cost and arrival charge.

## 1.0.4

November 16, 2026

- Update Vite from 8.2.4 to 8.3.7 with patched Rolldown for [GHSA-p4f5-76q4-ffq7](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7). The affected condition is a development server explicitly exposed to the network, not the deployed static Worker; the default development binding remains loopback.
- Point installation and recovery guidance to the matching source delivery and preserve previous release assets and dated verification.
- Retain the fictional simulator model, interface, seven WebMCP contracts, local saved settings and existing HTML/asset response policies.

## 1.0.3

November 16, 2026

- Deliver the current dependency updates and CI artifact checks under a new patch version so the published source matches the verified checkout.
- Align contributor setup with the supported Node.js 24.x or 26+ engines.
- Verify the clean source on Windows with 32 unit tests, nine ordinary browser tests, four native Edge WebMCP tests and a dependency audit with no reported advisories. The fictional calculation model, seven-tool contract and saved settings are unchanged.

## 1.0.2

October 7, 2026

- Serve HTML with `Cache-Control: no-transform` so intermediaries preserve the application document and its existing content security policy.
- Verify HTML response headers over the real local HTTP server; asset caching, the client, calculations and saved settings remain unchanged.

## 1.0.1

October 6, 2026

- Apply the available source-map-js 1.2.2 and tinypool 2.1.2 dependency patches while retaining the framework and application versions.
- Deliver a source ZIP with the MIT license, frozen lockfile, stability and recovery guidance, and SHA256 checksums. CI verifies the actual unpacked source before publication.
- Record current Chrome 155 native-tool compatibility and independently checked fictional energy, charging-time and cost examples. The `volt-energy-v1` equations and `volt-trip-v1` saved settings are unchanged.

## 1.0.0

The prior source version introduced the bounded fictional corridor simulator, ordinary browser controls, versioned local settings and seven page-side WebMCP tools.
