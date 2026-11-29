"""Use with an existing trusted Playwright adapter, inside an external watchdog."""
import json, time


def heap_snapshot(cdp, max_bytes=60*1024*1024):
    chunks=[]; count=0; oversized=False
    def receive(event):
        nonlocal count, oversized
        s=event['chunk']; count+=len(s.encode('utf-8'))
        if count>max_bytes: oversized=True
        if not oversized: chunks.append(s)
    cdp.on('HeapProfiler.addHeapSnapshotChunk',receive)
    try:
        cdp.send('HeapProfiler.enable')
        cdp.send('HeapProfiler.collectGarbage')
        cdp.send('HeapProfiler.takeHeapSnapshot',{'reportProgress':False})
        if oversized or not chunks: raise ValueError('heap snapshot missing or over budget')
        return json.loads(''.join(chunks))
    finally:
        cdp.remove_listener('HeapProfiler.addHeapSnapshotChunk',receive)
        cdp.send('HeapProfiler.disable')


def trace_capture(cdp, action, pump, max_events=200000, wait_seconds=5):
    events=[]; complete=[]; overflow=False
    def receive(e):
        nonlocal overflow
        if len(events)+len(e['value'])>max_events: overflow=True
        if not overflow: events.extend(e['value'])
    def finished(e): complete.append(e)
    cdp.on('Tracing.dataCollected',receive); cdp.on('Tracing.tracingComplete',finished)
    try:
        cdp.send('Tracing.start',{'categories':'devtools.timeline,blink.user_timing,toplevel','transferMode':'ReportEvents'})
        try: action()
        finally: cdp.send('Tracing.end')
        deadline=time.monotonic()+wait_seconds
        while not complete and time.monotonic()<deadline: pump()
        if not complete or overflow or complete[0].get('dataLossOccurred'): raise ValueError('incomplete/oversized trace')
        return events
    finally:
        cdp.remove_listener('Tracing.dataCollected',receive); cdp.remove_listener('Tracing.tracingComplete',finished)
