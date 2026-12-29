"""Read JSONL and report completed, incomplete and non-overlapping first-frame stages. No inferred cause."""
import json,sys
rows=[json.loads(x) for x in open(sys.argv[1],encoding='utf8') if x.strip().startswith('{')]
marks=[q['data'] for q in rows if q.get('kind')=='probe']
pending={}; spans={}; ready=visible=None
for q in marks:
 label=q['label']; t=q['ms']
 if label.endswith('.begin'):pending[label[:-6]]=t
 if label.endswith('.end') and label[:-4] in pending: spans.setdefault(label[:-4],[]).append(round(t-pending.pop(label[:-4]),1))
 if label=='preview.flag':ready=t
 if label=='frame.nonempty':visible=t
 if label in ('frame.blank','frame.nonempty') and 'readPixels' in pending:spans.setdefault('readPixels',[]).append(round(t-pending.pop('readPixels'),1))
summary={'nativeReadbackNonflat':visible is not None,'stagesMs':spans,'openStages':list(pending),'flagAtMs':ready,'frameAtMs':visible,'flagToReadbackMs':round(visible-ready,1) if visible is not None and ready is not None else None,'result':'No artistic or physical-device PASS is implied.'}
print(json.dumps(summary,indent=2))

