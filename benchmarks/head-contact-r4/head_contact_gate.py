"""Gate sampled contact-pair counts for an articulated head scale/offset.
Inputs are measured by the caller from actual source and candidate geometry in
the same body coordinate frame and sampled poses. This is not a BVH solver.
"""
import math
def gate(rows, expected_poses, neck_column=0, min_neck_fraction=.65):
    if len(rows)!=expected_poses or expected_poses<1 or not 0<min_neck_fraction<=1:
        raise ValueError("pose coverage or policy")
    for i,(before,after) in enumerate(rows):
        if len(before)!=len(after) or not 0<=neck_column<len(before):
            raise ValueError("contact columns")
        if any(type(x) is not int or x<0 for x in before+after):
            raise ValueError("invalid contact count")
        n=before[neck_column]
        if n<=0 or after[neck_column]<math.ceil(min_neck_fraction*n) or after[neck_column]>n:
            raise ValueError(f"neck contact {i}: detached or increased overlap")
        if any(y>x for k,(x,y) in enumerate(zip(before,after)) if k!=neck_column):
            raise ValueError(f"other contact increases at {i}")
    return {"passed":True,"poses":len(rows),"neckContactBefore":[min(x[0][neck_column] for x in rows),max(x[0][neck_column] for x in rows)],"neckContactAfter":[min(x[1][neck_column] for x in rows),max(x[1][neck_column] for x in rows)],"otherContactCountsNonIncreasing":True}

if __name__=="__main__":
    import json,sys
    if len(sys.argv)!=3: raise SystemExit("usage: head_contact_gate.py measured.json expected_poses")
    print(json.dumps(gate(json.load(open(sys.argv[1])),int(sys.argv[2])),indent=2))
