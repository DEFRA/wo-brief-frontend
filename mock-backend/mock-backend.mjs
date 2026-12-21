import http from 'node:http'

const records = [
  { ref: 'WO-001', title: 'First record', created: '2026-01-05', status: 'In progress' },
  { ref: 'WO-002', title: 'Second record', created: '2026-02-10', status: 'Complete' },
  { ref: 'WO-013', title: 'Third record', created: '2026-03-15', status: 'In progress' },
  { ref: 'WO-120', title: 'Fourth record', created: '2026-04-20', status: 'Complete' }
]

http
  .createServer((req, res) => {
    const { searchParams } = new URL(req.url, 'http://localhost')
    const ref = searchParams.get('ref')?.trim().toLowerCase()

    const results = ref
      ? records.filter((record) => record.ref.toLowerCase().includes(ref))
      : records

    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(results))
  })
  .listen(3001, () => console.log('Mock backend on http://127.0.0.1:3001'))
