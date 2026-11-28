#!/usr/bin/env bash
# API smoke test. Usage: docs/smoke.sh http://127.0.0.1:5053  (API must be running with fresh seed data)
B=${1:-http://127.0.0.1:5053}/api; fail=0
tok(){ curl -s -XPOST $B/auth/login -H 'content-type: application/json' -d "{\"email\":\"$1@servicedesk.demo\",\"password\":\"Demo@12345\"}" | python3 -c 'import sys,json;print(json.load(sys.stdin)["token"])'; }
A=$(tok admin); D=$(tok dispatcher); T=$(tok tech)
code(){ exp=$1; shift; got=$(curl -s -o /tmp/sd_out -w "%{http_code}" "$@"); if [ "$got" = "$exp" ]; then echo "PASS $exp $LABEL"; else echo "FAIL want $exp got $got: $LABEL"; fail=1; fi; }
H(){ echo -H "Authorization: Bearer $1" -H "content-type: application/json"; }
LABEL="bad login";            code 401 -XPOST $B/auth/login -H 'content-type: application/json' -d '{"email":"x@y.z","password":"no"}'
LABEL="no token";             code 401 $B/orders
LABEL="public intake invalid";code 400 -XPOST $B/public/requests -H 'content-type: application/json' -d '{"name":"","phone":"","category":"AC","description":""}'
LABEL="public intake ok";     code 200 -XPOST $B/public/requests -H 'content-type: application/json' -d '{"name":"Test","phone":"01000","address":"x","category":"AC","description":"Unit not cooling"}'
NUM=$(python3 -c 'import json;print(json.load(open("/tmp/sd_out"))["number"])')
LABEL="public status";        code 200 $B/public/orders/$NUM
ID=$(curl -s $B/orders -H "Authorization: Bearer $D" | python3 -c "import sys,json;print([o['id'] for o in json.load(sys.stdin) if o['number']=='$NUM'][0])")
LABEL="tech cannot see technicians list"; code 403 $B/resources/technicians -H "Authorization: Bearer $T"
LABEL="tech cannot assign";   code 403 -XPOST $B/orders/$ID/assign -H "Authorization: Bearer $T" -H 'content-type: application/json' -d '{"technicianId":1}'
LABEL="start before assign";  code 400 -XPOST $B/orders/$ID/start -H "Authorization: Bearer $D"
LABEL="assign";               code 200 -XPOST $B/orders/$ID/assign -H "Authorization: Bearer $D" -H 'content-type: application/json' -d '{"technicianId":1}'
LABEL="tech starts own job";  code 200 -XPOST $B/orders/$ID/start -H "Authorization: Bearer $T"
LABEL="part over stock";      code 400 -XPOST $B/orders/$ID/parts -H "Authorization: Bearer $T" -H 'content-type: application/json' -d '{"partId":1,"qty":999}'
LABEL="part ok";              code 200 -XPOST $B/orders/$ID/parts -H "Authorization: Bearer $T" -H 'content-type: application/json' -d '{"partId":1,"qty":2}'
LABEL="close before complete";code 400 -XPOST $B/orders/$ID/close -H "Authorization: Bearer $T" -H 'content-type: application/json' -d '{"signedBy":"A","signatureData":"data:image/png;base64,AAAA"}'
LABEL="complete";             code 200 -XPOST $B/orders/$ID/complete -H "Authorization: Bearer $T" -H 'content-type: application/json' -d '{"laborCost":300}'
LABEL="close without signature"; code 400 -XPOST $B/orders/$ID/close -H "Authorization: Bearer $T" -H 'content-type: application/json' -d '{"signedBy":"A","signatureData":""}'
LABEL="close signed";         code 200 -XPOST $B/orders/$ID/close -H "Authorization: Bearer $T" -H 'content-type: application/json' -d '{"signedBy":"Test","signatureData":"data:image/png;base64,AAAA"}'
python3 -c 'import json;d=json.load(open("/tmp/sd_out"));assert d["total"]==660 and d["status"]=="Closed",d;print("PASS total = labor 300 + parts 2x180 = 660")' || fail=1
LABEL="tech cannot see other tech order"; OTHER=$(curl -s $B/orders -H "Authorization: Bearer $D" | python3 -c "import sys,json;print([o['id'] for o in json.load(sys.stdin) if o['technicianId']==2][0])"); code 403 $B/orders/$OTHER -H "Authorization: Bearer $T"
LABEL="tech only sees own";   curl -s $B/orders -H "Authorization: Bearer $T" | python3 -c 'import sys,json;d=json.load(sys.stdin);assert d and all(o["technicianId"]==1 for o in d);print("PASS tech list scoped",len(d))' || fail=1
LABEL="admin restock";        code 200 -XPOST $B/resources/parts/6/restock -H "Authorization: Bearer $A" -H 'content-type: application/json' -d '{"qty":10}'
LABEL="dispatcher cannot restock"; code 403 -XPOST $B/resources/parts/6/restock -H "Authorization: Bearer $D" -H 'content-type: application/json' -d '{"qty":10}'
exit $fail
