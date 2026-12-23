import csv
import itertools
import unittest
from pipelines.build import ROOT, build

class Cases(unittest.TestCase):
    def test_generated(self):
        self.assertEqual(build(), (ROOT/'docs/example.cypher').read_text())

    def test_reference(self):
        with (ROOT/'data/cases.csv').open() as f:
            rows=list(csv.DictReader(f))
        for r, expected in zip(rows,['BLOCKED','UNKNOWN','ELIGIBLE']):
            for signal in ['', 'R-2']:
                r['research']=signal
                outcome=('BLOCKED' if r['valid']=='false' or int(r['amount'])>int(r['balance'])
                         else 'UNKNOWN' if r['verified']!='true' else 'ELIGIBLE')
                self.assertEqual(outcome, expected)

    def test_race(self):
        orders=[o for o in itertools.permutations('aAbB') if o.index('a')<o.index('A') and o.index('b')<o.index('B')]
        self.assertEqual(len(orders),6)
        for atomic,expected in [(False,4),(True,0)]:
            violations=0
            for order in orders:
                total,grant=0,{}
                for op in order:
                    if op.islower():
                        grant[op]=total+60<=100
                    elif grant[op.lower()] and (not atomic or total+60<=100):
                        total+=60
                violations+=total>100
            self.assertEqual(violations,expected)
