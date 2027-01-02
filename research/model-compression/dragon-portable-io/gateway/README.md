# Local HTML startup: no sole native Blob I/O route

For all autonomous file:// game and asset viewers, inspect the actual startup
and procedural code for Blob.stream/arrayBuffer, object URL to fetch, workers
created from Blob URLs, native DecompressionStream and file readers. A
successful unrestricted Chromium run is not evidence that these work in an
iPhone Files or WKWebView preview. Prefer a bounded, checksum-verified
in-memory byte decoder and direct parser-owned ArrayBuffers. If native worker
acceleration is retained, include a safe in-memory implementation with staged
yielding and byte-for-byte parity. Do not replace graphical assets merely to
avoid a loader issue.

Mandatory restricted native startup check: explicitly deny Blob, FileReader,
Worker, native compression/decompression streams, fetch and Blob object URL
creation/revocation before page scripts; require real nonblank rendered canvas,
project-specific ready predicate, zero calls/errors/external HTTP, and both
orientations. A successful feature check or fallback notification is not
enough. Separately run the full actual source parity, action, corruption,
disabled-JS and delivery readback gates. This test is a restriction simulation,
not proof on a physical iPhone or a WebKit device.

Example invocation: restricted-io-gate.py --html candidate.html --sha256
EXACT_SHA --browser /path/to/chromium --ready-js
'window.testState?.textureReady===true' --output receipt.json
