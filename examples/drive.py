"""Drive the body from Python with a network of your own. Needs only Python 3 and Node: python examples/drive.py
Every step is a thirtieth of a second: 430 signals go in, everything the body feels comes out."""
import json, math, os, subprocess

here = os.path.dirname(os.path.abspath(__file__))
body = subprocess.Popen([os.environ.get('NODE', 'node'), os.path.join(here, '..', 'open-body.js'), 'talk'],
                        stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, encoding='utf-8')

def ask(do, **what):
    body.stdin.write(json.dumps({'do': do, **what}) + '\n')
    body.stdin.flush()
    answer = json.loads(body.stdout.readline())
    if 'error' in answer:
        raise RuntimeError(answer['error'])
    return answer

json.loads(body.stdout.readline())                       # it says it is ready
ask('start', start='back', place='sunny meadow', seed=1)
shape = ask('numbers')
print(shape['senses'], 'senses,', shape['muscles'], 'muscles')

for t in range(30):                                      # put your own network here
    signals = [0.3 * math.sin(t / 5 + i) for i in range(shape['muscles'])]
    now = ask('step', signals=signals)

print('head', round(now['facts']['head height'], 2), 'm up, pain', round(now['facts']['pain'], 2))
body.stdin.close()
body.wait()
